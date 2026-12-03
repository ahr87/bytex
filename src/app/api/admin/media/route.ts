import { randomUUID } from "node:crypto";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { db } from "@/db";
import { auditLog, media } from "@/db/schema";
import { requireAdminApi } from "@/lib/admin/auth";
import { createJsonDiff } from "@/lib/admin/audit";
import { getAssetUsageIndex, normalizeAssetPath } from "@/lib/admin/media-usage";
import { createR2Client, getR2Config } from "@/lib/admin/r2";
import { isTrustedMutationOrigin, jsonError } from "@/lib/admin/security";

export const dynamic = "force-dynamic";

const uploadLimitBytes = 5 * 1024 * 1024;
const acceptedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function mimeForPath(filePath: string) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".webp":
      return "image/webp";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

async function listStaticImages(directory: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const relative = path.join(prefix, entry.name);
      if (entry.isDirectory()) {
        return listStaticImages(path.join(directory, entry.name), relative);
      }
      if (!entry.isFile() || !/\.(png|jpe?g|webp|svg)$/i.test(entry.name)) {
        return [];
      }
      return [`/${relative.split(path.sep).join("/")}`];
    }),
  );
  return files.flat().sort((a, b) => a.localeCompare(b));
}

export async function GET(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;

  const [mediaRows, staticPaths] = await Promise.all([
    db.select().from(media).orderBy(media.createdAt),
    listStaticImages(path.join(process.cwd(), "public")),
  ]);
  const localPaths = staticPaths.filter(
    (url) =>
      !mediaRows.some(
        (row) => normalizeAssetPath(row.url) === normalizeAssetPath(url),
      ),
  );
  const assets = [
    ...mediaRows.map((row) => ({ url: row.url })),
    ...localPaths.map((url) => ({ url })),
  ];
  const usageIndex = await getAssetUsageIndex(assets.map((asset) => asset.url));
  const uploaded = mediaRows.map((row) => ({
    id: row.id,
    url: row.url,
    altAr: row.altAr,
    altEn: row.altEn,
    mime: row.mime,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    createdAt: row.createdAt,
    managed: true,
    usage: usageIndex.get(normalizeAssetPath(row.url)) ?? [],
  }));
  const local = await Promise.all(
    localPaths.map(async (url) => {
      const absolutePath = path.join(process.cwd(), "public", url.slice(1));
      const fileInfo = await stat(absolutePath);
      const uploadedMatch = mediaRows.find(
        (row) => normalizeAssetPath(row.url) === normalizeAssetPath(url),
      );
      return {
        id: `static:${url}`,
        url,
        altAr: uploadedMatch?.altAr ?? "",
        altEn: uploadedMatch?.altEn ?? "",
        mime: mimeForPath(absolutePath),
        sizeBytes: fileInfo.size,
        width: uploadedMatch?.width ?? null,
        height: uploadedMatch?.height ?? null,
        createdAt: uploadedMatch?.createdAt ?? null,
        managed: false,
        usage: usageIndex.get(normalizeAssetPath(url)) ?? [],
      };
    }),
  );

  return Response.json({
    r2Configured: Boolean(getR2Config()),
    assets: [...uploaded, ...local],
  });
}

export async function POST(request: Request) {
  const access = await requireAdminApi(request);
  if (access.response) return access.response;
  if (!isTrustedMutationOrigin(request)) {
    return jsonError(403, "invalid_origin", "Request origin is not allowed.");
  }
  const r2 = getR2Config();
  if (!r2) {
    return jsonError(
      503,
      "r2_unavailable",
      "Image uploads are unavailable because R2 is not configured. Choose an existing local image path.",
    );
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > uploadLimitBytes + 64 * 1024) {
    return jsonError(413, "file_too_large", "Images must be 5 MB or smaller.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "invalid_upload", "Choose an image to upload.");
  }
  const file = form.get("file");
  const altAr = String(form.get("altAr") ?? "").trim();
  const altEn = String(form.get("altEn") ?? "").trim();
  if (!(file instanceof File)) {
    return jsonError(400, "missing_file", "Choose an image file.");
  }
  if (!acceptedMimeTypes.has(file.type)) {
    return jsonError(415, "unsupported_image", "Use JPEG, PNG, or WebP images.");
  }
  if (file.size < 1 || file.size > uploadLimitBytes) {
    return jsonError(413, "file_too_large", "Images must be 5 MB or smaller.");
  }
  if (!altAr || !altEn || altAr.length > 500 || altEn.length > 500) {
    return jsonError(
      400,
      "missing_alt_text",
      "Add Arabic and English alternative text before uploading.",
    );
  }

  let output: Buffer;
  let width: number;
  let height: number;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40_000_000,
      failOn: "error",
    }).rotate();
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height || !metadata.format) {
      return jsonError(415, "invalid_image", "The selected file is not a valid image.");
    }
    width = metadata.width;
    height = metadata.height;
    output = await image.webp({ quality: 84, effort: 4 }).toBuffer();
  } catch {
    return jsonError(415, "invalid_image", "The selected file could not be decoded.");
  }

  const objectKey = `media/${randomUUID()}.webp`;
  const publicUrl = `${r2.publicUrl}/${objectKey}`;
  const client = createR2Client(r2);
  try {
    await client.send(
      new PutObjectCommand({
        Bucket: r2.bucket,
        Key: objectKey,
        Body: output,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    const [asset] = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(media)
        .values({
          url: publicUrl,
          altAr,
          altEn,
          objectKey,
          width,
          height,
          mime: "image/webp",
          sizeBytes: output.byteLength,
        })
        .returning();
      await tx.insert(auditLog).values({
        adminId: access.identity.userId,
        action: "create",
        entity: "media",
        entityId: String(created.id),
        diff: createJsonDiff(null, {
          url: publicUrl,
          altAr,
          altEn,
          width: created.width,
          height: created.height,
          mime: created.mime,
          sizeBytes: created.sizeBytes,
        }),
      });
      return [created];
    });
    return Response.json({ ok: true, asset }, { status: 201 });
  } catch {
    await client
      .send(new DeleteObjectCommand({ Bucket: r2.bucket, Key: objectKey }))
      .catch(() => undefined);
    return jsonError(502, "upload_failed", "The image could not be stored.");
  } finally {
    client.destroy();
  }
}
