import type { Metadata, Viewport } from "next";
import { ClientSetup } from "@/components/Common";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/noto-sans-thai";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import "./lab.css";

export const metadata: Metadata = {
  title: { default: "NowIDK — Interactive experiments", template: "%s · NowIDK" },
  description:
    "An interactive playground for generative art, simulations and mathematics by NowhereDEV.",
};
export const viewport: Viewport = { themeColor: "#090a0c", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ClientSetup />
        {children}
      </body>
    </html>
  );
}
