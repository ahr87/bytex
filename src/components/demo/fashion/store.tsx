"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { CartDialog } from "../shared/cart-dialog";
import {
  addCartLine,
  chooseDesignHref,
  type CartLine,
} from "../shared/commerce";
import { DemoBar, DemoOutro } from "../shared/demo-chrome";
import { Price } from "../shared/price";
import {
  chestRange,
  looks,
  photo,
  pieceById,
  pieces,
  sizeForChest,
  sizes,
  type Department,
  type Piece,
  type Size,
} from "./data";
import styles from "./store.module.css";

const departments: { id: Department; name: string }[] = [
  { id: "women", name: "نسائي" },
  { id: "men", name: "رجالي" },
];

export function FashionStore({ whatsappNumber }: { whatsappNumber: string }) {
  const [department, setDepartment] = useState<Department>("women");
  const [active, setActive] = useState(0);
  const [removed, setRemoved] = useState<string[]>([]);
  const [size, setSize] = useState<Size>("M");
  const [chest, setChest] = useState<number>(chestRange.start);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [typedName, setTypedName] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const cart = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLElement>(null);

  const storeName = typedName.trim() || "تفصال";
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const shownLooks = looks.filter((look) => look.department === department);
  const look = shownLooks[active];
  const wanted = look.tags
    .map((tag) => pieceById(tag.piece))
    .filter((piece) => !removed.includes(piece.id));
  const total = wanted.reduce((sum, piece) => sum + piece.price, 0);
  const missing = wanted.filter((piece) => piece.soldOut.includes(size));
  const whole = wanted.length === look.tags.length;
  const suggested = sizeForChest(chest);
  const chooseHref = chooseDesignHref(
    whatsappNumber,
    "نموذج متجر الأزياء",
    typedName,
  );

  function switchTo(next: Department) {
    setDepartment(next);
    setActive(0);
  }

  function toggle(id: string) {
    setRemoved((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function add(items: Piece[], chosenSize: Size, message: string) {
    setLines((current) =>
      items.reduce(
        (next, item) =>
          addCartLine(next, {
            key: `${item.id}-${chosenSize}`,
            title: item.name,
            detail: `مقاس ${chosenSize}`,
            price: item.price,
            image: photo(item.id),
            field: "#d9d6d0",
            fit: "cover",
          }),
        current,
      ),
    );
    setAnnouncement(message);
    cart.current?.showModal();
  }

  return (
    <div className={styles.store} data-department={department}>
      <DemoBar
        typedName={typedName}
        onName={setTypedName}
        chooseHref={chooseHref}
      />

      <main>
        <section ref={stage} className={styles.stage} aria-labelledby="look-t">
          <header className={styles.header}>
            <p className={styles.brand}>{storeName}</p>
            <div
              className={styles.departments}
              role="group"
              aria-label="قسم المتجر"
            >
              {departments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={department === item.id}
                  onClick={() => switchTo(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.cartButton}
              onClick={() => cart.current?.showModal()}
            >
              السلة
              <span aria-label={`${count} في السلة`}>{count}</span>
            </button>
          </header>

          <div className={styles.shop}>
            <h1 id="look-t" className={styles.title}>
              اللي بالصورة، بضغطة
            </h1>

            <div className={styles.gallery} key={department}>
              {shownLooks.map((item, index) => {
                const open = index === active;
                return (
                  <div
                    key={item.id}
                    className={open ? styles.lookOpen : styles.look}
                  >
                    <div className={styles.frame}>
                      <Image
                        src={photo(item.id)}
                        alt={open ? `إطلالة ${item.name}` : ""}
                        width={1200}
                        height={1600}
                        priority
                        sizes="(max-width: 860px) 80vw, 600px"
                      />
                      {open
                        ? item.tags.map((tag) => {
                            const piece = pieceById(tag.piece);
                            return (
                              <button
                                key={tag.piece}
                                type="button"
                                className={styles.tag}
                                style={{
                                  // keeps the whole tag on the photo on small phones
                                  left: `clamp(70px, ${tag.x}%, calc(100% - 70px))`,
                                  top: `max(${tag.y}%, 30px)`,
                                }}
                                aria-pressed={!removed.includes(piece.id)}
                                aria-label={`${piece.name} ضمن الإطلالة`}
                                onClick={() => toggle(piece.id)}
                              >
                                <svg viewBox="0 0 16 16" aria-hidden="true">
                                  {removed.includes(piece.id) ? (
                                    <path d="M8 3v10M3 8h10" />
                                  ) : (
                                    <path d="m3 8.5 3.2 3.2L13 5" />
                                  )}
                                </svg>
                                <Price value={piece.price} />
                              </button>
                            );
                          })
                        : null}
                    </div>
                    {open ? null : (
                      <button
                        type="button"
                        className={styles.lookPick}
                        onClick={() => setActive(index)}
                        aria-label={`اعرض إطلالة ${item.name}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className={styles.panel}>
              <p className={styles.lookName}>{look.name}</p>
              <ul className={styles.chosen}>
                {look.tags.map((tag) => {
                  const piece = pieceById(tag.piece);
                  return (
                    <li key={piece.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!removed.includes(piece.id)}
                          onChange={() => toggle(piece.id)}
                        />
                        <span>{piece.name}</span>
                        <Price value={piece.price} />
                      </label>
                    </li>
                  );
                })}
              </ul>
              <SizePicker name="look-size" value={size} onPick={setSize} />
              <div className={styles.buy}>
                <p className={styles.total}>
                  <span>{whole ? "الإطلالة كاملة" : "القطع المختارة"}</span>
                  <Price value={total} />
                </p>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={missing.length > 0 || wanted.length === 0}
                  onClick={() =>
                    add(wanted, size, "أُضيفت القطع المختارة إلى السلة")
                  }
                >
                  {wanted.length === 0
                    ? "اختر قطعة"
                    : missing.length > 0
                      ? "المقاس خلصان"
                      : whole
                        ? "أضف الإطلالة للسلة"
                        : "أضف المختار للسلة"}
                </button>
                <p className={styles.note} role="status">
                  {missing.length > 0
                    ? `${missing.map((item) => item.name).join(" و")}: مقاس ${size} خلصان. اختر مقاسًا ثانيًا أو شيل القطعة.`
                    : "تدفع نقدًا عند الاستلام."}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="pieces"
          className={styles.pieces}
          aria-labelledby="pieces-t"
        >
          <h2 id="pieces-t">
            {department === "women" ? "كل النسائي" : "كل الرجالي"}
          </h2>
          <ul key={department}>
            {pieces
              .filter((piece) => piece.department === department)
              .map((piece) => (
                <PieceCard
                  key={piece.id}
                  piece={piece}
                  defaultSize={size}
                  onAdd={(chosen) =>
                    add([piece], chosen, `أُضيف ${piece.name} إلى السلة`)
                  }
                />
              ))}
          </ul>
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
                  setAnnouncement(`اخترنا مقاس ${suggested}`);
                  stage.current?.scrollIntoView({ block: "start" });
                }}
              >
                اختر {suggested} وارجع للإطلالة
              </button>
            </div>
          </div>
          <div className={styles.measured} aria-hidden="true">
            <Image
              src={photo("size-tee")}
              alt=""
              width={1000}
              height={1000}
              sizes="(max-width: 860px) 100vw, 45vw"
            />
            <span className={styles.tape}>
              <bdi dir="ltr">{chest}</bdi>
            </span>
          </div>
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
        emptyText="السلة فارغة. اختر إطلالة وارجع هنا."
        backLabel="ارجع للإطلالات"
      />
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

function PieceCard({
  piece,
  defaultSize,
  onAdd,
}: {
  piece: Piece;
  defaultSize: Size;
  onAdd: (size: Size) => void;
}) {
  const [picked, setPicked] = useState<Size | null>(null);
  const size = picked ?? defaultSize;
  const soldOut = piece.soldOut.includes(size);
  return (
    <li className={styles.piece}>
      <div className={styles.pieceImage}>
        <Image
          src={photo(piece.id)}
          alt={piece.name}
          width={800}
          height={1000}
          sizes="(max-width: 1100px) 50vw, 25vw"
        />
      </div>
      <div className={styles.pieceHead}>
        <div>
          <h3>{piece.name}</h3>
          <p>{piece.cloth}</p>
        </div>
        <Price value={piece.price} />
      </div>
      <SizePicker
        name={`${piece.id}-size`}
        label={`مقاس ${piece.name}`}
        value={size}
        onPick={setPicked}
        soldOut={piece.soldOut}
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
function Weave() {
  return (
    <svg className={styles.weave} aria-hidden="true" width="100%" height="72">
      <defs>
        <pattern
          id="weave"
          width="96"
          height="72"
          patternUnits="userSpaceOnUse"
        >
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
      <rect width="100%" height="72" fill="url(#weave)" />
    </svg>
  );
}
