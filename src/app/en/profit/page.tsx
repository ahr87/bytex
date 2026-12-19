import { ProfitPage, getProfitMetadata } from "@/components/site/profit-page";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return getProfitMetadata("en");
}

export default function EnglishProfitPage() {
  return <ProfitPage locale="en" />;
}
