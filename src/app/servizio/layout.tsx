import { GlassPriceDraftProvider } from "./glass-price-drafts";

export default function ServiceLayout({ children }: { children: React.ReactNode }) {
  return <GlassPriceDraftProvider>{children}</GlassPriceDraftProvider>;
}
