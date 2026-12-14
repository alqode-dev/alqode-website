import { Hero } from "@/components/hero/hero";
import { Configurator } from "@/components/sections/configurator";
import { Stack } from "@/components/sections/stack";
import { What } from "@/components/sections/what";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <What />
        <Stack />
        <Configurator />
      </main>
      <Footer />
      {/* where the end turns back into the beginning: see turn() in hero.tsx */}
      <div className="loop" id="loop" aria-hidden="true" />
    </>
  );
}
