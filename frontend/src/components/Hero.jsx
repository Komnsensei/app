import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Terminal, ArrowDown, Github } from "lucide-react";
import { GITHUB_URL } from "@/lib/broData";
import { scrollToId } from "@/lib/scroll";

const BRO_HERO = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/56dbf38a0051560657c80b20ca1652260a765ff48402676d7363112c4d201540.png";

export default function Hero() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 60);
    return () => clearTimeout(t);
  }, []);

  const Line = ({ children, i, className = "" }) => (
    <span className="block overflow-hidden">
      <span
        className={`block transition-transform duration-700 ease-out ${loaded ? "translate-y-0" : "translate-y-[110%]"} ${className}`}
        style={{ transitionDelay: `${0.1 * i}s` }}
      >
        {children}
      </span>
    </span>
  );

  const up = (delay) =>
    `transition duration-700 ease-out ${loaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`;

  return (
    <section id="top" className="relative pt-28 sm:pt-32 pb-10 overflow-hidden">
      <div className="hazard absolute top-16 left-0 right-0 h-3 opacity-90" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
        {/* LEFT */}
        <div>
          <span className={`inline-flex items-center gap-2 bg-black text-[#FFD200] font-mono2 font-bold text-xs uppercase px-3 py-1.5 border-3 border-black mb-5 ${up(0)}`} style={{ transitionDelay: "0.05s" }}>
            <Terminal className="w-3.5 h-3.5" strokeWidth={3} /> builderBRO v3.1 · by PassionCraft
          </span>

          <h1 className="font-display uppercase leading-[0.85] text-5xl sm:text-7xl lg:text-8xl">
            <Line i={0}>The AI agent</Line>
            <Line i={1}>for <span className="bg-[#FFD200] px-2 border-b-4 border-black">BROs</span> who</Line>
            <Line i={2} className="text-stroke">build.</Line>
          </h1>

          <p className={`mt-6 font-mono2 text-base sm:text-lg max-w-xl border-l-4 border-black pl-4 ${up()}`} style={{ transitionDelay: "0.15s" }}>
            A terminal-first local AI agent CLI <span className="bg-[#FFD200]">+ optional web UI</span>. Review projects, scaffold builds, wire up connectors — and never, ever skip launch day.
          </p>

          <div className={`mt-8 flex flex-wrap gap-4 ${up()}`} style={{ transitionDelay: "0.2s" }}>
            <button
              data-testid="hero-try-chat"
              onClick={() => scrollToId("chat")}
              className="bg-[#FFD200] font-display text-xl uppercase px-7 py-3 border-4 border-black shadow-[8px_8px_0_0_#000] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[4px_4px_0_0_#000] transition-transform"
            >
              Talk to the BRO →
            </button>
            <a
              data-testid="hero-github"
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="bg-white font-display text-xl uppercase px-7 py-3 border-4 border-black shadow-[8px_8px_0_0_#000] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[4px_4px_0_0_#000] transition-transform flex items-center gap-2"
            >
              <Github className="w-5 h-5" strokeWidth={2.5} /> Clone it
            </a>
          </div>
        </div>

        {/* RIGHT — mascot */}
        <div className="relative flex justify-center lg:justify-end">
          <div className={`relative ${up()}`} style={{ transitionDelay: "0.1s" }}>
            <div className="absolute -inset-3 bg-[#FFD200] border-4 border-black -rotate-2" />
            <motion.img
              src={BRO_HERO}
              alt="builderBRO mascot pointing at you"
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-[280px] sm:w-[340px] drop-shadow-[8px_8px_0_rgba(0,0,0,1)]"
            />
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-black text-white font-mono2 font-bold text-xs uppercase px-3 py-1.5 border-3 border-black whitespace-nowrap">
              👉 yeah, you.
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={() => scrollToId("features")}
        className={`mx-auto mt-10 flex items-center gap-2 font-mono2 text-xs uppercase font-bold ${up()}`}
        style={{ transitionDelay: "0.25s" }}
        data-testid="hero-scroll-cue"
      >
        <ArrowDown className="w-4 h-4 animate-bounce" strokeWidth={3} /> scroll, bro
      </button>
    </section>
  );
}
