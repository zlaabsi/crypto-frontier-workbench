export function Seg<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ModelColumn({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="col-rule" style={{ ["--series" as string]: `var(--c-${id}, var(--c-base))` }}>
      <h3 className="m-0 mb-2 text-[15px] font-semibold">{title}</h3>
      {children}
    </div>
  );
}

/** Columns that stack on narrow screens. */
export function Columns({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 md:auto-cols-fr md:grid-flow-col">{children}</div>;
}
