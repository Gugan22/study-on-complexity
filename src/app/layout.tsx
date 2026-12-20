import type { Metadata } from "next";
import "./globals.css";
import { LightspeedProvider } from "../render/LightspeedProvider";

export const metadata: Metadata = {
  title: "Complexities — Terminal Learning & Arcade",
  description: "Interactive terminal presentation, quiz, and arcade on performance, Big O, memory, I/O, and concurrency.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="obsidian">
      <body>
        <LightspeedProvider>{children}</LightspeedProvider>
      </body>
    </html>
  );
}
