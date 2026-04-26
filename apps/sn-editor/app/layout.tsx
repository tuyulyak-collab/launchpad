import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SN Video Editor",
  description: "Edit Remotion videos with live preview + sidebar controls",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
