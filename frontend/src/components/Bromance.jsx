import { useState } from "react";
import Reveal from "@/components/Reveal";
import { CONNECTORS } from "@/lib/broData";

const TYPES = ["ALL", "MCP", "LLM", "API", "TUNNEL", "AGENT"];
const TYPE_COLOR = {
  MCP: "bg-[#FFD200]",
  LLM: "bg-white",
  API: "bg-[#FFD200]",
  TUNNEL: "bg-white",
  AGENT: "bg-[#FFD200]",
};

export default function Bromance() {
  const [filter, setFilter] = useState("ALL");
  const list = filter === "ALL" ? CONNECTORS : CONNECTORS.filter((c) => c.type === filter);

  return (
    <section id="connectors" className="bg-black text-white py-20 sm:py-28 border-y-4 border-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <Reveal className="max-w-3xl mb-10">
          <span className="font-mono2 font-bold text-sm uppercase bg-[#FFD200] text-black px-2 py-1">Bromance™ Registry</span>
          <h2 className="font-display uppercase text-4xl sm:text-6xl mt-4 leading-[0.9] text-[#FFD200]">
            Plug in your<br /><span className="text-white">whole gym.</span>
          </h2>
          <p className="font-mono2 text-sm mt-4 text-neutral-300">
            Browse and install connector metadata for MCP servers, LLM providers, APIs, tunnels and agents. One command, and the bro's got a new skill.
          </p>
        </Reveal>

        <div className="flex flex-wrap gap-2 mb-8">
          {TYPES.map((t) => (
            <button
              key={t}
              data-testid={`connector-filter-${t}`}
              onClick={() => setFilter(t)}
              className={`font-mono2 font-bold text-xs uppercase px-4 py-2 border-3 border-white transition-colors ${filter === t ? "bg-[#FFD200] text-black border-[#FFD200]" : "bg-black text-white hover:bg-neutral-800"}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {list.map((c, i) => (
            <Reveal
              key={c.name}
              delay={(i % 8) * 0.04}
              data-testid={`connector-${c.name}`}
              className="bg-white text-black border-3 border-[#FFD200] p-4 hover:-translate-y-1 transition-transform"
            >
              <span className={`font-mono2 text-[10px] font-bold uppercase px-1.5 py-0.5 border-2 border-black ${TYPE_COLOR[c.type]}`}>{c.type}</span>
              <p className="font-display uppercase text-xl mt-2">{c.name}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
