import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Sparkles, ChevronDown, Zap, Dumbbell, Circle, Trash2, HardHat,
} from "lucide-react";
import { QUIPS, ABILITIES } from "@/lib/broData";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BRO_AVATAR = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/88139a0bc470cd11583322368c828507a28fdc7f9bba181a08453c68534ca97e.png";

const WELCOME = "Yo. builderBRO here — v3.1, freshly benched. Ask me to scaffold something, find a connector, or hit SPOT ME and I'll get you launch-day ready. What are we building today, bro?";

export default function BroChat() {
  const [messages, setMessages] = useState([{ role: "assistant", content: WELCOME }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false); // true until first token
  const [quip, setQuip] = useState(QUIPS[0]);
  const [elapsed, setElapsed] = useState(0);
  const [showThinking, setShowThinking] = useState(true);
  const [showAbilities, setShowAbilities] = useState(false);

  const sessionId = useRef(crypto.randomUUID());
  const scrollRef = useRef(null);
  const timerRef = useRef(null);
  const quipRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, waiting]);

  const startTickers = () => {
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((e) => e + 0.1), 100);
    quipRef.current = setInterval(() => {
      setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
    }, 2200);
  };
  const stopTickers = () => {
    clearInterval(timerRef.current);
    clearInterval(quipRef.current);
  };

  const send = async (text, mode = "chat") => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setInput("");
    setShowAbilities(false);
    setMessages((m) => [...m, { role: "user", content }, { role: "assistant", content: "" }]);
    setLoading(true);
    setWaiting(true);
    setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
    startTickers();

    try {
      const res = await fetch(`${API}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId.current, message: content, mode }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let first = true;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop();
        for (const frame of frames) {
          if (!frame.startsWith("data: ")) continue;
          const token = frame.slice(6);
          if (token === "[DONE]") continue;
          if (token.startsWith("[ERROR]")) {
            setMessages((m) => {
              const c = [...m];
              c[c.length - 1] = { role: "assistant", content: token };
              return c;
            });
            continue;
          }
          if (first) { setWaiting(false); first = false; }
          setMessages((m) => {
            const c = [...m];
            c[c.length - 1] = { role: "assistant", content: c[c.length - 1].content + token };
            return c;
          });
        }
      }
    } catch (e) {
      setMessages((m) => {
        const c = [...m];
        c[c.length - 1] = { role: "assistant", content: "Bro, the connection snapped mid-rep. Try that again." };
        return c;
      });
    } finally {
      setLoading(false);
      setWaiting(false);
      stopTickers();
    }
  };

  const reset = () => {
    setMessages([{ role: "assistant", content: WELCOME }]);
    sessionId.current = crypto.randomUUID();
  };

  return (
    <section id="chat" className="max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
      <div className="mb-8 text-center">
        <span className="font-mono2 font-bold text-sm uppercase bg-[#FFD200] border-2 border-black px-2 py-1">Live demo · running the real script</span>
        <h2 className="font-display uppercase text-4xl sm:text-6xl mt-4 leading-[0.9]">Talk to the BRO.</h2>
        <p className="font-mono2 text-sm mt-3 max-w-xl mx-auto text-neutral-700">
          This is the actual builderBRO web UI. Same brain, same attitude. Take it for a rep.
        </p>
      </div>

      {/* Terminal window */}
      <div className="bg-black border-4 border-black shadow-[12px_12px_0_0_#000]">
        {/* Title bar */}
        <div className="bg-[#FFD200] border-b-4 border-black px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-black bg-[#FF3366]" />
            <span className="w-3.5 h-3.5 rounded-full border-2 border-black bg-white" />
            <span className="w-3.5 h-3.5 rounded-full border-2 border-black bg-white" />
            <span className="font-mono2 font-bold text-xs sm:text-sm uppercase ml-2 truncate">~/builderBRO — bro-ui</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:flex items-center gap-1 font-mono2 text-[10px] font-bold uppercase bg-black text-[#FFD200] px-2 py-1">
              <Circle className="w-2 h-2 fill-[#7CFC00] text-[#7CFC00]" /> gpt-5.4
            </span>
            <button data-testid="chat-reset" onClick={reset} title="New session" className="border-2 border-black bg-white p-1 hover:bg-white/70">
              <Trash2 className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Ability bar */}
        <div className="bg-[#111] border-b-3 border-[#FFD200] px-3 py-2 flex items-center gap-2 flex-wrap relative">
          <div className="relative">
            <button
              data-testid="abilities-toggle"
              onClick={() => setShowAbilities((s) => !s)}
              className="flex items-center gap-1.5 font-mono2 text-xs font-bold uppercase bg-[#FFD200] text-black border-2 border-[#FFD200] px-3 py-1.5 hover:bg-white"
            >
              <Zap className="w-3.5 h-3.5" strokeWidth={3} /> Abilities <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAbilities ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {showAbilities && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  data-testid="abilities-menu"
                  className="absolute z-20 mt-2 w-64 bg-white border-3 border-black shadow-[6px_6px_0_0_#FFD200]"
                >
                  {ABILITIES.map((a) => (
                    <button
                      key={a.label}
                      data-testid={`ability-${a.label.replace(/\s+/g, "-").toLowerCase()}`}
                      onClick={() => send(a.prompt)}
                      className="w-full text-left font-mono2 text-xs font-bold px-3 py-2.5 border-b-2 border-black last:border-b-0 hover:bg-[#FFD200]"
                    >
                      {a.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            data-testid="spot-me-btn"
            onClick={() => send(input.trim() || "Spot me, bro. I'm launching builderBRO. Get me launch-day ready.", "spot")}
            className="flex items-center gap-1.5 font-mono2 text-xs font-bold uppercase bg-[#FF3366] text-white border-2 border-[#FF3366] px-3 py-1.5 hover:brightness-110"
          >
            <Dumbbell className="w-3.5 h-3.5" strokeWidth={3} /> Spot me, bro
          </button>
          <span className="font-mono2 text-[10px] text-neutral-500 uppercase hidden sm:block ml-auto">launch-day copilot</span>
        </div>

        {/* Thinking / working dropdown */}
        <AnimatePresence>
          {loading && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-[#0a0a0a] border-b-3 border-[#FFD200]">
              <button data-testid="thinking-toggle" onClick={() => setShowThinking((s) => !s)} className="w-full flex items-center justify-between px-4 py-2 font-mono2 text-xs text-[#FFD200] font-bold uppercase">
                <span className="flex items-center gap-2">
                  <HardHat className="w-4 h-4 animate-pulse" strokeWidth={2.5} />
                  {waiting ? "Bro is working" : "Bro is spitting reps"}
                </span>
                <span className="flex items-center gap-3">
                  <span data-testid="chat-timer" className="text-white tabular-nums">{elapsed.toFixed(1)}s</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showThinking ? "rotate-180" : ""}`} />
                </span>
              </button>
              {showThinking && (
                <div className="px-4 pb-3 font-mono2 text-xs text-[#7CFC00]">
                  <span className="text-neutral-500">$ </span>{quip}<span className="blink">▋</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages */}
        <div ref={scrollRef} data-testid="chat-messages" className="h-[420px] overflow-y-auto px-4 py-5 space-y-4 bg-[#0d0d0d]">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              {m.role === "assistant" ? (
                <img src={BRO_AVATAR} alt="bro" className="w-9 h-9 border-2 border-[#FFD200] shrink-0 object-cover bg-white" />
              ) : (
                <div className="w-9 h-9 border-2 border-white bg-[#FFD200] shrink-0 flex items-center justify-center font-display text-lg">U</div>
              )}
              <div
                data-testid={`msg-${m.role}`}
                className={`max-w-[80%] font-mono2 text-sm leading-relaxed px-4 py-2.5 border-2 whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-[#FFD200] text-black border-[#FFD200]"
                    : "bg-black text-[#e8ffe8] border-[#FFD200]"
                }`}
              >
                {m.content || (waiting && i === messages.length - 1 ? <span className="text-[#7CFC00]">▋</span> : m.content)}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => { e.preventDefault(); send(); }}
          className="bg-[#111] border-t-4 border-[#FFD200] p-3 flex items-center gap-2"
        >
          <span className="font-mono2 text-[#7CFC00] font-bold hidden sm:block">bro$</span>
          <input
            data-testid="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tell the bro what you're building..."
            className="flex-1 bg-black text-[#e8ffe8] font-mono2 text-sm border-2 border-[#FFD200] px-3 py-2.5 outline-none placeholder:text-neutral-600"
          />
          <button
            data-testid="chat-send"
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-[#FFD200] text-black border-2 border-black px-4 py-2.5 font-mono2 font-bold uppercase text-sm flex items-center gap-1.5 disabled:opacity-40 hover:brightness-105"
          >
            {loading ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" strokeWidth={2.5} />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
