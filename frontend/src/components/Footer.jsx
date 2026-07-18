import { Github, HardHat } from "lucide-react";
import { GITHUB_URL } from "@/lib/broData";

export default function Footer() {
  return (
    <footer className="bg-white border-t-4 border-black">
      <div className="hazard h-3" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="bg-[#FFD200] border-3 border-black p-1"><HardHat className="w-5 h-5" strokeWidth={2.5} /></span>
          <span className="font-display text-2xl">builder<span className="bg-black text-[#FFD200] px-1">BRO</span></span>
        </div>
        <p className="font-mono2 text-xs uppercase font-bold text-center">BROs don't let BROs skip launch days · built by PassionCraft</p>
        <a data-testid="footer-github" href={GITHUB_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono2 font-bold text-sm uppercase border-3 border-black px-4 py-2 hover:bg-[#FFD200] transition-colors">
          <Github className="w-4 h-4" strokeWidth={2.5} /> GitHub
        </a>
      </div>
    </footer>
  );
}
