import { headers } from "next/headers";
import type { SiteData } from "./types";
import { SitePageView } from "./site-page-view";

export async function SitePage({ data }: { data: SiteData }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <SitePageView
      data={data}
      nonce={nonce}
      showAdminE2ENavigation={process.env.ADMIN_E2E_TEST === "1"}
    />
  );
}
