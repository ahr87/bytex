"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { CartDialog } from "../shared/cart-dialog";
import {
  addCartLine,
  chooseDesignHref,
  type CartLine,
} from "../shared/commerce";
import { DemoBar, DemoOutro } from "../shared/demo-chrome";
import { Price } from "../shared/price";
import {
  bottoms,
  chestRange,
  garmentImage,
  garments,
  imageSize,
  sizeForChest,
  sizes,
  tops,
  type Garment,
  type Size,
} from "./data";
import styles from "./store.module.css";

type ColorChoices = Record<string, 0 | 1>;

export function FashionStore({ whatsappNumber }: { whatsappNumber: string }) {
  const [top, setTop] = useState(0);
  const [bottom, setBottom] = useState(0);
  const [colors, setColors] = useState<ColorChoices>({});
  const [size, setSize] = useState<Size>("M");
  const [chest, setChest] = useState<number>(chestRange.start);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [typedName, setTypedName] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const cart = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLElement>(null);

  const storeName = typedName.trim() || "تفصال";
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const outfit = [tops[top], bottoms[bottom]];
  const total = outfit.reduce((sum, item) => sum + item.price, 0);
  const missing = outfit.filter((item) => item.soldOut.includes(size));
  const suggested = sizeForChest(chest);
  const chooseHref = chooseDesignHref(
    whatsappNumber,
    "نموذج متجر الأزياء",
    typedName,
  );

  const colorOf = (item: Garment) => item.colors[colors[item.id] ?? 0];
  const pickColor = (item: Garment, index: 0 | 1) =>
    setColors((current) => ({ ...current, [item.id]: index }));

  function add(items: Garment[], chosenSize: Size, message: string) {
    setLines((current) =>
      items.reduce((next, item) => {
        const color = colorOf(item);
        return addCartLine(next, {
          key: `${item.id}-${color.id}-${chosenSize}`,
          title: item.name,
          detail: `${color.name}، مقاس ${chosenSize}`,
          price: item.price,
          image: garmentImage(item.id, color.id),
          field: "#f8dbe4",
          fit: "contain",
        });
      }, current),
    );
    setAnnouncement(message);
    cart.current?.showModal();
  }

  function tryOn(item: Garment) {
    if (item.kind === "top") setTop(tops.indexOf(item));
    else setBottom(bottoms.indexOf(item));
    stage.current?.scrollIntoView({ block: "start" });
  }

  function shuffle() {
    const other = (length: number, current: number) =>
      (current + 1 + Math.floor(Math.random() * (length - 1))) % length;
    setTop((current) => other(tops.length, current));
    setBottom((current) => other(bottoms.length, current));
  }

  return (
    <div className={styles.store}>
      <DemoBar
        typedName={typedName}
        onName={setTypedName}
        chooseHref={chooseHref}
      />

      <main>
        <section ref={stage} className={styles.stage} aria-labelledby="fit-t">
          <header className={styles.header}>
            <p className={styles.brand}>{storeName}</p>
            <nav className={styles.nav} aria-label="أقسام المتجر">
              <a href="#size">اعرف مقاسك</a>
              <a href="#pieces">كل القطع</a>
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

          <div className={styles.builder}>
            <h1 id="fit-t" className={styles.title}>
              طقمك على كيفك
            </h1>

            <div className={styles.board}>
              <Rail
                label="القطعة العلوية"
                items={tops}
                index={top}
                onIndex={setTop}
                colorOf={colorOf}
                kind="top"
              />
              <Rail
                label="القطعة السفلية"
                items={bottoms}
                index={bottom}
                onIndex={setBottom}
                colorOf={colorOf}
                kind="bottom"
              />
            </div>

            <div className={styles.panel}>
              <p className={styles.hint}>
                اسحب القطع يمين ويسار حتى يعجبك الطقم.
              </p>
              <ul className={styles.chosen}>
                {outfit.map((item) => (
                  <li key={item.kind}>
                    <strong>{item.name}</strong>
                    <Price value={item.price} />
                    <Swatches
                      item={item}
                      value={colors[item.id] ?? 0}
                      onPick={(index) => pickColor(item, index)}
                    />
                  </li>
                ))}
              </ul>
              <SizePicker name="outfit-size" value={size} onPick={setSize} />
              <div className={styles.buy}>
                <p className={styles.total}>
                  <span>الطقم كامل</span>
                  <Price value={total} />
                </p>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={missing.length > 0}
                  onClick={() => add(outfit, size, "أُضيف الطقم إلى السلة")}
                >
                  {missing.length > 0 ? "المقاس خلصان" : "أضف الطقم للسلة"}
                </button>
                <p className={styles.note} role="status">
                  {missing.length > 0
                    ? `${missing.map((item) => item.name).join(" و")}: مقاس ${size} خلصان. جرّب مقاسًا أو قطعة ثانية.`
                    : "تدفع نقدًا عند الاستلام."}
                </p>
              </div>
              <button
                type="button"
                className={styles.shuffle}
                onClick={shuffle}
              >
                اختارلي طقمًا
              </button>
            </div>
          </div>
        </section>

        <Weave />

        <section id="size" className={styles.size} aria-labelledby="size-t">
          <div className={styles.sizeText}>
            <h2 id="size-t">قيسها على قطعة عندك</h2>
            <p>
              افرش تيشيرت يناسبك، وقيس عرضه من تحت الإبط للإبط. حرّك المؤشر على
              نفس الرقم.
            </p>
            <label className={styles.ruler}>
              <span>
                العرض <bdi dir="ltr">{chest}</bdi> سم
              </span>
              <input
                type="range"
                min={chestRange.min}
                max={chestRange.max}
                value={chest}
                onChange={(event) => setChest(Number(event.target.value))}
                aria-valuetext={`${chest} سم، مقاسك ${suggested}`}
              />
            </label>
            <div className={styles.verdict}>
              <p>
                مقاسك <strong>{suggested}</strong>
              </p>
              <button
                type="button"
                onClick={() => {
                  setSize(suggested);
                  setAnnouncement(`اخترنا مقاس ${suggested} للطقم`);
                  stage.current?.scrollIntoView({ block: "start" });
                }}
              >
                اختر {suggested} لطقمك
              </button>
            </div>
          </div>
          <div
            className={styles.measured}
            style={{ "--scale": chest / chestRange.max } as CSSProperties}
            aria-hidden="true"
          >
            <Image
              src={garmentImage("tee", "green")}
              alt=""
              {...imageSize.top}
              sizes="(max-width: 860px) 100vw, 50vw"
            />
            <span className={styles.tape}>
              <bdi dir="ltr">{chest}</bdi>
            </span>
          </div>
        </section>

        <Weave flip />

        <section
          id="pieces"
          className={styles.pieces}
          aria-labelledby="pieces-t"
        >
          <h2 id="pieces-t">كل القطع</h2>
          <ul>
            {garments.map((item) => (
              <Piece
                key={item.id}
                item={item}
                color={colors[item.id] ?? 0}
                defaultSize={size}
                onColor={(index) => pickColor(item, index)}
                onTry={() => tryOn(item)}
                onAdd={(chosen) =>
                  add([item], chosen, `أُضيف ${item.name} إلى السلة`)
                }
              />
            ))}
          </ul>
        </section>
      </main>

      <DemoOutro typedName={typedName} chooseHref={chooseHref} />

      <p className={styles.srOnly} role="status">
        {announcement}
      </p>
      <CartDialog
        ref={cart}
        lines={lines}
        setLines={setLines}
        storeName={storeName}
        chooseHref={chooseHref}
        itemsLabel="القطع"
        emptyText="السلة فارغة. ركّب طقمًا وارجع هنا."
        backLabel="ارجع للقطع"
      />
    </div>
  );
}

/** A swipeable row. Whichever garment rests in the middle joins the outfit. */
function Rail({
  label,
  items,
  index,
  onIndex,
  colorOf,
  kind,
}: {
  label: string;
  items: Garment[];
  index: number;
  onIndex: (index: number) => void;
  colorOf: (item: Garment) => Garment["colors"][number];
  kind: "top" | "bottom";
}) {
  const track = useRef<HTMLDivElement>(null);
  const settling = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Distances are measured on screen, so the same code works in RTL and LTR.
  const distance = useCallback((child: Element) => {
    const box = track.current!.getBoundingClientRect();
    const item = child.getBoundingClientRect();
    return item.left + item.width / 2 - (box.left + box.width / 2);
  }, []);

  useEffect(() => {
    const child = track.current?.children[index];
    if (!child) return;
    const left = distance(child);
    if (Math.abs(left) > 2) track.current!.scrollBy({ left });
  }, [distance, index]);

  useEffect(() => () => clearTimeout(settling.current), []);

  function onScroll() {
    clearTimeout(settling.current);
    settling.current = setTimeout(() => {
      if (!track.current) return;
      const offsets = [...track.current.children].map((child) =>
        Math.abs(distance(child)),
      );
      onIndex(offsets.indexOf(Math.min(...offsets)));
    }, 110);
  }

  return (
    <div
      className={kind === "top" ? styles.topRail : styles.bottomRail}
      role="group"
      aria-label={label}
    >
      <div ref={track} className={styles.track} onScroll={onScroll}>
        {items.map((item, position) => {
          const color = colorOf(item);
          return (
            <div
              key={item.id}
              className={position === index ? styles.worn : styles.waiting}
              aria-hidden={position !== index}
            >
              <Image
                src={garmentImage(item.id, color.id)}
                alt={`${item.name}، ${color.name}`}
                {...imageSize[kind]}
                priority={position < 2}
                draggable={false}
                sizes="(max-width: 860px) 100vw, 45vw"
              />
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className={styles.previous}
        disabled={index === 0}
        onClick={() => onIndex(index - 1)}
        aria-label={`${label} السابقة`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 5 7 7-7 7" />
        </svg>
      </button>
      <button
        type="button"
        className={styles.next}
        disabled={index === items.length - 1}
        onClick={() => onIndex(index + 1)}
        aria-label={`${label} التالية`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 5-7 7 7 7" />
        </svg>
      </button>
    </div>
  );
}

function Swatches({
  item,
  value,
  onPick,
}: {
  item: Garment;
  value: 0 | 1;
  onPick: (index: 0 | 1) => void;
}) {
  return (
    <div
      className={styles.swatches}
      role="group"
      aria-label={`لون ${item.name}`}
    >
      {item.colors.map((color, index) => (
        <button
          key={color.id}
          type="button"
          aria-pressed={value === index}
          aria-label={color.name}
          title={color.name}
          onClick={() => onPick(index as 0 | 1)}
        >
          <span style={{ background: color.swatch }} />
        </button>
      ))}
    </div>
  );
}

function SizePicker({
  name,
  value,
  onPick,
  soldOut = [],
  label = "المقاس",
}: {
  name: string;
  value: Size;
  onPick: (size: Size) => void;
  soldOut?: Size[];
  label?: string;
}) {
  return (
    <fieldset className={styles.sizes}>
      <legend>{label}</legend>
      {sizes.map((item) => (
        <label key={item}>
          <input
            type="radio"
            name={name}
            checked={value === item}
            disabled={soldOut.includes(item)}
            onChange={() => onPick(item)}
          />
          <span>{item}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Piece({
  item,
  color,
  defaultSize,
  onColor,
  onTry,
  onAdd,
}: {
  item: Garment;
  color: 0 | 1;
  defaultSize: Size;
  onColor: (index: 0 | 1) => void;
  onTry: () => void;
  onAdd: (size: Size) => void;
}) {
  const [picked, setPicked] = useState<Size | null>(null);
  const size = picked ?? defaultSize;
  const soldOut = item.soldOut.includes(size);
  const shown = item.colors[color];
  return (
    <li className={item.kind === "top" ? styles.pieceTop : styles.pieceBottom}>
      <button
        type="button"
        className={styles.pieceImage}
        onClick={onTry}
        aria-label={`جرّب ${item.name} بالطقم`}
      >
        <Image
          src={garmentImage(item.id, shown.id)}
          alt=""
          {...imageSize[item.kind]}
          sizes="(max-width: 700px) 50vw, 25vw"
        />
        <span>جرّبها بالطقم</span>
      </button>
      <div className={styles.pieceHead}>
        <div>
          <h3>{item.name}</h3>
          <p>{item.cloth}</p>
        </div>
        <Price value={item.price} />
      </div>
      <Swatches item={item} value={color} onPick={onColor} />
      <SizePicker
        name={`${item.id}-size`}
        label={`مقاس ${item.name}`}
        value={size}
        onPick={setPicked}
        soldOut={item.soldOut}
      />
      <button
        type="button"
        className={styles.pieceAdd}
        disabled={soldOut}
        onClick={() => onAdd(size)}
      >
        {soldOut ? `مقاس ${size} خلصان` : "أضف للسلة"}
      </button>
    </li>
  );
}

/** Woven band after the flat-woven rugs of Samawah, drawn as repeating stitches. */
function Weave({ flip = false }: { flip?: boolean }) {
  const id = flip ? "weave-b" : "weave-a";
  return (
    <svg
      className={styles.weave}
      style={flip ? { transform: "scaleY(-1)" } : undefined}
      aria-hidden="true"
      width="100%"
      height="72"
    >
      <defs>
        <pattern id={id} width="96" height="72" patternUnits="userSpaceOnUse">
          <rect width="96" height="72" fill="#6d1232" />
          <rect width="96" height="6" fill="#f2b632" />
          <rect y="66" width="96" height="6" fill="#1f7a55" />
          <path
            fill="#f5b3c8"
            d="M42 12h12v6h6v6h6v6h6v12h-6v6h-6v6h-6v6H42v-6h-6v-6h-6v-6h-6V30h6v-6h6v-6h6z"
          />
          <path fill="#24378f" d="M42 24h12v6h6v12h-6v6H42v-6h-6V30h6z" />
          <path fill="#f2b632" d="M45 33h6v6h-6z" />
          <path
            fill="#f2b632"
            d="M0 24h6v6h6v12H6v6H0zM96 24h-6v6h-6v12h6v6h6z"
          />
          <path
            fill="#fff"
            d="M12 12h6v6h-6zM78 12h6v6h-6zM12 54h6v6h-6zM78 54h6v6h-6z"
          />
        </pattern>
      </defs>
      <rect width="100%" height="72" fill={`url(#${id})`} />
    </svg>
  );
}
