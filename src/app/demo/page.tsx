import type { Metadata } from "next";
import Demo from "./Demo";

export const metadata: Metadata = {
  title: "SuPeR InLocale | Osteria demo",
  description: "Esplora la versione dimostrativa in sola lettura dei moduli InLocale.",
  robots: { index: false, follow: true },
};
export default function DemoPage() { return <Demo />; }
