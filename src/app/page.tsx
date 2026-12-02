import { Hero } from "@/components/hero/hero";
import { Builds } from "@/components/sections/builds";
import { Configurator } from "@/components/sections/configurator";
import { Core } from "@/components/sections/core";
import { WorkRail } from "@/components/sections/work-rail";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <WorkRail />
        <Builds />
        <Core />
        <Configurator />
      </main>
      <Footer />
    </>
  );
}
