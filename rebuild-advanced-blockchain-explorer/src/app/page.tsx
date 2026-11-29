import { Hero } from "@/components/surface";
import { Workspace } from "@/components/workspace";

export default function HomePage() {
  return (
    <main id="main-content" className="page-shell">
      <Hero />
      <Workspace />
    </main>
  );
}
