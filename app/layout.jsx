
import { Poppins } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar/page";
import CustomScrollbar from "@/components/CustomScrollbar";
import SmoothScroll from "@/components/SmoothScroll";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { SavedGamesProvider } from "@/components/account/SavedGamesProvider";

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
            <Navbar />
            <SmoothScroll />
            {children}
            <CustomScrollbar />
          </SavedGamesProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
