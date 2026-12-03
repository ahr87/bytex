import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";
import { localizedAlternates, localizedOpenGraph } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPage("home", "ar");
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
    alternates: localizedAlternates("home", "ar"),
    openGraph: {
      ...localizedOpenGraph("ar"),
      title,
      description,
      images: image ? [image] : undefined,
      type: "website",
    },
  };
}

export default async function Home() {
  const data = await getPage("home", "ar");

  if (!data) {
    notFound();
  }

  return <SitePage data={data} />;
}
