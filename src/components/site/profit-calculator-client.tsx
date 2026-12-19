"use client";

import ProfitCalculator from "./profit-calculator-ui";
import { dispatchPublicAnalyticsEvent } from "./public-analytics";
import type { ProfitCalculatorContent } from "@/lib/content/section-schemas";

export default function ProfitCalculatorClient({
  locale,
  whatsappNumber,
  copy,
}: {
  locale: "ar" | "en";
  whatsappNumber: string;
  copy: ProfitCalculatorContent;
}) {
  const path = locale === "en" ? "/en/profit" : "/profit";

  return (
    <ProfitCalculator
      locale={locale}
      whatsappNumber={whatsappNumber}
      copy={copy}
      onResultsFirstCalculated={() => {
        window.setTimeout(() => {
          dispatchPublicAnalyticsEvent({
            eventName: "profit_calculator_used",
            path,
            locale,
          });
        }, 0);
      }}
      onLeadCreated={(eventId) =>
        dispatchPublicAnalyticsEvent({
          eventName: "seller_lead_submitted",
          eventId,
          path,
          locale,
        })
      }
    />
  );
}
