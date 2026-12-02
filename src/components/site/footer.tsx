import { MSG, SITE, mailUrl } from "@/lib/site";
import { Mark } from "@/components/ui/mark";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

export function Footer() {
  return (
    <footer className="foot wrap" id="contact">
      <div className="foot-grid">
        <div>
          <Mark />
          <p className="lead" style={{ marginTop: "var(--s-4)" }}>
            Tell me what is costing you time or money. If a system can fix it, I will build it.
          </p>
          <p style={{ marginTop: "var(--s-5)" }}>
            <WaLink className="btn btn-go" text={MSG.footer}>
              <WaIcon />
              Message me on WhatsApp
            </WaLink>
          </p>
        </div>
        <nav className="foot-links" aria-label="Contact and profiles">
          <a className="link" href={`tel:${SITE.phone.replace(/\s/g, "")}`}>
            {SITE.phone}
          </a>
          <a className="link" href={mailUrl("A project for Alqode")}>
            Email
          </a>
          <a className="link" href={SITE.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a className="link" href={SITE.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </nav>
      </div>
      <div className="foot-end">
        <span>Cape Town, South Africa</span>
        <span>© 2026 Alqode</span>
      </div>
    </footer>
  );
}
