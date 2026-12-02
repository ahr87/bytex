import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lead?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<PageProps, "params">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPage(slug);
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
    alternates: { canonical: slug === "home" ? "/" : `/${slug}` },
    openGraph: {
      title,
      description,
      images: image ? [image] : undefined,
      type: "website",
    },
  };
}

export default async function ContentPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const data = await getPage(slug);
  if (!data) notFound();

  const lead = Array.isArray(query.lead) ? query.lead[0] : query.lead;
  const formStatus =
    slug === "contact" && ["sent", "invalid", "error"].includes(lead ?? "")
      ? (lead as "sent" | "invalid" | "error")
      : undefined;

  return <SitePage data={data} formStatus={formStatus} />;
}
