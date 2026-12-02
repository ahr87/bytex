import { SitePage } from "@/components/site/site-page";
import { getPage } from "@/lib/content/get-page";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  const data = await getPage("not-found").catch(() => null);
  if (!data) {
    return (
      <main
        className="min-h-screen bg-ink px-page py-section text-paper"
        dir="rtl"
      >
        <h1 className="mx-auto max-w-site text-3xl font-bold">404</h1>
      </main>
    );
  }

  return <SitePage data={data} />;
}
