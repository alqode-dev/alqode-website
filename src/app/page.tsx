import dynamic from "next/dynamic";
import { Hero } from "@/components/hero/hero";
import { Footer } from "@/components/site/footer";

// In the server HTML like everything else, but woken up in their own time, so the
// opening is not held up by what is below it.
const Spiral = dynamic(() => import("@/components/sections/spiral").then((m) => m.Spiral));
const Talk = dynamic(() => import("@/components/sections/talk").then((m) => m.Talk));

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
