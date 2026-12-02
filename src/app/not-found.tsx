import type { Metadata } from "next";
import Link from "next/link";
import { MSG } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="nf" id="main">
      <b aria-hidden="true">
        <span>{"{"}</span>404<span>{"}"}</span>
      </b>
      <h1>There is nothing at this address.</h1>
      <p className="lead">The link may be old, or a letter is missing. The work is one tap away.</p>
      <div className="nf-links">
        <Link className="btn btn-light" href="/#work">
          See the work
        </Link>
        <WaLink className="btn btn-go" text={MSG.footer}>
          <WaIcon />
          Message me on WhatsApp
        </WaLink>
      </div>
    </main>
  );
}
