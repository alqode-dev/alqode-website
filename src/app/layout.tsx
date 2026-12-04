import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SITE } from "@/lib/site";
import { LenisProvider } from "@/components/lenis-provider";
import { AfterWa } from "@/components/site/after-wa";
import { Bar } from "@/components/site/bar";
import { Fps } from "@/components/site/fps";
import { ViewNavSettler } from "@/components/site/view-nav";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const share = {
  // a new file name every time the picture changes: WhatsApp never asks again for an old one
  url: "/share/alqode-through-the-o.jpg",
  width: 1200,
  height: 630,
  alt: "Hamdaan Dhaler looking out through the chrome letter o of alqode, on an orange wall.",
};

export const metadata: Metadata = {
  title: { default: SITE.title, template: "%s | Alqode" },
  description: SITE.description,
  metadataBase: new URL(SITE.url),
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE.shareTitle,
    description: SITE.shareDescription,
    url: "/",
    siteName: "Alqode",
    locale: "en_ZA",
    type: "website",
    images: [share],
  },
  twitter: { card: "summary_large_image", title: SITE.shareTitle, description: SITE.shareDescription, images: [share] },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#060708",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Only facts: who, where, how to reach him. No reviews, prices or promises.
const schema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE.url}/#business`,
  name: "Alqode",
  url: SITE.url,
  logo: `${SITE.url}/icon-512.png`,
  image: `${SITE.url}/share/alqode-through-the-o.jpg`,
  description: SITE.description,
  founder: { "@type": "Person", name: SITE.founder },
  address: { "@type": "PostalAddress", addressLocality: "Cape Town", addressCountry: "ZA" },
  areaServed: { "@type": "City", name: "Cape Town" },
  knowsAbout: ["Website design", "Online stores", "Business automation", "WhatsApp automation"],
  telephone: SITE.phone,
  email: SITE.email,
  sameAs: [SITE.github, SITE.instagram],
};

// Without JavaScript the hero must be the still version and the player buttons hide.
const noJs = `.hero{height:auto}.hero-stage{position:static;height:auto;overflow:visible}.loop{display:none}.yours-canvas{display:none}.hero-canvas,.hero-beat{display:none}.me{position:relative;inset:auto;transform:none;opacity:1;min-height:100svh}.flight{display:none}.spiral{height:auto}.sp-pin{position:static;height:auto}.sp-space{position:static;perspective:none;overflow-x:auto}.sp-ring{position:static;display:flex;gap:1rem;width:max-content;height:auto;padding:1.5rem}.sp-slot{position:relative;left:0;top:0;flex:none}.sp-extra{display:none}.sp-main .sp-pill{opacity:1;transform:translate(-50%,0)}.hero-anchor{top:calc(100% - 100svh)}.yours-pin{position:relative}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" className={spaceGrotesk.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.seen)d.classList.add('seen');sessionStorage.seen=1}catch(e){}" }} />
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: noJs }} />
        </noscript>
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <ViewNavSettler />
        <Bar />
        <LenisProvider>{children}</LenisProvider>
        <AfterWa />
        <Fps />
        <Analytics />
      </body>
    </html>
  );
}
