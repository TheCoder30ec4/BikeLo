import type { ReactNode } from "react";

export type Block =
  | { p: string }
  | { h: string }
  | { ul: string[] }
  | { lines: string[] }
  | { node: ReactNode };

export type Section = { n?: number; title: string; blocks: Block[] };

const EMAIL = "sales@2rueprice.com";
const linkCls =
  "rounded-sm font-medium text-brand-red underline underline-offset-4 hover:text-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

function withEmail(text: string): ReactNode {
  const i = text.indexOf(EMAIL);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <a href={`mailto:${EMAIL}`} className={linkCls}>
        {EMAIL}
      </a>
      {text.slice(i + EMAIL.length)}
    </>
  );
}

function BlockView({ b }: { b: Block }) {
  if ("node" in b) return <div>{b.node}</div>;
  if ("p" in b) return <p>{withEmail(b.p)}</p>;
  if ("h" in b) return <h3 className="pt-2 text-lg font-bold text-brand-ink">{b.h}</h3>;
  if ("ul" in b)
    return (
      <ul className="list-disc space-y-1.5 pl-6 marker:text-brand-red">
        {b.ul.map((li) => (
          <li key={li}>{li}</li>
        ))}
      </ul>
    );
  return (
    <p>
      {b.lines.map((l) => (
        <span key={l} className="block">
          {withEmail(l)}
        </span>
      ))}
    </p>
  );
}

type Props = {
  title: string;
  brand: string;
  updated: string;
  intro?: string[];
  sections: Section[];
  outro?: string[];
};

export default function LegalPage({ title, brand, updated, intro = [], sections, outro = [] }: Props) {
  return (
    <article className="px-4 pb-20 pt-28 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="border-b-2 border-brand-red pb-6">
          <h1 className="text-4xl font-bold text-brand-ink sm:text-5xl">{title}</h1>
          <p className="mt-2 text-lg text-brand-charcoal">{brand}</p>
          <p className="mt-3 text-sm text-ink-muted">{updated}</p>
        </header>
        <div className="mt-8 space-y-4 text-base leading-relaxed text-brand-charcoal">
          {intro.map((t) => (
            <p key={t}>{withEmail(t)}</p>
          ))}
        </div>
        {sections.map((s) => (
          <section key={s.title} aria-labelledby={`sec-${s.title.replace(/\W+/g, "-")}`} className="mt-10">
            <h2
              id={`sec-${s.title.replace(/\W+/g, "-")}`}
              className="mb-4 flex items-baseline gap-3 text-2xl font-bold text-brand-ink"
            >
              {s.n !== undefined && (
                <span aria-hidden="true" className="min-w-8 text-brand-red">
                  {s.n}
                </span>
              )}
              <span>
                {s.n !== undefined && <span className="sr-only">{s.n} </span>}
                {s.title}
              </span>
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-brand-charcoal">
              {s.blocks.map((b, i) => (
                <BlockView key={i} b={b} />
              ))}
            </div>
          </section>
        ))}
        {outro.length > 0 && (
          <div className="mt-10 space-y-4 border-t border-line pt-6 text-base leading-relaxed text-brand-charcoal">
            {outro.map((t) => (
              <p key={t}>{withEmail(t)}</p>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
