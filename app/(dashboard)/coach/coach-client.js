"use client";

import { useState, useRef, useEffect, useMemo, useTransition } from "react";
import { sendChatMessage } from "@/app/actions/chat";
import { useRouter } from "next/navigation";
import { Bot, User, Send, Sparkles, Loader2, Dumbbell, Apple, Activity } from "lucide-react";

function cleanCoachText(content) {
  return content.replace(/\*\*/g, "").replace(/\*/g, "");
}

function formatMessageTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(value));
}

export default function CoachClient({ initialHistory }) {
  const router = useRouter();
  const [optimisticMessages, setOptimisticMessages] = useState([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const chatEndRef = useRef(null);
  const tempIdRef = useRef(0);
  const messages = useMemo(
    () => [...initialHistory, ...optimisticMessages],
    [initialHistory, optimisticMessages]
  );

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPending]);

  const suggestions = [
    { text: "How is my progress today?", icon: Activity },
    { text: "Give me a meal recommendation.", icon: Apple },
    { text: "Recommend a workout routine.", icon: Dumbbell },
  ];

  async function handleSend(textToSend) {
    const text = textToSend || input;
    if (!text.trim() || isPending) return;
    setError("");

    // Clear input if sending from the input box
    if (!textToSend) setInput("");

    // Optimistically add user message to list immediately
    tempIdRef.current += 1;
    const tempUserMsg = {
      id: globalThis.crypto?.randomUUID?.() || `temp-${tempIdRef.current}`,
      sender: "user",
      content: text,
      created_at: new Date().toISOString(),
    };

    setOptimisticMessages((prev) => [...prev, tempUserMsg]);

    startTransition(async () => {
      const result = await sendChatMessage(text);
      if (result && result.error) {
        setError(result.error);
        setOptimisticMessages((prev) => prev.filter((msg) => msg.id !== tempUserMsg.id));
      } else {
        setOptimisticMessages([]);
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] md:h-[calc(100vh-4rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl p-4 flex items-center gap-3 shrink-0 shadow-lg">
        <div className="p-2 bg-yellow-500/10 rounded-xl border border-yellow-500/20 text-yellow-400">
          <Bot size={22} />
        </div>
        <div>
          <h1 className="text-sm font-bold text-white flex items-center gap-1.5">
            VoltFit AI Coach <Sparkles size={14} className="text-amber-400" />
          </h1>
          <p className="text-[10px] text-zinc-400">Context-aware expert on your workouts, nutrition, and habits.</p>
        </div>
      </div>

      {/* Messages Scrollbox */}
      <div className="flex-1 bg-zinc-900/40 border-x border-zinc-800 p-4 md:p-6 overflow-y-auto space-y-4 min-h-0">
        {messages.map((msg) => {
          const isAi = msg.sender === "ai";

          return (
            <div key={msg.id} className={`flex gap-3 max-w-[94%] md:max-w-[82%] ${isAi ? "" : "ml-auto flex-row-reverse"}`}>
              {/* Avatar */}
              <div
                className={`p-2 rounded-xl border h-10 w-10 shrink-0 flex items-center justify-center ${
                  isAi
                    ? "bg-zinc-900 border-zinc-800 text-yellow-400"
                    : "bg-yellow-500/15 border-yellow-500/25 text-yellow-400"
                }`}
              >
                {isAi ? <Bot size={18} /> : <User size={18} />}
              </div>

              {/* Bubble */}
              <div className="space-y-1">
                <div
                  className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed border ${
                    isAi
                      ? "bg-zinc-900/90 border-zinc-800 text-zinc-300 rounded-tl-none whitespace-pre-wrap leading-6"
                      : "bg-yellow-500 text-black border-yellow-600 rounded-tr-none font-medium"
                  }`}
                >
                  {cleanCoachText(msg.content)}
                </div>
                <p
                  suppressHydrationWarning
                  className={`text-[9px] text-zinc-600 ${isAi ? "" : "text-right"}`}
                >
                  {formatMessageTime(msg.created_at)}
                </p>
              </div>
            </div>
          );
        })}

        {/* AI Thinking Spinner */}
        {isPending && (
          <div className="flex gap-3.5 max-w-[85%]">
            <div className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-yellow-400 h-10 w-10 shrink-0 flex items-center justify-center animate-spin">
              <Loader2 size={18} />
            </div>
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl rounded-tl-none p-4 text-xs text-zinc-500 flex items-center gap-2">
              <Loader2 size={12} className="animate-spin text-yellow-400" />
              Coach is reviewing your logs...
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Footer Area with Suggestions & Inputs */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-b-2xl p-4 shrink-0 shadow-lg space-y-4">
        {/* Suggestion Cards */}
        {messages.length < 3 && !isPending && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {suggestions.map((sug) => {
              const Icon = sug.icon;
              return (
                <button
                  key={sug.text}
                  onClick={() => handleSend(sug.text)}
                  className="p-3 bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-left text-zinc-400 hover:text-white transition-all text-[11px] font-medium flex items-center gap-2 cursor-pointer min-h-12"
                >
                  <Icon size={14} className="text-yellow-400 shrink-0" />
                  {sug.text}
                </button>
              );
            })}
          </div>
        )}

        {/* Input Form */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-400">
            {error}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isPending}
            placeholder="Ask your Coach about workouts, protein tips, or daily summary..."
            className="flex-1 bg-zinc-950/60 border border-zinc-800 text-white placeholder-zinc-500 text-xs md:text-sm rounded-xl px-4 py-3.5 outline-none focus:ring-1 focus:ring-yellow-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isPending || !input.trim()}
            className="px-5 bg-yellow-500 hover:bg-yellow-400 text-black rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-[0.98] disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
