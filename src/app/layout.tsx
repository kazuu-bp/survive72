import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans_JP, Plus_Jakarta_Sans } from "next/font/google";
import { AuthModal } from "@/components/AuthModal";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Survive72Provider } from "@/components/Survive72Provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Survive72 — 72-Hour Family Disaster Survival Rehearsal",
  description:
    "Playable 72-hour winter earthquake survival rehearsal game built on AWS Amplify Gen 3 with Zero-PII local shelter lookup, RLS buddy sharing, and browser-only printable emergency cards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoSansJp.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <Survive72Provider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 sm:px-6 sm:py-7 print-only-root">
              {children}
            </main>
            <Footer />
          </div>
          <AuthModal />
        </Survive72Provider>
      </body>
    </html>
  );
}
