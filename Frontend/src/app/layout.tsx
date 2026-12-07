import type { Metadata } from "next";
import "@fontsource-variable/cinzel";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Endless War Battlefield | Strategic Card Game",
  description: "Step into Endless War Battlefield, a world of cards and strategy where every choice shapes the battle. Your next adventure awaits.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
