import type { Metadata, Viewport } from "next";
import { GlassPriceDraftProvider } from "./glass-price-drafts";
import { ServiceRuntime } from "./runtime";
import { serviceVersion } from "./version";

export const metadata: Metadata = {
  title: "SuPeR Smart Service",
  manifest: "/servizio/manifest.webmanifest",
  icons: { apple: [{ url: "/servizio/icons/apple-touch-icon.png", sizes: "180x180" }] },
};

export const viewport: Viewport = { themeColor: "#801D3B" };

export default function ServiceLayout({ children }: { children: React.ReactNode }) {
  return <GlassPriceDraftProvider><ServiceRuntime version={serviceVersion()}>{children}</ServiceRuntime></GlassPriceDraftProvider>;
}
