import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlainHomePage } from "@/components/plain-home-page";
import { getPage } from "@/lib/content/get-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPage("home");

  return {
    title:
      data?.page.seoTitle ??
      data?.settings?.defaultSeoTitle ??
      data?.page.title,
    description:
      data?.page.seoDescription ??
      data?.settings?.defaultSeoDescription ??
      undefined,
    openGraph: {
      title:
        data?.page.seoTitle ??
        data?.settings?.defaultSeoTitle ??
        data?.page.title,
      description:
        data?.page.seoDescription ??
        data?.settings?.defaultSeoDescription ??
        undefined,
      images:
        data?.page.ogImageUrl || data?.settings?.ogImageUrl
          ? [data.page.ogImageUrl || data.settings?.ogImageUrl || ""]
          : undefined,
    },
  };
}

export default async function Home() {
  const data = await getPage("home");

  if (!data) {
    notFound();
  }

  return <PlainHomePage data={data} />;
}
