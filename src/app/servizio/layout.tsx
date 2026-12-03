import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "SuPeR Smart Service",
  manifest: "/servizio/manifest.webmanifest",
  icons: { apple: [{ url: "/servizio/icons/apple-touch-icon.png", sizes: "180x180" }] },
};

export const viewport: Viewport = { themeColor: "#801D3B" };

export default function ServiceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
