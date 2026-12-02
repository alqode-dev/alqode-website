import { Hero } from "@/components/hero/hero";
import { Configurator } from "@/components/sections/configurator";
import { Hand } from "@/components/sections/hand";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <Hand />
        <Configurator />
      </main>
      <Footer />
    </>
  );
}
