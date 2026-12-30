import type { Metadata } from "next";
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
  title: "HK 嬰兒用品格價雷達 | 奶粉・尿片・濕紙巾 5 大網店格價",
  description:
    "專攻香港嬰兒及幼兒產品（奶粉、紙尿片、濕紙巾、嬰兒食品及洗護），比較惠康、百佳 PNS、萬寧、屈臣氏及 CU eShop 價錢與單位價錢。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-HK"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
