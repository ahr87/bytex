"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { formatIqd } from "@/components/site/types";
import { CartDialog } from "./cart-dialog";
import {
  chooseDesignMessage,
  samplerPrice,
  samplerSize,
  scents,
  type CartLine,
  type Scent,
} from "./data";
import styles from "./store.module.css";

const bottle = (id: string) => `/demo/perfume/${id}.webp`;
const paint = (scent: Scent) =>
  ({ "--field": scent.field, "--ink": scent.ink }) as CSSProperties;

export function Price({ value }: { value: number }) {
  return <bdi dir="ltr">{formatIqd(value)}</bdi>;
}

export function PerfumeStore({ whatsappNumber }: { whatsappNumber: string }) {
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [origin, setOrigin] = useState("50% 100%");
  const [size, setSize] = useState<50 | 100>(50);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [samples, setSamples] = useState<string[]>([]);
  const [typedName, setTypedName] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const cart = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLElement>(null);

  const scent = scents[active];
  const storeName = typedName.trim() || "رازقي";
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const chooseHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(chooseDesignMessage(typedName))}`
    : "/contact";

  function pick(index: number, event: MouseEvent<HTMLElement>) {
    if (index === active) return;
    // The new colour floods the stage from the bottle that was pressed.
    const area = stage.current?.getBoundingClientRect();
    const from = event.currentTarget.getBoundingClientRect();
    if (area) {
      setOrigin(
        `${from.left + from.width / 2 - area.left}px ${from.top + from.height / 2 - area.top}px`,
      );
    }
    setPrevious(active);
    setActive(index);
  }

  function addLine(line: Omit<CartLine, "quantity">) {
    setLines((current) =>
      current.some((item) => item.key === line.key)
        ? current.map((item) =>
            item.key === line.key
              ? { ...item, quantity: Math.min(item.quantity + 1, 9) }
              : item,
          )
        : [...current, { ...line, quantity: 1 }],
    );
    setAnnouncement(`أُضيف ${line.title} إلى السلة`);
    cart.current?.showModal();
  }

  function addScent(item: Scent, ml: 50 | 100) {
    addLine({
      key: `${item.id}-${ml}`,
      title: item.name,
      detail: `${ml} مل`,
      price: ml === 50 ? item.price50 : item.price100,
      image: bottle(item.id),
      field: item.field,
    });
  }

  function toggleSample(id: string) {
    setSamples((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < samplerSize
          ? [...current, id]
          : current,
    );
  }

  const chosen = samples.map((id) => scents.find((item) => item.id === id)!);
  const missing = samplerSize - samples.length;

  return (
    <div className={styles.store}>
      <div className={styles.demoBar}>
        <Link href="/work" className={styles.demoBack}>
          <span>نموذج تجريبي</span>
          <span className={styles.wide}> من BYTEX</span>
        </Link>
        <label className={styles.nameField}>
          <span className={styles.wide}>شوف اسمك عليه</span>
          <input
            value={typedName}
            onChange={(event) => setTypedName(event.target.value)}
            maxLength={18}
            placeholder="اكتب اسم متجرك"
            aria-label="اكتب اسم متجرك ليظهر على النموذج"
            autoComplete="off"
          />
        </label>
        <a
          className={styles.demoChoose}
          href={chooseHref}
          target="_blank"
          rel="noreferrer"
        >
          اختر<span className={styles.wide}> هذا النموذج</span>
        </a>
      </div>

      <main>
        <section
          ref={stage}
          className={styles.stage}
          style={paint(scent)}
          aria-label="العطر المختار"
        >
          <div
            aria-hidden="true"
            className={styles.fieldBase}
            style={{ background: scents[previous ?? active].field }}
          />
          <div
            key={scent.id}
            aria-hidden="true"
            className={
              previous === null ? styles.fieldStill : styles.fieldFlood
            }
            style={{ "--from": origin } as CSSProperties}
          />

          <header className={styles.header}>
            <p className={styles.brand}>{storeName}</p>
            <nav className={styles.nav} aria-label="أقسام المتجر">
              <a href="#shelf">كل العطور</a>
              <a href="#samples">علبة التجربة</a>
            </nav>
            <button
              type="button"
              className={styles.cartButton}
              onClick={() => cart.current?.showModal()}
            >
              السلة
              <span aria-label={`${count} في السلة`}>{count}</span>
            </button>
          </header>

          <div className={styles.hero}>
            <h1 key={`${scent.id}-name`} className={styles.scentName}>
              {scent.name}
            </h1>
            <div key={`${scent.id}-bottle`} className={styles.bottle}>
              <Image
                src={bottle(scent.id)}
                alt={`زجاجة عطر ${scent.name}`}
                width={1000}
                height={1250}
                priority
                sizes="(max-width: 860px) 80vw, 44vw"
              />
            </div>
            <div className={styles.story}>
              <p>{scent.line}</p>
              <dl className={styles.notes}>
                {(["أول رشّة", "بعد ساعة", "آخر الليل"] as const).map(
                  (label, index) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{scent.notes[index]}</dd>
                    </div>
                  ),
                )}
              </dl>
            </div>
            <div className={styles.buy}>
              <fieldset className={styles.sizes}>
                <legend>الحجم</legend>
                {([50, 100] as const).map((ml) => (
                  <label key={ml}>
                    <input
                      type="radio"
                      name="size"
                      checked={size === ml}
                      onChange={() => setSize(ml)}
                    />
                    <span>{ml} مل</span>
                  </label>
                ))}
              </fieldset>
              <p className={styles.stagePrice}>
                <Price value={size === 50 ? scent.price50 : scent.price100} />
              </p>
              <button
                type="button"
                className={styles.addButton}
                onClick={() => addScent(scent, size)}
              >
                أضف للسلة
              </button>
              <p className={styles.cod}>تدفع نقدًا عند الاستلام</p>
            </div>
          </div>

          <div className={styles.picker} role="group" aria-label="اختر عطرًا">
            {scents.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={index === active}
                style={paint(item)}
                onClick={(event) => pick(index, event)}
              >
                <Image src={bottle(item.id)} alt="" width={80} height={100} />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="shelf" className={styles.shelf} aria-labelledby="shelf-t">
          <h2 id="shelf-t">كل العطور</h2>
          <ul>
            {scents.map((item) => (
              <li key={item.id} style={paint(item)}>
                <div className={styles.tileText}>
                  <h3>{item.name}</h3>
                  <p>
                    {item.when}، {item.notes[1]} و{item.notes[2]}
                  </p>
                </div>
                <Image
                  src={bottle(item.id)}
                  alt={`زجاجة عطر ${item.name}`}
                  width={1000}
                  height={1250}
                  sizes="(max-width: 700px) 50vw, 33vw"
                />
                <div className={styles.tileBuy}>
                  <Price value={item.price50} />
                  <button
                    type="button"
                    onClick={() => addScent(item, 50)}
                    aria-label={`أضف ${item.name} 50 مل للسلة`}
                  >
                    أضف
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="samples"
          className={styles.samples}
          aria-labelledby="samples-t"
        >
          <div className={styles.samplesText}>
            <h2 id="samples-t">شمّ قبل ما تشتري</h2>
            <p>اختر 3 عطور، ونوصّلها لك بعلبة وحدة، كل واحد 5 مل.</p>
            <div
              className={styles.sampleChoices}
              role="group"
              aria-label="اختر 3 عينات"
            >
              {scents.map((item) => {
                const on = samples.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    disabled={!on && missing === 0}
                    style={paint(item)}
                    onClick={() => toggleSample(item.id)}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
            <div className={styles.sampleBuy}>
              <button
                type="button"
                disabled={missing > 0}
                onClick={() => {
                  addLine({
                    key: `samples-${[...samples].sort().join("-")}`,
                    title: "علبة التجربة",
                    detail: chosen.map((item) => item.name).join("، "),
                    price: samplerPrice,
                    image: bottle(chosen[0].id),
                    field: chosen[0].field,
                  });
                  setSamples([]);
                }}
              >
                {missing === 0
                  ? "أضف العلبة للسلة"
                  : missing === samplerSize
                    ? "اختر 3 عطور"
                    : missing === 1
                      ? "باقي عطر واحد"
                      : "باقي عطران"}
              </button>
              <Price value={samplerPrice} />
            </div>
          </div>
          <div className={styles.box} aria-hidden="true">
            {Array.from({ length: samplerSize }, (_, index) => {
              const item = chosen[index];
              return (
                <div
                  key={item?.id ?? `empty-${index}`}
                  className={item ? styles.slotFull : styles.slot}
                  style={item ? paint(item) : undefined}
                >
                  {item ? (
                    <>
                      <Image
                        src={bottle(item.id)}
                        alt=""
                        width={240}
                        height={300}
                      />
                      <span>{item.name}</span>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <aside className={styles.bytex} aria-labelledby="bytex-t">
        <h2 id="bytex-t">
          {typedName.trim() ? (
            <>هذا {typedName.trim()}. ناقصه منتجاتك.</>
          ) : (
            <>هذا النموذج ممكن يكون متجرك.</>
          )}
        </h2>
        <p>
          نبدّل الاسم والألوان والخطوط والصور والمنتجات، وتبقى تجربة الشراء مثل
          ما جرّبتها.
        </p>
        <div>
          <a href={chooseHref} target="_blank" rel="noreferrer">
            اختر هذا النموذج عبر واتساب
          </a>
          <Link href="/#pricing">شوف الباقات</Link>
        </div>
        <small>
          المتجر والعطور والأسعار هنا للعرض فقط. لا يُرسل أي طلب ولا تُحفظ أي
          بيانات.
        </small>
      </aside>

      <p className={styles.srOnly} role="status">
        {announcement}
      </p>
      <CartDialog
        ref={cart}
        lines={lines}
        setLines={setLines}
        storeName={storeName}
        chooseHref={chooseHref}
      />
    </div>
  );
}
