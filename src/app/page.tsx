import dynamic from "next/dynamic";
import { Hero } from "@/components/hero/hero";

// In the server HTML like everything else, but woken up in their own time, so the
// opening is not held up by what is below it.
const Spiral = dynamic(() => import("@/components/sections/spiral").then((m) => m.Spiral));
const Yours = dynamic(() => import("@/components/sections/yours").then((m) => m.Yours));

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <Spiral />
      {/* the end: five things I made around the empty o, then through it to the start */}
      <Yours />
    </main>
  );
}
