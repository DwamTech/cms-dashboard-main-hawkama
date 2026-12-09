import { displayDigits } from "@/shared/lib/arabic-format";
import styles from "./support-workspace.module.css";

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === "";

/**
 * One section of a request: compact values sit three per row with separators;
 * long or multi-line values take the full row. Every field is kept, empty ones
 * read «غير متوفر» in a muted tone.
 */
export function SupportDetailsCard({
  id,
  title,
  items,
}: {
  id?: string;
  title: string;
  items: Array<(string | number | null)[]>;
}) {
  const filled = items.filter(([, value]) => !isEmpty(value)).length;
  return (
    <section className={styles.panel} id={id} tabIndex={id ? -1 : undefined}>
      <h2>
        {title}
        <small>{displayDigits(`${filled} من ${items.length}`)} معبأ</small>
      </h2>
      <dl className={styles.fields}>
        {items.map(([label, value]) => (
          <div
            key={String(label)}
            className={
              typeof value === "string" &&
              (value.length > 80 || value.includes("\n"))
                ? styles.fieldWide
                : isEmpty(value)
                  ? styles.fieldEmpty
                  : undefined
            }
          >
            <dt>{label}</dt>
            <dd dir="auto">
              {isEmpty(value) ? "غير متوفر" : displayDigits(String(value))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
