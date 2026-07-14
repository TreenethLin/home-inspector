import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { ReportProvider } from "@/store/report-store";
import { NavProvider } from "@/store/nav-store";
import { SettingsProvider } from "@/store/settings-store";
import { Toaster } from "sonner";

const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "รายงานการตรวจสอบบ้าน",
  description: "Home Inspection Report",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${sarabun.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SettingsProvider><NavProvider><ReportProvider>{children}</ReportProvider></NavProvider></SettingsProvider>
        <Toaster richColors position="bottom-right" toastOptions={{ style: { fontFamily: "var(--font-sarabun), sans-serif" } }} />
      </body>
    </html>
  );
}
