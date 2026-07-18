import { useEffect } from "react";
import Lenis from "lenis";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import BroMarquee from "@/components/BroMarquee";
import Features from "@/components/Features";
import ChatTeaser from "@/components/ChatTeaser";
import Bromance from "@/components/Bromance";
import Waitlist from "@/components/Waitlist";
import Footer from "@/components/Footer";

export default function Landing() {
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    window.__lenis = lenis;
    let raf;
    const loop = (time) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);

  return (
    <div className="bg-white text-black overflow-x-hidden">
      <Navbar />
      <main>
        <Hero />
        <BroMarquee />
        <Features />
        <ChatTeaser />
        <Bromance />
        <Waitlist />
      </main>
      <Footer />
    </div>
  );
}
