import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";
import { firstNonEmptySeoValue, publicPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPage(slug, "en");
  if (!data) return {};
  const title =
    firstNonEmptySeoValue(
      data.page.seoTitle,
      data.settings?.defaultSeoTitle,
      data.page.title,
    ) ?? data.page.title;
  const description =
    firstNonEmptySeoValue(
      data.page.seoDescription,
      data.settings?.defaultSeoDescription,
    ) ?? "Custom online stores for sellers in Iraq.";
  return publicPageMetadata({
    locale: "en",
    slug,
    title,
    description,
    image: firstNonEmptySeoValue(
      data.page.ogImageUrl,
      data.settings?.ogImageUrl,
    ),
    maintenanceMode: data.settings?.maintenanceMode,
  });
}

export default async function EnglishContentPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPage(slug, "en");
  if (!data) notFound();
  return <SitePage data={data} />;
}
