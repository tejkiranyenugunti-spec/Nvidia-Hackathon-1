import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Accessibility Navigator | SJSU",
  description: "Personalized accessible navigation routes for campus",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-[var(--bg)] text-[var(--fg)]">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
