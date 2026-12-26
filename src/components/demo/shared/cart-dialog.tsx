"use client";

import Image from "next/image";
import {
  useState,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  cartTotal,
  deliveryFee,
  governorates,
  validateCheckout,
  type CartLine,
  type CheckoutErrors,
  type CheckoutValues,
} from "./commerce";
import { Price } from "./price";
import styles from "./cart-dialog.module.css";

type Step = "cart" | "details" | "done";

const emptyValues: CheckoutValues = {
  name: "",
  phone: "",
  governorate: "",
  address: "",
};
const sampleValues: CheckoutValues = {
  name: "زبون تجريبي",
  phone: "07700000000",
  governorate: "بغداد",
  address: "الكرادة، قرب الساحة",
};

export function CartDialog({
  ref,
  lines,
  setLines,
  storeName,
  chooseHref,
  itemsLabel,
  emptyText,
  backLabel,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  lines: CartLine[];
  setLines: Dispatch<SetStateAction<CartLine[]>>;
  storeName: string;
  chooseHref: string;
  itemsLabel: string;
  emptyText: string;
  backLabel: string;
}) {
  const [step, setStep] = useState<Step>("cart");
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState<CheckoutErrors>({});

  const subtotal = cartTotal(lines);
  const fee = values.governorate ? deliveryFee(values.governorate) : null;
  const close = () => ref.current?.close();

  function onClosed() {
    if (step === "done") setLines([]);
    setStep("cart");
  }

  function changeQuantity(key: string, by: number) {
    setLines((current) =>
      current
        .map((line) =>
          line.key === key
            ? { ...line, quantity: Math.min(line.quantity + by, 9) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function update(field: keyof CheckoutValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateCheckout(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      event.currentTarget
        .querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus();
      return;
    }
    // Demo only: the order stays in this tab and is never sent anywhere.
    setStep("done");
  }

  const fieldProps = (field: keyof CheckoutValues) => ({
    name: field,
    value: values[field],
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });
  const errorText = (field: keyof CheckoutValues) =>
    errors[field] ? (
      <span id={`${field}-error`} className={styles.error}>
        {errors[field]}
      </span>
    ) : null;

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="cart-title"
      onClose={onClosed}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2 id="cart-title">
            {step === "cart"
              ? "سلتك"
              : step === "details"
                ? "وين نوصّل الطلب؟"
                : "وصل الطلب"}
          </h2>
          <button type="button" onClick={close}>
            إغلاق
          </button>
        </div>

        {step === "cart" && lines.length === 0 ? (
          <div className={styles.empty}>
            <p>{emptyText}</p>
            <button type="button" className={styles.primary} onClick={close}>
              {backLabel}
            </button>
          </div>
        ) : null}

        {step === "cart" && lines.length > 0 ? (
          <>
            <ul className={styles.lines}>
              {lines.map((line) => (
                <li key={line.key}>
                  <span
                    className={
                      line.fit === "contain" ? styles.thumbFit : styles.thumb
                    }
                    style={{ background: line.field }}
                  >
                    <Image src={line.image} alt="" width={80} height={100} />
                  </span>
                  <div className={styles.lineText}>
                    <strong>{line.title}</strong>
                    <span>{line.detail}</span>
                    <Price value={line.price * line.quantity} />
                  </div>
                  <div className={styles.quantity}>
                    <button
                      type="button"
                      onClick={() => changeQuantity(line.key, 1)}
                      disabled={line.quantity >= 9}
                      aria-label={`زِد ${line.title}`}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M8 3v10M3 8h10" />
                      </svg>
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(line.key, -1)}
                      aria-label={
                        line.quantity === 1
                          ? `احذف ${line.title}`
                          : `قلّل ${line.title}`
                      }
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 8h10" />
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className={styles.foot}>
              <p className={styles.sum}>
                <span>المجموع قبل التوصيل</span>
                <Price value={subtotal} />
              </p>
              <button
                type="button"
                className={styles.primary}
                onClick={() => setStep("details")}
              >
                أكمل الطلب
              </button>
            </div>
          </>
        ) : null}

        {step === "details" ? (
          <form className={styles.form} onSubmit={submit} noValidate>
            <p className={styles.notice}>
              هذا متجر تجريبي، فلا تكتب بياناتك الحقيقية.{" "}
              <button
                type="button"
                onClick={() => {
                  setValues(sampleValues);
                  setErrors({});
                }}
              >
                املأها ببيانات تجريبية
              </button>
            </p>
            <label>
              الاسم
              <input
                {...fieldProps("name")}
                onChange={(event) => update("name", event.target.value)}
                autoComplete="off"
              />
              {errorText("name")}
            </label>
            <label>
              رقم الهاتف
              <input
                {...fieldProps("phone")}
                onChange={(event) => update("phone", event.target.value)}
                type="tel"
                inputMode="tel"
                dir="ltr"
                placeholder="07XX XXX XXXX"
                autoComplete="off"
              />
              {errorText("phone")}
            </label>
            <label>
              المحافظة
              <select
                {...fieldProps("governorate")}
                onChange={(event) => update("governorate", event.target.value)}
              >
                <option value="">اختر المحافظة</option>
                {governorates.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              {errorText("governorate")}
            </label>
            <label>
              العنوان وأقرب نقطة دالّة
              <input
                {...fieldProps("address")}
                onChange={(event) => update("address", event.target.value)}
                autoComplete="off"
              />
              {errorText("address")}
            </label>
            <div className={styles.foot}>
              <p className={styles.row}>
                <span>{itemsLabel}</span>
                <Price value={subtotal} />
              </p>
              <p className={styles.row}>
                <span>التوصيل</span>
                {fee === null ? (
                  <span>حسب المحافظة</span>
                ) : (
                  <Price value={fee} />
                )}
              </p>
              <p className={styles.sum}>
                <span>تدفع عند الاستلام</span>
                <Price value={subtotal + (fee ?? 0)} />
              </p>
              <button type="submit" className={styles.primary}>
                أكّد الطلب
              </button>
              <button
                type="button"
                className={styles.back}
                onClick={() => setStep("cart")}
              >
                ارجع للسلة
              </button>
            </div>
          </form>
        ) : null}

        {step === "done" ? (
          <div className={styles.done}>
            <p>
              هنا ينتهي دور الزبون. وبالمتجر الحقيقي، توصلك هذه الرسالة على
              واتساب:
            </p>
            <div className={styles.message}>
              <strong>طلب جديد من {storeName}</strong>
              <ul>
                {lines.map((line) => (
                  <li key={line.key}>
                    <bdi dir="ltr">{line.quantity}×</bdi> {line.title} (
                    {line.detail})
                  </li>
                ))}
              </ul>
              <span>{values.name}</span>
              <bdi dir="ltr">{values.phone}</bdi>
              <span>
                {values.governorate}، {values.address}
              </span>
              <span>
                يدفع عند الاستلام: <Price value={subtotal + (fee ?? 0)} />
              </span>
            </div>
            <p className={styles.quiet}>
              لم يُرسل شيء. الطلب تجريبي ويختفي عند إغلاق النافذة.
            </p>
            <a
              className={styles.primary}
              href={chooseHref}
              target="_blank"
              rel="noreferrer"
            >
              أريد متجرًا مثل هذا
            </a>
            <button type="button" className={styles.back} onClick={close}>
              كمّل التصفّح
            </button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
