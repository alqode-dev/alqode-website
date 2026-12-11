import { Hero } from "@/components/hero/hero";
import { Configurator } from "@/components/sections/configurator";
import { Spiral } from "@/components/sections/spiral";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <Spiral />
        <Configurator />
      </main>
      <Footer />
      {/* where the end turns back into the beginning: see turn() in hero.tsx */}
      <div className="loop" id="loop" aria-hidden="true" />
    </>
  );
}
