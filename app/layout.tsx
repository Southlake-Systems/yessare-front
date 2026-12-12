import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { CartProvider } from "./components/cart/CartProvider";

const barlow = Barlow({ 
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  variable: '--font-barlow',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-barlow-condensed',
});



const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Yessare - Your Ultimate Tool Shop",
  description: "Discover a wide range of high-quality tools at Yessare. From power tools to hand tools, we have everything you need for your projects. Shop now and get the best deals on top brands!",
  icons: {
    icon: "/logo.jpeg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${barlowCondensed.variable} bg-background text-textPrimary scrollbar-hide overflow-y-scroll`}
      >
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}