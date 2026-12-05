import type { Metadata } from "next";
import { Doors } from "@/components/work/doors";

export const metadata: Metadata = {
  title: "Work: websites, stores and automations I built",
  description: "Bochi Croffle, Trophy SA, Masjid Notify, Tiffany's Jewellers and FAIDA: what I designed and built, and how.",
  alternates: { canonical: "/work" },
};

export default function Work() {
  return (
    <main id="main">
      <Doors />
    </main>
  );
}
