
import { Poppins } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import Navbar from "@/components/Navbar/page";
import PageScrollbar from "@/components/ui/PageScrollbar";
import SmoothScroll from "@/components/SmoothScroll";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { SavedGamesProvider } from "@/components/account/SavedGamesProvider";
import { ToastProvider } from "@/components/ui/Toast";
import dynamic from "next/dynamic";
const SearchModal = dynamic(() => import("@/components/ui/SearchModal"), { ssr: false });
const GuideWidget = dynamic(() => import("@/components/ui/GuideWidget"), { ssr: false });

const poppins = Poppins({ subsets: ["latin"], weight: "500" });

export const metadata = {
  title: "Gaming Studio | Game Development & Production",
  description: "Game design, engineering, 3D art and production support for playable ideas.",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport = {
  themeColor: "#f97316",
};

export default function RootLayout({ children }) {
  const localeCookie = cookies().get("NEXT_LOCALE")?.value;
  const initialLocale = ["en", "az", "ru"].includes(localeCookie) ? localeCookie : "en";
  const hasLocaleCookie = initialLocale === localeCookie;

  return (
    <html lang={initialLocale}>
      <body id="site-scroll-region" className={poppins.className}>
        <LanguageProvider initialLocale={initialLocale} hasLocaleCookie={hasLocaleCookie}>
          <SavedGamesProvider>
            <ToastProvider>
              <Navbar />
              <SmoothScroll />
              <PageScrollbar />
              {children}
               <SearchModal />
               <GuideWidget />
            </ToastProvider>
          </SavedGamesProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
