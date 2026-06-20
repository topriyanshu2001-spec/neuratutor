"use client";
import { useState, useRef, useEffect } from "react";
import { useSession }                  from "next-auth/react";

const SUBJECTS     = ["Biology", "Chemistry", "Physics", "General"];
const SUBJECT_COLOR = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6", General: "#6366f1" };

export default function TutorPage() {
  const { data: session }             = useSession();
  const [messages,  setMessages]      = useState([]);
  const [input,     setInput]         = useState("");
  const [subject,   setSubject]       = useState("Biology");
  const [image,     setImage]         = useState(null);
  const [loading,   setLoading]       = useState(false);
  const bottomRef                     = useRef(null);
  const fileRef                       = useRef(null);
  const userInitial                   = session?.user?.name?.[0]?.toUpperCase() || "S";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    setMessages([{
      role: "assistant",
      content: "Hi! I'm **Neura**, your AI NEET tutor 🧠\n\nI can solve Biology, Chemistry, and Physics doubts. Type a question or upload a photo of any problem — I'll walk you through every step.\n\nWhat would you like to work on?",
    }]);
  }, []);

  // ── All logic unchanged ──────────────────────────────────────────────────

  async function send() {
    if (!input.trim() && !image) return;
    if (loading) return;

    const userMsg = { role: "user", content: input, image };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setImage(null);
    setLoading(true);
    setMessages((m) => [...m, { role: "assistant", content: "", streaming: true }]);

    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
      const res     = await fetch("/api/tutor/stream", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ question: input, subject, history, image: image?.base64 || null, imageMime: image?.mime || "image/jpeg" }),
      });

      if (!res.ok) throw new Error("Tutor unavailable");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   full    = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const u = [...m];
          u[u.length - 1] = { role: "assistant", content: full, streaming: true };
          return u;
        });
      }

      setMessages((m) => {
        const u = [...m];
        u[u.length - 1] = { role: "assistant", content: full };
        return u;
      });
    } catch {
      setMessages((m) => {
        const u = [...m];
        u[u.length - 1] = { role: "assistant", content: "Sorry, I'm having trouble right now. Please try again in a moment." };
        return u;
      });
    }

    setLoading(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  async function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { base64, dataUrl } = await compressImage(file, 1024, 0.8);
      setImage({ base64, mime: "image/jpeg", preview: dataUrl, name: file.name });
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target.result.split(",")[1];
        const mime   = ev.target.result.split(";")[0].split(":")[1] || "image/jpeg";
        setImage({ base64, mime, preview: ev.target.result, name: file.name });
      };
      reader.readAsDataURL(file);
    } finally {
      e.target.value = "";
    }
  }

  function compressImage(file, maxSide = 1024, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) { height = Math.round((height * maxSide) / width); width = maxSide; }
            else                 { width = Math.round((width * maxSide) / height); height = maxSide; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width; canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve({ base64: dataUrl.split(",")[1], dataUrl });
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function formatMessage(text) {
    if (!text) return "";
    const lines = text.split("\n");
    const out   = [];
    let i = 0;

    const fmt = (s) =>
      s
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g,     "<em>$1</em>")
        .replace(/`(.*?)`/g,       "<code style='background:#1a1a2e;color:#a5b4fc;padding:1px 5px;border-radius:3px;font-size:0.82em'>$1</code>");

    while (i < lines.length) {
      const line = lines[i].trimEnd();
      if (line.startsWith("### ")) {
        out.push(`<p style="font-weight:700;color:#a5b4fc;margin:10px 0 3px 0">${fmt(line.slice(4))}</p>`);
      } else if (line.startsWith("## ")) {
        out.push(`<p style="font-weight:800;font-size:1.05em;margin:12px 0 3px 0;color:#e8e8f0">${fmt(line.slice(3))}</p>`);
      } else if (line.startsWith("# ")) {
        out.push(`<p style="font-weight:900;font-size:1.1em;margin:14px 0 4px 0;color:#e8e8f0">${fmt(line.slice(2))}</p>`);
      } else if (line.trim() === "---") {
        out.push(`<hr style="border:none;border-top:1px solid #2d2d44;margin:8px 0"/>`);
      } else if (line.startsWith("- ") || line.startsWith("• ")) {
        const items = [];
        while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("• "))) {
          items.push(`<li style="margin:2px 0">${fmt(lines[i].replace(/^[-•]\s/, "").trimEnd())}</li>`);
          i++;
        }
        out.push(`<ul style="padding-left:1.3em;margin:4px 0;list-style-type:disc">${items.join("")}</ul>`);
        continue;
      } else if (/^\d+\.\s/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
          items.push(`<li style="margin:2px 0">${fmt(lines[i].replace(/^\d+\.\s/, "").trimEnd())}</li>`);
          i++;
        }
        out.push(`<ol style="padding-left:1.3em;margin:4px 0;list-style-type:decimal">${items.join("")}</ol>`);
        continue;
      } else if (line.trim() === "") {
        out.push(`<div style="height:5px"></div>`);
      } else {
        out.push(`<div>${fmt(line)}</div>`);
      }
      i++;
    }
    return out.join("");
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col"
      style={{ height: "calc(100vh - 4rem)", margin: "-2rem", width: "calc(100% + 4rem)", background: "#0a0a0f" }}>

      <style>{`
        @keyframes nt-bounce    { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-5px);opacity:1} }
        @keyframes nt-from-left { from{opacity:0;transform:translateX(-16px) translateY(4px)} to{opacity:1;transform:none} }
        @keyframes nt-from-right{ from{opacity:0;transform:translateX(16px) translateY(4px)} to{opacity:1;transform:none} }
        @keyframes nt-img-pop   { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
        @keyframes nt-shimmer   { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
        .nt-neura  { animation: nt-from-left  .3s cubic-bezier(.2,.7,.2,1); }
        .nt-user   { animation: nt-from-right .3s cubic-bezier(.2,.7,.2,1); }
        .nt-img-in { animation: nt-img-pop .25s cubic-bezier(.34,1.56,.64,1); }
        .nt-think  { background: linear-gradient(90deg,#101017 25%,#1d1d2c 50%,#101017 75%); background-size:400px 100%; animation:nt-shimmer 1.6s ease-in-out infinite; }
        .nt-send { transition: transform .15s ease, box-shadow .2s ease; }
        .nt-send:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 16px #6366f155; }
        .nt-pill { transition: background .15s, border-color .15s, color .15s; }
        @media (prefers-reduced-motion: reduce){ *{animation:none !important; transition:none !important} }
      `}</style>

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 py-3.5 flex-shrink-0"
        style={{ background: "#101017", borderBottom: "1px solid #1d1d2c" }}>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>🧠</div>
          <div>
            <div className="font-bold text-sm" style={{ color: "#e8e8f0" }}>Neura</div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "#22c55e" }} />
              <span className="text-xs" style={{ color: "#22c55e" }}>Online 24/7</span>
            </div>
          </div>
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {SUBJECTS.map((s) => {
            const color  = SUBJECT_COLOR[s];
            const active = subject === s;
            return (
              <button key={s} onClick={() => setSubject(s)}
                className="nt-pill px-3 py-1.5 rounded-lg text-xs font-semibold"
                style={{
                  background:  active ? `${color}18` : "transparent",
                  color:       active ? color : "#7a7a95",
                  border:      `1px solid ${active ? color + "44" : "#1d1d2c"}`,
                }}>
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5" style={{ background: "#0a0a0f" }}>

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse nt-user" : "nt-neura"}`}>

            {/* Avatar */}
            {msg.role === "assistant" ? (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0 self-end"
                style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>🧠</div>
            ) : (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 self-end"
                style={{ background: "#6366f1", color: "white" }}>{userInitial}</div>
            )}

            {/* Bubble */}
            {msg.role === "user" ? (
              <div className="max-w-[72%] rounded-2xl rounded-br-md px-4 py-3 text-sm leading-relaxed"
                style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)", color: "white" }}>
                {msg.image && (
                  <img src={msg.image.preview} alt="doubt"
                    className="rounded-xl mb-2 max-w-[240px] w-full object-cover" />
                )}
                {msg.content && <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />}
                {!msg.content && msg.image && <span style={{ opacity: .7 }}>Solve this for me</span>}
              </div>
            ) : (
              <div className="max-w-[78%] rounded-2xl rounded-tl-md px-4 py-3 text-sm leading-relaxed"
                style={{ background: "#101017", color: "#e8e8f0", border: "1px solid #1d1d2c" }}>
                {/* Thinking dots — shown while streaming hasn't produced content yet */}
                {msg.streaming && !msg.content ? (
                  <div className="nt-think flex items-center gap-1.5 py-1 px-1 rounded-lg">
                    {[0, 150, 300].map((d) => (
                      <span key={d} className="w-1.5 h-1.5 rounded-full"
                        style={{ background: "#6366f1", animation: `nt-bounce 1s ${d}ms infinite ease-in-out` }} />
                    ))}
                  </div>
                ) : (
                  <>
                    <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                    {msg.streaming && (
                      <span className="inline-block w-0.5 h-3.5 ml-0.5 rounded-sm"
                        style={{ background: "#6366f1", animation: "nt-bounce .9s infinite", verticalAlign: "middle" }} />
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <div className="flex-shrink-0 px-6 py-4" style={{ background: "#101017", borderTop: "1px solid #1d1d2c" }}>

        {/* Image preview */}
        {image && (
          <div className="flex items-center gap-3 mb-3 px-3 py-2.5 rounded-xl nt-img-in"
            style={{ background: "#0a0a0f", border: "1px solid #1d1d2c" }}>
            <img src={image.preview} alt="" className="w-11 h-11 rounded-lg object-cover flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium truncate" style={{ color: "#e8e8f0" }}>{image.name}</div>
              <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>Photo ready to send</div>
            </div>
            <button onClick={() => setImage(null)}
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 transition-colors"
              style={{ background: "#1d1d2c", color: "#9a9ab5" }}>×</button>
          </div>
        )}

        <div className="flex gap-2 items-end">
          {/* Photo upload */}
          <button onClick={() => fileRef.current?.click()}
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
            style={{
              background:  image ? "#6366f118" : "#0a0a0f",
              border:      `1px solid ${image ? "#6366f155" : "#1d1d2c"}`,
              color:       image ? "#6366f1" : "#7a7a95",
            }}
            title="Upload a photo of your doubt">
            📷
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />

          {/* Text area */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask Neura any NEET doubt — Biology, Chemistry or Physics..."
            rows={1}
            className="flex-1 resize-none px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background:  "#0a0a0f",
              border:      "1px solid #1d1d2c",
              color:       "#e8e8f0",
              maxHeight:   "120px",
              overflowY:   "auto",
              lineHeight:  "1.5",
            }}
            onFocus={(e)  => { e.target.style.borderColor = "#6366f155"; }}
            onBlur={(e)   => { e.target.style.borderColor = "#1d1d2c"; }}
            onInput={(e)  => { e.target.style.height = "auto"; e.target.style.height = e.target.scrollHeight + "px"; }}
          />

          {/* Send */}
          <button onClick={send} disabled={loading || (!input.trim() && !image)}
            className="nt-send w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-base"
            style={{
              background: (loading || (!input.trim() && !image))
                ? "#1d1d2c"
                : "linear-gradient(135deg,#6366f1,#7c3aed)",
              color:   "white",
              opacity: (loading || (!input.trim() && !image)) ? 0.45 : 1,
            }}>
            {loading ? (
              <span className="flex gap-0.5">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="w-1 h-1 rounded-full"
                    style={{ background: "#9ca3af", animation: `nt-bounce .9s ${d}ms infinite` }} />
                ))}
              </span>
            ) : "→"}
          </button>
        </div>

        <p className="text-xs mt-2 text-center" style={{ color: "#3a3a5a" }}>
          Enter to send · Shift+Enter for new line · 📷 to upload a photo of any doubt
        </p>
      </div>
    </div>
  );
}
