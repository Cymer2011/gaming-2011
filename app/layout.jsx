
import { Poppins } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar/page";
import CustomScrollbar from "@/components/CustomScrollbar";
import SmoothScroll from "@/components/SmoothScroll";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { SavedGamesProvider } from "@/components/account/SavedGamesProvider";
import { ToastProvider } from "@/components/ui/Toast";
import dynamic from "next/dynamic";
const SearchModal = dynamic(() => import("@/components/ui/SearchModal"), { ssr: false });

const poppins = Poppins({ subsets: ["latin"], weight: "500" });

export const metadata = {
  title: "Gaming Studio | Game Development & Production",
  description: "Game design, engineering, 3D art and production support for playable ideas.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body id="site-scroll-region" className={poppins.className}>
        <LanguageProvider>
          <SavedGamesProvider>
            <ToastProvider>
              <Navbar />
              <SmoothScroll />
              {children}
              <CustomScrollbar />
              <SearchModal />
            </ToastProvider>
          </SavedGamesProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
