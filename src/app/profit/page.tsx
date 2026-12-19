import { ProfitPage, getProfitMetadata } from "@/components/site/profit-page";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return getProfitMetadata("ar");
}

export default function ArabicProfitPage() {
  return <ProfitPage locale="ar" />;
}
