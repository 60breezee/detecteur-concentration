import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Détecteur de concentration",
  description:
    "Mesurez votre concentration en temps réel grâce à la webcam. L'analyse se fait entièrement sur votre appareil.",
};

export const viewport: Viewport = {
  themeColor: "#070a12",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body className="font-sans text-slate-100 antialiased">{children}</body>
    </html>
  );
}
