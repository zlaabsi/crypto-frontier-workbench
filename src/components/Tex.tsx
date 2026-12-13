import katex from "katex";

/** Renders $…$ and $$…$$ spans with KaTeX; everything else stays plain text. */
export function Tex({ text }: { text: string }) {
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
  return (
    <>
      {parts.map((p, i) => {
        const display = p.startsWith("$$") && p.endsWith("$$") && p.length > 4;
        const inline = !display && p.startsWith("$") && p.endsWith("$") && p.length > 2;
        if (!display && !inline) return <span key={i}>{p}</span>;
        const src = display ? p.slice(2, -2) : p.slice(1, -1);
        const html = katex.renderToString(src, { throwOnError: false, displayMode: false, output: "html" });
        return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}
