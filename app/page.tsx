import type { Metadata } from "next";
import { Hero } from "@/components/sections/hero";
import { Principle } from "@/components/sections/principle";
import { Work } from "@/components/sections/work";
import { About, Contact, Perspective } from "@/components/sections/studio";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <Perspective />
      <Principle />
      <Work />
      <About />
      <Contact />
    </main>
  );
}
