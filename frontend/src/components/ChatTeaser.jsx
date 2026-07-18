import { Link } from "react-router-dom";
import { Terminal, ArrowRight } from "lucide-react";
import Reveal from "@/components/Reveal";

const BRO_PIXEL = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/878e008bd0f1deae6887e5f9c19b9b903ca14aa983ba778ca4213fc4538eba97.png";

export default function ChatTeaser() {
  return (
    <section id="chat" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
      <Reveal className="relative bg-black text-white border-4 border-black shadow-[12px_12px_0_0_#FFD200] overflow-hidden scanlines">
        <div className="pixel-grid absolute inset-0 opacity-60" />
        <div className="relative grid md:grid-cols-[1fr_auto] gap-8 items-center p-8 sm:p-12">
          <div>
            <span className="font-pixel text-[10px] text-[#FFD200] uppercase inline-flex items-center gap-2">
              <Terminal className="w-4 h-4" strokeWidth={2.5} /> builderBRO console
            </span>
            <h2 className="font-display uppercase text-4xl sm:text-6xl mt-5 leading-[0.9]">
              A full chat console.<br />
              <span className="text-[#FFD200]">Grok energy,</span> bro attitude.
            </h2>
            <p className="font-mono2 text-sm mt-4 max-w-lg text-neutral-300">
              Threaded history, model picker, SPOT-ME launch mode, live streaming, and a bro that never quits. Rendered in glorious 8-bit.
            </p>
            <Link
              data-testid="teaser-open-console"
              to="/chat"
              className="mt-7 inline-flex items-center gap-2 bg-[#FFD200] text-black font-display text-xl uppercase px-7 py-3 border-4 border-[#FFD200] hover:bg-white transition-colors"
            >
              Launch the console <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
            </Link>
          </div>
          <img
            src={BRO_PIXEL}
            alt="pixel builderBRO"
            className="pixelated w-40 sm:w-56 mx-auto drop-shadow-[6px_6px_0_rgba(255,210,0,1)]"
          />
        </div>
      </Reveal>
    </section>
  );
}
