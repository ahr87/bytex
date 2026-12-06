import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";
import { firstNonEmptySeoValue, publicPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPage("home", "ar");
  if (!data) return {};
  const title = firstNonEmptySeoValue(
    data.page.seoTitle,
    data.settings?.defaultSeoTitle,
    data.page.title,
  ) ?? data.page.title;
  const description =
    firstNonEmptySeoValue(
      data.page.seoDescription,
      data.settings?.defaultSeoDescription,
    ) ?? "متاجر إلكترونية مخصصة للبائعين في العراق.";

  return publicPageMetadata({
    locale: "ar",
    slug: "home",
    title,
    description,
    image: firstNonEmptySeoValue(
      data.page.ogImageUrl,
      data.settings?.ogImageUrl,
    ),
    maintenanceMode: data.settings?.maintenanceMode,
  });
}

export default async function Home() {
  const data = await getPage("home", "ar");

  if (!data) {
    notFound();
  }

  return <SitePage data={data} />;
}
