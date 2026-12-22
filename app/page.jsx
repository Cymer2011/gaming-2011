import Contact from "@/components/contact/page";
import Footer from "@/components/footer/page";
import GameImg from "@/components/game-pic/page";
import GameDev from "@/components/gameDev/page";
import Games from "@/components/games/page";
import Main from "@/components/main-page/page";
import Services from "@/components/Services/page";
import ScrollReveal from "@/components/ScrollReveal";

export default function Home() {
  return (
  <div>
    <div className="container mx-auto px-4 sm:px-8 lg:px-16">
      <ScrollReveal><GameDev /></ScrollReveal>
      <ScrollReveal><Games /></ScrollReveal>
      <ScrollReveal><Main /></ScrollReveal>
    </div>
    <ScrollReveal><Services /></ScrollReveal>
    <div className="container mx-auto mb-20 px-4 sm:px-8 lg:px-16">
      <ScrollReveal><GameImg /></ScrollReveal>
      <ScrollReveal><Contact /></ScrollReveal>
    </div>
    <ScrollReveal><Footer /></ScrollReveal>
  </div>
  );
}
