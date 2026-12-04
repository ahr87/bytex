export function FieldHelp({
  ar,
  en,
}: {
  ar: string;
  en: string;
}) {
  return (
    <span className="admin-field-help">
      <span dir="rtl" lang="ar">
        {ar}
      </span>
      <span dir="ltr" lang="en">
        {en}
      </span>
    </span>
  );
}
