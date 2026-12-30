import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";
import "./welcome.css";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "Kinetopik · Học tiếng Hàn vững từ gốc",
    template: "%s · Kinetopik",
  },
  description:
    "Ứng dụng học tiếng Hàn chuyên nghiệp cho người Việt: Hangul 40 ký tự, máy phân tích biến âm tự động, chia đuôi kính ngữ, gốc Hán–Hàn, từ điển 54.000 mục NIKL KRDICT và lộ trình TOPIK I–II, văn phòng, nhà máy EPS.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1621" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
