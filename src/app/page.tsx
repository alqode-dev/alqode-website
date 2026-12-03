import { Hero } from "@/components/hero/hero";
import { Spiral } from "@/components/sections/spiral";
import { Talk } from "@/components/sections/talk";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <Spiral />
        <Talk />
      </main>
      <Footer />
      {/* where the end turns back into the beginning: see turn() in hero.tsx */}
      <div className="loop" id="loop" aria-hidden="true" />
    </>
  );
}
