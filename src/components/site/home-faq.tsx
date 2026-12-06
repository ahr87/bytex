import type { SiteData } from "./types";
import { asText } from "./types";
import styles from "./home-faq.module.css";

export function Faq({
  content,
  data,
}: {
  content: Record<string, unknown>;
  data: SiteData;
}) {
  return (
    <section className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto max-w-[900px]">
        <h2 className="m-0 text-[clamp(2rem,4.7vw,3.75rem)] font-bold leading-[1.2] tracking-[-.035em]">
          {asText(content.title)}
        </h2>
        <div className="mt-8 space-y-3">
          {data.faqs.map((faq, index) => (
            <details
              key={faq.id}
              className={`${styles.faqItem} glass-surface overflow-hidden rounded-[20px]`}
              open={index === 0}
            >
              <summary
                className={`${styles.faqSummary} flex min-h-[72px] cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start text-base font-semibold text-white sm:px-6 sm:text-lg`}
              >
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className={`${styles.faqToggle} flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl text-teal`}
                />
              </summary>
              <div id={`faq-${faq.id}`} className={styles.faqPanel}>
                <div>
                  <p className="m-0 px-5 pb-5 text-sm leading-7 text-[#a9bfce] sm:px-6 sm:pb-6 sm:text-base">
                    {faq.answer}
                  </p>
                </div>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
