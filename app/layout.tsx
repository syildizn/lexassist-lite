import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LexAssist Lite",
  description: "Yerel RAG tabanlı hafif hukuk doküman asistanı"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
