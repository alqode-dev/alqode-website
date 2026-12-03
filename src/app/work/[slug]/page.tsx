import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mark } from "@/components/ui/mark";
import { Plate } from "@/components/ui/plate";
import { Shot } from "@/components/ui/shot";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import { Footer } from "@/components/site/footer";
import { ViewLink } from "@/components/site/view-nav";
import { PROJECTS, bySlug } from "@/lib/work";

type Props = { params: { slug: string } };

export const dynamicParams = false;
export const generateStaticParams = () => PROJECTS.map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: Props): Metadata {
  const p = bySlug(params.slug);
  if (!p) return {};
  const url = `/work/${p.slug}`;
  const image = { url: `/share/${p.slug}-card.jpg`, width: 1200, height: 630, alt: `${p.name}. ${p.line}` };
  return {
    title: p.title,
    description: `${p.line} ${p.today}`,
    alternates: { canonical: url },
    openGraph: { title: `${p.name}. ${p.line}`, description: p.today, url, siteName: "Alqode", locale: "en_ZA", type: "article", images: [image] },
    twitter: { card: "summary_large_image", title: `${p.name}. ${p.line}`, description: p.today, images: [image] },
  };
}

export default function Case({ params }: Props) {
  const p = bySlug(params.slug);
  if (!p) notFound();
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];

  return (
    <>
      <main id="main">
        <article>
          <div className="wrap case-top">
            <ViewLink className="link" href="/#work" back>
              Back to the work
            </ViewLink>
            <Mark />
          </div>
          <Plate project={p} sizes="(min-width: 768px) 70vw, 60vw" eager className="case-plate" />
          <header className="wrap case-head">
            <div>
              <h1>{p.name}</h1>
              <p className="case-rel">{p.relation}</p>
            </div>
            <p>{p.line}</p>
          </header>
          <div className="wrap case-body">
            <section>
              <h2>The problem</h2>
              <p>{p.problem}</p>
            </section>
            <section>
              <h2>What I built</h2>
              <ul>
                {p.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
            <section>
              <h2>What it does now</h2>
              <p>{p.today}</p>
            </section>
          </div>
          {p.shots.length > 0 && (
            <div className="case-band" style={{ background: p.ground, color: p.groundInk }}>
              <div className="rail case-rail" tabIndex={0} role="region" aria-label={`Screens from ${p.name}`}>
                {p.shots.map((s) => (
                  <figure key={s.name} className={s.w > s.h ? "is-desk" : undefined}>
                    <Shot shot={s} sizes={s.w > s.h ? "(min-width: 768px) 60vw, 86vw" : "(min-width: 768px) 20rem, 62vw"} />
                    {s.caption && <figcaption>{s.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </div>
          )}
          <section className="wrap case-ask" aria-labelledby="check-h">
            <h2 id="check-h">{p.url ? "Check it yourself." : "Why you cannot open this one."}</h2>
            <p className="lead">{p.check}</p>
            <div className="nf-links">
              {p.url && (
                <a className="btn btn-quiet" href={p.url} target="_blank" rel="noopener noreferrer">
                  {p.urlLabel}
                </a>
              )}
              <WaLink className="btn btn-go" text={p.ask}>
                <WaIcon />
                Ask me for something like this
              </WaLink>
            </div>
          </section>
        </article>
        <nav className="wrap" aria-label="Next project">
          <ViewLink className="case-next" href={`/work/${next.slug}`}>
            <span>Next project</span>
            <strong>{next.name}</strong>
          </ViewLink>
        </nav>
      </main>
      <Footer />
    </>
  );
}
