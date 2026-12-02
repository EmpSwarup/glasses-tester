import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Glasses Tester — 3D AR Eyewear Virtual Try-On",
  description:
    "Try on customizable 3D eyewear in real time using local browser face tracking. Switch styles, frame finishes, and lens tints with zero backend data storage.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-dvh w-screen overflow-hidden bg-[#0b0d12] text-[#f4f6fb]">
        {children}
      </body>
    </html>
  );
}
