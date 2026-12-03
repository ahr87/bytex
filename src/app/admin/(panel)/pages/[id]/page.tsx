import PageEditor from "@/app/admin/ui/page-editor";
import { requireAdminPage } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminPageEditorRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const pageId = Number(id);
  if (!Number.isSafeInteger(pageId) || pageId < 1) {
    return <p className="admin-error">معرّف الصفحة غير صالح.</p>;
  }

  const r2Configured = Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET &&
      process.env.R2_PUBLIC_URL,
  );

  return <PageEditor pageId={pageId} r2Configured={r2Configured} />;
}
