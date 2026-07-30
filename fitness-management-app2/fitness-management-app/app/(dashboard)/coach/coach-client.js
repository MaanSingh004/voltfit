"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { sendChatMessage } from "@/app/actions/chat";
import { useRouter } from "next/navigation";
import { Bot, User, Send, Sparkles, Loader2, Dumbbell, Apple, Activity } from "lucide-react";

export default function CoachClient({ initialHistory }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialHistory);
  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();
  const chatEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPending]);

  // Keep local messages state in sync with server updates
  useEffect(() => {
    setMessages(initialHistory);
  }, [initialHistory]);

  const suggestions = [
    { text: "How is my progress today?", icon: Activity },
    { text: "Give me a meal recommendation.", icon: Apple },
    { text: "Recommend a workout routine.", icon: Dumbbell },
  ];

  async function handleSend(textToSend) {
    const text = textToSend || input;
    if (!text.trim() || isPending) return;

    // Clear input if sending from the input box
    if (!textToSend) setInput("");

    // Optimistically add user message to list immediately
    const tempUserMsg = {
      id: Math.random().toString(),
      sender: "user",
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);

    startTransition(async () => {
      const result = await sendChatMessage(text);
      if (result && result.error) {
        // Rollback or show error
        console.error(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-4rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl p-4 flex items-center gap-3 shrink-0 shadow-lg">
        <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400 animate-pulse">
          <Bot size={22} />
        </div>
        <div>
          <h1 className="text-sm font-bold text-white flex items-center gap-1.5">
            Antigravity AI Coach <Sparkles size={14} className="text-amber-400" />
          </h1>
          <p className="text-[10px] text-zinc-400">Context-aware expert on your workouts, nutrition, and habits.</p>
        </div>
      </div>

      {/* Messages Scrollbox */}
      <div className="flex-1 bg-zinc-900/40 border-x border-zinc-800 p-4 md:p-6 overflow-y-auto space-y-4 min-h-0">
        {messages.map((msg) => {
          const isAi = msg.sender === "ai";

          return (
            <div key={msg.id} className={`flex gap-3.5 max-w-[85%] ${isAi ? "" : "ml-auto flex-row-reverse"}`}>
              {/* Avatar */}
              <div
                className={`p-2 rounded-xl border h-10 w-10 shrink-0 flex items-center justify-center ${
                  isAi
                    ? "bg-zinc-900 border-zinc-800 text-emerald-400"
                    : "bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
                }`}
              >
                {isAi ? <Bot size={18} /> : <User size={18} />}
              </div>

              {/* Bubble */}
              <div className="space-y-1">
                <div
                  className={`p-4 rounded-2xl text-xs md:text-sm leading-relaxed border ${
                    isAi
                      ? "bg-zinc-900/80 border-zinc-800 text-zinc-300 rounded-tl-none whitespace-pre-wrap"
                      : "bg-emerald-500 text-black border-emerald-600 rounded-tr-none font-medium"
                  }`}
                >
                  {msg.content}
                </div>
                <p className={`text-[9px] text-zinc-650 ${isAi ? "" : "text-right"}`}>
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}

        {/* AI Thinking Spinner */}
        {isPending && (
          <div className="flex gap-3.5 max-w-[85%]">
            <div className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-emerald-400 h-10 w-10 shrink-0 flex items-center justify-center animate-spin">
              <Loader2 size={18} />
            </div>
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl rounded-tl-none p-4 text-xs text-zinc-500 flex items-center gap-2">
              <Loader2 size={12} className="animate-spin text-emerald-400" />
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
                  className="p-3 bg-zinc-950/60 hover:bg-zinc-850 border border-zinc-850 rounded-xl text-left text-zinc-400 hover:text-white transition-all text-[11px] font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Icon size={14} className="text-emerald-400 shrink-0" />
                  {sug.text}
                </button>
              );
            })}
          </div>
        )}

        {/* Input Form */}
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
            className="flex-1 bg-zinc-950/60 border border-zinc-850 text-white placeholder-zinc-550 text-xs md:text-sm rounded-xl px-4 py-3 outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isPending || !input.trim()}
            className="px-5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl flex items-center justify-center cursor-pointer transition-all active:scale-[0.98] disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
