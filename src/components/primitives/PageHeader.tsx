import { Eyebrow } from "./Eyebrow";

type PageHeaderProps = {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
};

/**
 * The standard index-page header: eyebrow + <h1> + intro. Locks the h1 type
 * scale and intro width to one definition so the index pages can't drift.
 * Server-component-safe.
 *
 * Distinct from <Section>, which emits an <h2> landmark with the index
 * watermark. Index pages need the page <h1>, so this is its own primitive.
 */
export function PageHeader({
  eyebrow,
  title,
  intro,
  className,
}: PageHeaderProps) {
  return (
    <header className={className}>
      <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
      <h1 className="t-h1 max-w-3xl text-text">{title}</h1>
      {intro && (
        <div className="mt-3 max-w-2xl text-base leading-[1.55] text-text/90">
          {intro}
        </div>
      )}
    </header>
  );
}
