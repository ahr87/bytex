import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";
import { localizedAlternates, localizedOpenGraph } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPage(slug, "ar");
  if (!data) return {};

  const title =
    data.page.seoTitle ?? data.settings?.defaultSeoTitle ?? data.page.title;
  const description =
    data.page.seoDescription ??
    data.settings?.defaultSeoDescription ??
    undefined;
  const image = data.page.ogImageUrl || data.settings?.ogImageUrl || undefined;

  return {
    title,
    description,
    alternates: localizedAlternates(slug, "ar"),
    openGraph: {
      ...localizedOpenGraph("ar"),
      title,
      description,
      images: image ? [image] : undefined,
      type: "website",
    },
  };
}

export default async function ContentPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPage(slug, "ar");
  if (!data) notFound();

  return <SitePage data={data} />;
}
