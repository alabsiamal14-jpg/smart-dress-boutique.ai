"use client";

import { Bot, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { ASSISTANTS, type AssistantRole } from "@/lib/assistants";
import { t, type Locale } from "@/lib/i18n";

type Reply = { answer: string; source: "ai" | "local" };

export function AssistantPanel({ locale }: { locale: Locale }) {
  const [role, setRole] = useState<AssistantRole>("products");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);

  async function ask() {
    if (!message.trim()) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/local/ai/assistants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, message }),
      });
      const data = await response.json();
      setReply(response.ok ? (data as Reply) : { answer: data.error ?? "error", source: "local" });
    } catch {
      setReply({ answer: t(locale, "errGeneric"), source: "local" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {ASSISTANTS.map((assistant) => (
          <button
            key={assistant.id}
            type="button"
            onClick={() => {
              setRole(assistant.id);
              setReply(null);
            }}
            className={
              role === assistant.id
                ? "shrink-0 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
                : "shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-soft ring-1 ring-sand-200 hover:text-ink"
            }
          >
            {t(locale, assistant.titleKey)}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <div className="flex items-center gap-2 text-brand-700">
          <Bot className="h-5 w-5" />
          <span className="font-display text-sm font-bold">{t(locale, ASSISTANTS.find((a) => a.id === role)!.titleKey)}</span>
        </div>

        <textarea
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t(locale, "assistantAsk")}
          className="mt-4 w-full rounded-2xl bg-sand-50 p-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={ask}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? t(locale, "assistantThinking") : t(locale, "assistantSend")}
          </button>
          {reply && (
            <span className="text-[11px] text-ink-soft">
              {reply.source === "ai" ? "AI" : "Local"}
            </span>
          )}
        </div>

        {reply && (
          <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-sand-50 p-4 font-sans text-sm leading-relaxed text-ink">
            {reply.answer}
          </pre>
        )}
      </div>
    </div>
  );
}
