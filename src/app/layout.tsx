import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cutting Bay — video trimmer & sequencer",
  description: "Trim, sequence, and export video clips right in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
