"use client";

import ProfitCalculator from "./profit-calculator-ui";
import { dispatchPublicAnalyticsEvent } from "./public-analytics";

export default function ProfitCalculatorClient({
  locale,
  whatsappNumber,
}: {
  locale: "ar" | "en";
  whatsappNumber: string;
}) {
  const path = locale === "en" ? "/en/profit" : "/profit";

  return (
    <ProfitCalculator
      locale={locale}
      whatsappNumber={whatsappNumber}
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
