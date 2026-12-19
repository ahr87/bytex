const metaCookiePattern = /^fb\.1\.\d{1,16}\.[A-Za-z0-9._-]{1,450}$/u;
const maxMetaCookieLength = 512;

export type MetaAttributionCookies = {
  fbp?: string;
  fbc?: string;
};

export function sanitizeMetaCookie(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > maxMetaCookieLength ||
    !metaCookiePattern.test(value)
  ) {
    return undefined;
  }
  return value;
}

export function readMetaAttributionCookies(cookieHeader: string) {
  const values = new Map<string, string>();
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    if (name !== "_fbp" && name !== "_fbc") continue;
    values.set(name, part.slice(separator + 1).trim());
  }

  return {
    fbp: sanitizeMetaCookie(values.get("_fbp")),
    fbc: sanitizeMetaCookie(values.get("_fbc")),
  } satisfies MetaAttributionCookies;
}

export function readMetaAttributionCookie(
  cookieHeader: string,
  name: keyof MetaAttributionCookies,
) {
  return readMetaAttributionCookies(cookieHeader)[name];
}

export function buildMetaFbc(fbclid: string, timestampMs: number) {
  if (
    !Number.isSafeInteger(timestampMs) ||
    !/^[A-Za-z0-9._-]{1,450}$/u.test(fbclid)
  ) {
    return undefined;
  }
  return sanitizeMetaCookie(`fb.1.${timestampMs}.${fbclid}`);
}
