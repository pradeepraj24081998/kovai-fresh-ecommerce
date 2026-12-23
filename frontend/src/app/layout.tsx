import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Kovai Fresh Supermarket | Farm Fresh Groceries Delivered in 30 Mins",
  description: "Order fresh vegetables, fruits, rice, atta, oil, dairy, snacks and household essentials online. Express 30-minute delivery in Coimbatore and Tamil Nadu.",
  keywords: ["supermarket", "online grocery", "kovai fresh", "tamil nadu grocery", "express delivery", "fresh vegetables", "ponni rice", "aashirvaad atta"],
  openGraph: {
    title: "Kovai Fresh Supermarket | Daily Groceries Delivered in 30 Mins",
    description: "Farm-fresh produce and daily staples delivered straight to your doorstep.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full ${inter.variable}`} suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-full flex flex-col bg-[#F6F8FA] text-[#0F172A]`}
        suppressHydrationWarning
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
