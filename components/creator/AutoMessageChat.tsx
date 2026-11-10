"use client";

import { FormEvent, useState } from "react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export function AutoMessageChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || isSending) return;

    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const response = await fetch("/api/creator/auto-messages/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate a response");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply },
      ]);
    } catch (chatError) {
      setMessages((current) => current.slice(0, -1));
      setError(chatError instanceof Error ? chatError.message : "Chat request failed");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-pink-500/20 bg-gray-950/80 shadow-2xl shadow-pink-950/20">
      <div className="border-b border-white/10 px-6 py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-pink-400">
              Message studio
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">Talk to your auto-message assistant</h2>
            <p className="mt-1 text-sm text-gray-400">
              Qwen3-32B helps shape a natural reply before you save an automated message.
            </p>
          </div>
          <span className="hidden rounded-full border border-white/10 px-3 py-1 text-xs text-gray-400 sm:block">
            4-message context
          </span>
        </div>
      </div>

      <div className="min-h-48 space-y-3 px-6 py-5">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-gray-500">
            Ask for a welcome message, a renewal note, or a warmer version of your draft.
          </p>
        )}
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === "user"
                  ? "rounded-br-sm bg-pink-500 text-white"
                  : "rounded-bl-sm bg-gray-800 text-gray-200"
              }`}
            >
              {message.content}
            </p>
          </div>
        ))}
        {isSending && <p className="text-sm text-gray-500">Writing a reply...</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/10 p-4">
        <div className="flex items-end gap-3">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Describe the message you want to create..."
            rows={2}
            disabled={isSending}
            className="min-h-12 flex-1 resize-none rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-pink-500/60 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="rounded-xl bg-pink-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-pink-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}