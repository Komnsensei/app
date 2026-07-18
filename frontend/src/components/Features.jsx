import Reveal from "@/components/Reveal";
import { FEATURES } from "@/lib/broData";

export default function Features() {
  return (
    <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
      <Reveal className="mb-12 max-w-3xl">
        <span className="font-mono2 font-bold text-sm uppercase bg-black text-[#FFD200] px-2 py-1">The Manifesto</span>
        <h2 className="font-display uppercase text-4xl sm:text-6xl mt-4 leading-[0.9]">
          Six ways the BRO<br />carries your build.
        </h2>
      </Reveal>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((f, i) => (
          <Reveal
            key={f.n}
            delay={(i % 3) * 0.08}
            data-testid={`feature-card-${f.n}`}
            className="group bg-white border-4 border-black shadow-[8px_8px_0_0_#000] p-6 hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[4px_4px_0_0_#000] transition-all"
          >
            <div className="flex items-start justify-between">
              <span className="font-display text-6xl text-[#FFD200] [-webkit-text-stroke:2px_#000] leading-none">{f.n}</span>
              <span className="font-mono2 text-[10px] uppercase font-bold bg-[#FFD200] border-2 border-black px-2 py-0.5">{f.tag}</span>
            </div>
            <h3 className="font-display uppercase text-2xl mt-4">{f.title}</h3>
            <p className="font-mono2 text-sm mt-2 text-neutral-700 leading-relaxed">{f.desc}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
