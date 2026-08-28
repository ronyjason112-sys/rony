"use client";
import { useEffect, useRef, useState } from "react";

type Message = { role: "user" | "bot"; text: string };

// Animated "digital rain" background — classic hacker/Matrix effect on a canvas.
function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const chars =
      "アイウエオカキクケコサシスセソ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const fontSize = 15;
    let columns = 0;
    let drops: number[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
      columns = Math.floor(canvas!.width / fontSize);
      drops = Array(columns).fill(1);
    }
    resize();
    window.addEventListener("resize", resize);

    function draw() {
      // translucent black layered on top each frame -> fading trail effect
      ctx!.fillStyle = "rgba(0, 0, 0, 0.06)";
      ctx!.fillRect(0, 0, canvas!.width, canvas!.height);

      ctx!.fillStyle = "#00ff41";
      ctx!.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx!.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas!.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    }

    const interval = setInterval(draw, 40);
    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="7" fill="#001a08" stroke="#00ff41" strokeWidth="1.5" />
        <path
          d="M9 22V10h5.2c2.6 0 4.4 1.5 4.4 3.8 0 1.6-.9 2.9-2.3 3.4L19 22h-3l-2.6-5H11v5H9Zm2-6.8h2.9c1.3 0 2.1-.7 2.1-1.9 0-1.2-.8-1.9-2.1-1.9H11v3.8Z"
          fill="#00ff41"
        />
      </svg>
      <span className="text-xl font-bold tracking-wide text-[#00ff41]" style={{ textShadow: "0 0 8px rgba(0,255,65,0.6)" }}>
        RONY<span className="text-white"> AI</span>
      </span>
    </div>
  );
}

type Mode = "offensive" | "defensive";

const QUICK_ACTIONS: { label: string; prompt: string; mode: Mode }[] = [
  // Offensive / red-team
  { mode: "offensive", label: "🔍 Recon methodology", prompt: "Walk me through a standard authorized recon/enumeration methodology for a web app pentest." },
  { mode: "offensive", label: "🧩 CTF help", prompt: "I'm working on a CTF challenge. Help me think through the approach without just giving me the flag." },
  { mode: "offensive", label: "📄 Pentest report", prompt: "Help me draft a pentest report finding: title, risk rating, description, impact, and remediation, for a finding I'll describe." },
  { mode: "offensive", label: "🔧 Tool usage", prompt: "Explain how to use a security tool I'll name (e.g. nmap, Burp Suite, Metasploit) for an authorized engagement." },
  { mode: "offensive", label: "🕵️ OSINT techniques", prompt: "Walk me through OSINT reconnaissance techniques for an authorized engagement — what sources and methods are typically used." },
  // Defensive / blue-team
  { mode: "defensive", label: "🛡️ Review code for vulns", prompt: "I'll paste a code snippet — please review it for common vulnerabilities (injection, auth, XSS, etc.) and suggest fixes." },
  { mode: "defensive", label: "📚 Explain a CVE", prompt: "Explain a CVE I'll name: what it is, how it's exploited at a conceptual level, and how to remediate/detect it." },
  { mode: "defensive", label: "🧱 Harden a system", prompt: "Help me build a hardening checklist for a system I'll describe (OS, server, or app)." },
  { mode: "defensive", label: "🚨 Incident response", prompt: "Walk me through incident response steps for a security incident I'll describe." },
  { mode: "defensive", label: "📡 Detection & monitoring", prompt: "Help me design detection/monitoring rules or logging strategy for a threat I'll describe." },
];

export default function Home() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("offensive");
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const existing = sessionStorage.getItem("sessionId");
    const id = existing || crypto.randomUUID();
    if (!existing) sessionStorage.setItem("sessionId", id);
    setSessionId(id);
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isSending]);

  const sendMessage = async (override?: string) => {
    const text = (override ?? message).trim();
    if (!text || !sessionId || isSending) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setMessage("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text, mode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: data.error || "[ERROR] Something went wrong." },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "bot", text: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "[ERROR] Couldn't reach the server." },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const runQuickAction = (prompt: string) => {
    sendMessage(prompt);
  };

  return (
    <main className="relative min-h-screen bg-black text-white flex flex-col overflow-hidden">
      <MatrixRain />
      {/* dark overlay so UI stays readable over the rain */}
      <div className="fixed inset-0 bg-black/70" style={{ zIndex: 1 }} />

      <div className="relative flex flex-col min-h-screen" style={{ zIndex: 2 }}>
        {/* Header */}
        <header className="border-b border-[#00ff41]/30 px-6 py-4 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Logo />
            <div className="flex items-center gap-4">
              <div className="flex items-center bg-gray-900/70 border border-[#00ff41]/30 rounded-lg p-1 font-mono text-xs">
                <button
                  onClick={() => setMode("offensive")}
                  className={`px-3 py-1.5 rounded-md transition ${
                    mode === "offensive"
                      ? "bg-[#00ff41] text-black font-bold"
                      : "text-[#00ff41]/70 hover:text-[#00ff41]"
                  }`}
                >
                  ⚔ Offensive
                </button>
                <button
                  onClick={() => setMode("defensive")}
                  className={`px-3 py-1.5 rounded-md transition ${
                    mode === "defensive"
                      ? "bg-[#00ff41] text-black font-bold"
                      : "text-[#00ff41]/70 hover:text-[#00ff41]"
                  }`}
                >
                  🛡 Defensive
                </button>
              </div>
              <span className="hidden sm:inline text-sm text-[#00ff41]/70 font-mono">
                &gt; CYBERSECURITY_MODE_ACTIVE
              </span>
            </div>
          </div>
        </header>

        {/* Main */}
        <section className="flex-1 flex flex-col items-center px-4 py-8">
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center mb-10 max-w-2xl">
              <h2
                className="text-5xl font-bold mb-4 text-[#00ff41]"
                style={{ textShadow: "0 0 14px rgba(0,255,65,0.5)" }}
              >
                Hello, I&apos;m RONY AI
              </h2>
              <p className="text-gray-400 text-lg font-mono mb-8">
                &gt; {mode === "offensive" ? "offensive security" : "defensive security"} &amp; ethical hacking assistant_
              </p>

              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_ACTIONS.filter((qa) => qa.mode === mode).map((qa) => (
                  <button
                    key={qa.label}
                    onClick={() => runQuickAction(qa.prompt)}
                    className="text-xs font-mono px-3 py-2 rounded-lg border border-[#00ff41]/30 text-[#00ff41]/90 bg-gray-900/60 hover:bg-[#00ff41]/10 hover:border-[#00ff41] transition"
                  >
                    {qa.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              ref={chatRef}
              className="w-full max-w-3xl flex-1 overflow-y-auto space-y-4 mb-6"
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap font-mono ${
                      m.role === "user"
                        ? "bg-[#00ff41]/10 border border-[#00ff41]/50 text-[#c8ffd9] rounded-br-md"
                        : "bg-gray-900/80 border border-gray-700 text-gray-100 rounded-bl-md"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-gray-900/80 border border-gray-700 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00ff41] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00ff41] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00ff41] animate-bounce" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Chat Box */}
          <div className="w-full max-w-3xl">
            <div className="flex items-center gap-3 bg-gray-900/80 border border-[#00ff41]/40 rounded-2xl p-3 backdrop-blur-sm">
              <span className="text-[#00ff41] font-mono pl-1">&gt;</span>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ask RONY AI anything..."
                className="flex-1 bg-transparent outline-none px-1 py-3 text-white placeholder-gray-500 font-mono"
              />
              <button
                onClick={() => sendMessage()}
                disabled={isSending || !message.trim()}
                className="bg-[#00ff41] hover:bg-[#00e63b] disabled:bg-gray-700 disabled:cursor-not-allowed text-black px-5 py-3 rounded-xl font-bold transition"
              >
                {isSending ? "..." : "Send"}
              </button>
            </div>
            <p className="text-center text-gray-600 text-xs mt-4 font-mono">
              RONY AI can make mistakes. Check important information.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-gray-600 text-sm py-5 font-mono">
          © 2026 RONY AI
        </footer>
      </div>
    </main>
  );
}
