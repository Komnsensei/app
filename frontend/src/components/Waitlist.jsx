import { useState } from "react";
import Reveal from "@/components/Reveal";
import axios from "axios";
import { toast } from "sonner";
import { Github, Copy, Check, Rocket } from "lucide-react";
import { GITHUB_URL } from "@/lib/broData";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const INSTALL = `git clone ${GITHUB_URL}.git
cd builderbro
cp .env.example .env
npm run check
npm start`;

export default function Waitlist() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await axios.post(`${API}/waitlist`, { email: email.trim(), name: name.trim() });
      setJoined(true);
      toast.success("YOU'RE ON THE LIST, BRO! 💪");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Bro, that email bounced. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(INSTALL);
    setCopied(true);
    toast.success("Copied. Now go paste it, bro.");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="waitlist" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Waitlist */}
        <Reveal className="bg-[#FFD200] border-4 border-black shadow-[10px_10px_0_0_#000] p-7 sm:p-9">
          <span className="font-mono2 font-bold text-xs uppercase bg-black text-[#FFD200] px-2 py-1">Early Access</span>
          <h2 className="font-display uppercase text-4xl sm:text-5xl mt-4 leading-[0.9]">Get on the<br />BRO list.</h2>
          <p className="font-mono2 text-sm mt-3">First dibs on new drops, connectors and launch-day tools.</p>

          {joined ? (
            <div data-testid="waitlist-success" className="mt-6 bg-white border-4 border-black p-5 font-mono2 font-bold flex items-center gap-3">
              <Rocket className="w-6 h-6" strokeWidth={2.5} /> You're in. Don't skip launch day, bro.
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-3">
              <input
                data-testid="waitlist-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full font-mono2 bg-white border-4 border-black px-4 py-3 outline-none focus:shadow-[4px_4px_0_0_#000] transition-shadow placeholder:text-neutral-500"
              />
              <input
                data-testid="waitlist-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@build.it"
                className="w-full font-mono2 bg-white border-4 border-black px-4 py-3 outline-none focus:shadow-[4px_4px_0_0_#000] transition-shadow placeholder:text-neutral-500"
              />
              <button
                data-testid="waitlist-submit"
                disabled={loading}
                className="w-full bg-black text-[#FFD200] font-display text-2xl uppercase py-3 border-4 border-black hover:bg-white hover:text-black transition-colors disabled:opacity-60"
              >
                {loading ? "Signing you up..." : "Count me in →"}
              </button>
            </form>
          )}
        </Reveal>

        {/* GitHub install */}
        <Reveal
          delay={0.1}
          className="bg-black text-white border-4 border-black shadow-[10px_10px_0_0_#000] p-7 sm:p-9 flex flex-col"
        >
          <span className="font-mono2 font-bold text-xs uppercase bg-[#FFD200] text-black px-2 py-1 w-fit">Or just build now</span>
          <h2 className="font-display uppercase text-4xl sm:text-5xl mt-4 leading-[0.9] text-[#FFD200]">Clone &<br />go.</h2>

          <div className="mt-5 bg-[#0d0d0d] border-3 border-[#FFD200] p-4 font-mono2 text-sm relative flex-1">
            <button data-testid="copy-install" onClick={copy} className="absolute top-3 right-3 bg-[#FFD200] text-black border-2 border-black p-1.5 hover:translate-y-[1px]">
              {copied ? <Check className="w-4 h-4" strokeWidth={3} /> : <Copy className="w-4 h-4" strokeWidth={2.5} />}
            </button>
            <pre className="whitespace-pre-wrap text-[#7CFC00] leading-relaxed"><code>{INSTALL}</code></pre>
          </div>

          <a
            data-testid="github-cta"
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 bg-[#FFD200] text-black font-display text-2xl uppercase py-3 border-4 border-[#FFD200] text-center flex items-center justify-center gap-2 hover:bg-white transition-colors"
          >
            <Github className="w-6 h-6" strokeWidth={2.5} /> Star on GitHub
          </a>
        </Reveal>
      </div>
    </section>
  );
}
