import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Github, Menu, X, HardHat } from "lucide-react";
import { GITHUB_URL } from "@/lib/broData";
import { scrollToId } from "@/lib/scroll";

const links = [
  { label: "Manifesto", id: "features" },
  { label: "Try the BRO", id: "chat" },
  { label: "The Suite", id: "suite" },
  { label: "Connectors", id: "connectors" },
  { label: "Get In", id: "waitlist" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id) => {
    setOpen(false);
    if (id === "chat") {
      navigate("/chat");
      return;
    }
    if (id === "suite") {
      navigate("/suite");
      return;
    }
    scrollToId(id);
  };

  return (
    <nav
      data-testid="navbar"
      className={`fixed top-0 left-0 right-0 z-50 bg-white border-b-4 border-black transition-shadow ${scrolled ? "shadow-[0_6px_0_0_#000]" : ""}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button data-testid="nav-logo" onClick={() => go("top")} className="flex items-center gap-2 group">
          <span className="bg-[#FFD200] border-3 border-black nb-sm p-1 flex items-center justify-center">
            <HardHat className="w-5 h-5" strokeWidth={2.5} />
          </span>
          <span className="font-display text-2xl tracking-tight">
            builder<span className="bg-black text-[#FFD200] px-1">BRO</span>
          </span>
        </button>

        <div className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <button
              key={l.id}
              data-testid={`nav-link-${l.id}`}
              onClick={() => go(l.id)}
              className="font-mono2 font-bold text-sm uppercase px-3 py-2 hover:bg-[#FFD200] border-2 border-transparent hover:border-black transition-colors"
            >
              {l.label}
            </button>
          ))}
          <a
            data-testid="nav-github"
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="ml-2 flex items-center gap-2 bg-black text-white font-mono2 font-bold text-sm uppercase px-4 py-2 border-3 border-black nb-sm hover:bg-[#FFD200] hover:text-black hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#000] transition-all"
          >
            <Github className="w-4 h-4" strokeWidth={2.5} /> Star it
          </a>
        </div>

        <button data-testid="nav-mobile-toggle" className="md:hidden p-2 border-3 border-black bg-[#FFD200]" onClick={() => setOpen(!open)}>
          {open ? <X className="w-5 h-5" strokeWidth={3} /> : <Menu className="w-5 h-5" strokeWidth={3} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t-4 border-black px-4 py-3 flex flex-col gap-2">
          {links.map((l) => (
            <button
              key={l.id}
              data-testid={`nav-mobile-${l.id}`}
              onClick={() => go(l.id)}
              className="font-mono2 font-bold text-left uppercase px-3 py-3 border-3 border-black bg-white hover:bg-[#FFD200]"
            >
              {l.label}
            </button>
          ))}
          <a data-testid="nav-mobile-github" href={GITHUB_URL} target="_blank" rel="noreferrer" className="font-mono2 font-bold uppercase px-3 py-3 border-3 border-black bg-black text-white flex items-center gap-2">
            <Github className="w-4 h-4" /> Star it on GitHub
          </a>
        </div>
      )}
    </nav>
  );
}
