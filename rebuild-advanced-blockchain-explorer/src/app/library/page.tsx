import type { Metadata } from "next";
import { ExperimentLibrary } from "@/components/library";
export const metadata: Metadata = { title: "Saved experiments" };
export default function LibraryPage() {
  return (
    <main id="main-content" className="page-shell subpage">
      <ExperimentLibrary />
    </main>
  );
}
