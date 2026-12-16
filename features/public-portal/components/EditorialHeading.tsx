interface EditorialHeadingProps {
  lead: string;
  accent?: string;
  subtitle?: string;
  align?: "center" | "left";
  as?: "h1" | "h2";
}

export function EditorialHeading({
  lead,
  accent,
  subtitle,
  align = "center",
  as = "h2",
}: EditorialHeadingProps) {
  const isCentered = align === "center";
  const Tag = as;
  const headingClasses =
    as === "h1"
      ? "font-display text-3xl font-bold uppercase tracking-[0.06em] text-[#F7F3EC] sm:text-4xl lg:text-5xl"
      : "font-display text-2xl font-bold uppercase tracking-[0.06em] text-[#F7F3EC] sm:text-3xl lg:text-4xl";

  return (
    <div
      className={
        isCentered ? "mx-auto max-w-3xl text-center" : "max-w-2xl text-left"
      }
    >
      <Tag className={headingClasses}>
        <span>{lead}</span>
        {accent ? (
          <>
            {" "}
            <span className="text-primary">{accent}</span>
          </>
        ) : null}
      </Tag>

      <div
        aria-hidden="true"
        className={`mt-4 h-px w-14 bg-primary/70 ${isCentered ? "mx-auto" : ""}`}
      />

      {subtitle && (
        <p
          className={`mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base ${
            isCentered ? "mx-auto max-w-2xl" : "max-w-prose"
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
