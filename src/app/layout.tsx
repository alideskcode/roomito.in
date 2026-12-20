import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Footer } from "@/components/site";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: {
    default: "Roomito | Find or list a room",
    template: "%s | Roomito",
  },
  description: "A thoughtful way to find a room or share your property with Roomito.",
  keywords: ["Roomito", "find a room", "list a room"],
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "256x256" },
    ],
  },
  openGraph: {
    title: "Roomito | Find or list a room",
    description: "A thoughtful way to find a room or share your property with Roomito.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Header />
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
