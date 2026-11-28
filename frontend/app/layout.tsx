import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./tailwind.css";
import "./globals.css";
import AuthProvider from "./components/AuthProvider";
import CardTilt from "./components/CardTilt";
import ScrollRail from "./components/ScrollRail";
import SiteNav from "./components/SiteNav";
import SiteFooter from "./components/SiteFooter";
import { themeInitScript } from "./components/ThemeToggle";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "AIML Batchfolio · Class of 2024–2028",
    template: "%s · AIML Batchfolio",
  },
  description:
    "The people, projects, skills and resumes of the AI & Machine Learning department at MITE, Class of 2024–2028.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a1a27" },
    { media: "(prefers-color-scheme: light)", color: "#e6eef0" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <AuthProvider>
          <SiteNav />
          <main id="main" className="page">
            {children}
          </main>
          <SiteFooter />
          <CardTilt />
          <ScrollRail />
        </AuthProvider>
      </body>
    </html>
  );
}
