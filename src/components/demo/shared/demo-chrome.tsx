import Link from "next/link";
import styles from "./chrome.module.css";

export function DemoBar({
  typedName,
  onName,
  chooseHref,
}: {
  typedName: string;
  onName: (name: string) => void;
  chooseHref: string;
}) {
  return (
    <div className={styles.demoBar}>
      <Link href="/work" className={styles.demoBack}>
        <span>نموذج تجريبي</span>
        <span className={styles.wide}> من BYTEX</span>
      </Link>
      <label className={styles.nameField}>
        <span className={styles.wide}>شوف اسمك عليه</span>
        <input
          value={typedName}
          onChange={(event) => onName(event.target.value)}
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
  );
}

export function DemoOutro({
  typedName,
  chooseHref,
}: {
  typedName: string;
  chooseHref: string;
}) {
  return (
    <aside className={styles.bytex} aria-labelledby="bytex-t">
      <h2 id="bytex-t">
        {typedName.trim() ? (
          <>هذا {typedName.trim()}. ناقصه منتجاتك.</>
        ) : (
          <>هذا النموذج ممكن يكون متجرك.</>
        )}
      </h2>
      <p>
        نبدّل الاسم والألوان والخطوط والصور والمنتجات، وتبقى تجربة الشراء مثل ما
        جرّبتها.
      </p>
      <div>
        <a href={chooseHref} target="_blank" rel="noreferrer">
          اختر هذا النموذج عبر واتساب
        </a>
        <Link href="/#pricing">شوف الباقات</Link>
      </div>
      <small>
        المتجر والمنتجات والأسعار هنا للعرض فقط. لا يُرسل أي طلب ولا تُحفظ أي
        بيانات.
      </small>
    </aside>
  );
}
