import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import widgetCss from "./tsunagu-widget.css?inline";

const TSUNAGU_ENDPOINT =
  (import.meta.env.VITE_TSUNAGU_ENDPOINT as string | undefined) ||
  "https://gmoriki-tsunagu-ai.gingiragin.workers.dev/api/ask";

type SourceItem = {
  id: string;
  kind: string;
  label: string;
  title: string;
  date: string;
  summary: string;
  url: string;
};

type AskResponse = {
  answer: string;
  status: string;
  mode: string;
  generated: boolean;
  sources: SourceItem[];
  sourcesRole: "evidence" | "nearby" | "entry";
  usage?: {
    basis: string;
    neurons: number;
    consumed: number;
    promptTokens: number;
    completionTokens: number;
    percentOfDaily: number;
    answersPerDay: number | null;
  };
  notice?: string;
  error?: { message?: string };
};

type ChatEntry =
  | { id: string; role: "user"; content: string }
  | {
      id: string;
      role: "assistant";
      content: string;
      sources?: SourceItem[];
      sourcesRole?: "evidence" | "nearby" | "entry";
      showContact?: boolean;
    };

const GREETING =
  "森木さんのnoteやスライド、これまでの講演・研修の記録をたどりながらお話しできますよ。気になっていることを、短く聞かせてもらえますか。";

const SAMPLES = [
  "教務課でまず何から始めればいい？",
  "大学のAIガバナンスをどう設計すればいい？",
  "AI時代に大学が必要な理由って？",
  "北海道大学や龍谷大学では何を話した？",
  "複数のエージェントに仕事を分担させたい",
  "プロンプト集はどこで見られる？",
];

const SOURCE_LABELS: Record<string, string> = {
  evidence: "もとにした記録",
  nearby: "近い記録",
  entry: "入口",
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function safeHref(url: string): string | null {
  if (url.startsWith("#")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function TsunaguWidgetBody() {
  const [open, setOpen] = React.useState(false);
  const [entries, setEntries] = React.useState<ChatEntry[]>([]);
  const [history, setHistory] = React.useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [input, setInput] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [swayTick, setSwayTick] = React.useState(0);
  const [labOpen, setLabOpen] = React.useState(false);
  const [lastResult, setLastResult] = React.useState<AskResponse | null>(null);

  const debugEnabled = React.useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).has("tsunagu-debug");
    } catch {
      return false;
    }
  }, []);

  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const launcherRef = React.useRef<HTMLButtonElement>(null);

  const hasConversation = entries.length > 0;

  const scrollToBottom = React.useCallback(() => {
    requestAnimationFrame(() => {
      const viewport = scrollWrapRef.current?.querySelector(
        "[data-radix-scroll-area-viewport]"
      ) as HTMLDivElement | null;
      if (viewport) {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
      }
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => launcherRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const id = requestAnimationFrame(() => textareaRef.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cancelAnimationFrame(id);
    };
  }, [open]);

  const handleClose = () => {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  const handleReset = () => {
    setEntries([]);
    setHistory([]);
    setLastResult(null);
    setInput("");
    textareaRef.current?.focus();
  };

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || pending) return;

    setPending(true);
    setSwayTick(n => n + 1);
    setInput("");
    const userId = `u-${Date.now()}`;
    setEntries(prev => [...prev, { id: userId, role: "user", content: q }]);
    scrollToBottom();

    try {
      const res = await fetch(TSUNAGU_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          history: history.slice(-6),
        }),
      });
      const data = (await res.json()) as AskResponse;
      if (!res.ok) {
        setEntries(prev => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content:
              data.error?.message ?? "うまく受け取れなかったみたいです。",
          },
        ]);
        return;
      }

      setLastResult(data);
      const showContact =
        data.status === "no-match" || /依頼|相談|登壇|問い合わせ/.test(q);
      setEntries(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          sources: data.sources,
          sourcesRole: data.sourcesRole,
          showContact,
        },
      ]);
      setHistory(prev => [
        ...prev,
        { role: "user", content: q },
        { role: "assistant", content: data.answer },
      ]);
    } catch {
      setEntries(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "いまうまく記録をたどれませんでした。少し間をおいてから話しかけてみてください。",
        },
      ]);
    } finally {
      setPending(false);
      scrollToBottom();
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void ask(input);
    }
  };

  const handleContactJump = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("contact");
    if (target) {
      e.preventDefault();
      setOpen(false);
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-50 font-sans text-foreground"
        aria-label="つなぐさん案内ウィジェット"
      >
        <AnimatePresence mode="wait" initial={false}>
          {!open ? (
            <motion.div
              key="launcher"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="group relative flex items-center"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none mr-2.5 hidden sm:inline-flex items-center rounded-full border border-border/80 bg-card/95 px-3 py-1 text-xs text-foreground/85 shadow-sm opacity-0 translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0"
              >
                つなぐと話す
              </span>
              <Button
                ref={launcherRef}
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => setOpen(true)}
                aria-expanded={false}
                aria-label="つなぐと話す"
                className="size-[52px] rounded-2xl border-border bg-card shadow-[0_6px_22px_-6px_rgba(23,27,24,0.18),0_1px_3px_rgba(23,27,24,0.06)] hover:border-foreground/25 hover:bg-card hover:-translate-y-0.5 transition-all duration-150"
              >
                <img
                  src="/redesign/tsunagu-dot-light.svg"
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 select-none"
                />
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE }}
              style={{ transformOrigin: "bottom right" }}
            >
              <Card
                role="dialog"
                aria-label="つなぐとの対話"
                className="w-[min(416px,calc(100vw-24px))] h-[min(620px,calc(100svh-44px))] gap-0 py-0 overflow-hidden border-border/90 bg-card shadow-[0_24px_60px_-18px_rgba(23,27,24,0.22),0_2px_8px_rgba(23,27,24,0.06)] rounded-2xl flex flex-col"
              >
                <header className="flex items-center justify-between px-4 h-12 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSwayTick(n => n + 1)}
                    className="inline-flex items-center gap-2 rounded-lg py-1 pr-2 -ml-1 hover:bg-secondary/70 transition-colors"
                    aria-label="つなぐ"
                  >
                    <motion.img
                      key={swayTick}
                      src="/redesign/tsunagu-dot-light.svg"
                      alt=""
                      width={22}
                      height={22}
                      initial={swayTick > 0 ? { rotate: 0 } : false}
                      animate={
                        swayTick > 0
                          ? { rotate: [0, -6, 0], y: [0, -1, 0] }
                          : undefined
                      }
                      transition={{ duration: 0.2, ease: EASE }}
                      className="size-[22px] select-none"
                    />
                    <span className="text-[14px] font-semibold tracking-[-0.01em] text-foreground">
                      つなぐ
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5">
                    {hasConversation && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={handleReset}
                        title="はじめから"
                        aria-label="はじめから"
                        className="size-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                      >
                        <RotateCcw className="size-3.5" />
                      </Button>
                    )}
                    {debugEnabled && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setLabOpen(v => !v)}
                        title="検証情報"
                        aria-label="検証情報"
                        aria-expanded={labOpen}
                        className={cn(
                          "size-8 rounded-full text-muted-foreground/70 hover:text-foreground hover:bg-secondary/80",
                          labOpen && "bg-secondary text-foreground"
                        )}
                      >
                        <SlidersHorizontal className="size-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={handleClose}
                      title="閉じる"
                      aria-label="閉じる"
                      className="size-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </header>

                {debugEnabled && (
                  <Collapsible open={labOpen} onOpenChange={setLabOpen}>
                    <CollapsibleContent className="border-y border-border/70 bg-secondary/50 px-4 py-2 text-[11px] text-muted-foreground shrink-0">
                      {lastResult?.usage ? (
                        <p className="tabular-nums text-foreground/80">
                          {lastResult.mode} ·{" "}
                          {lastResult.usage.neurons.toFixed(2)} Neurons（
                          {lastResult.usage.promptTokens}+
                          {lastResult.usage.completionTokens} tok）· 1日約
                          {lastResult.usage.answersPerDay ?? "—"}回
                        </p>
                      ) : (
                        <p>話しかけると実測 Neurons がここに表示されます。</p>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                )}

                <div
                  ref={scrollWrapRef}
                  className="flex-1 min-h-0 overflow-hidden"
                >
                  <ScrollArea className="h-full">
                    {!hasConversation ? (
                      <div className="flex min-h-full flex-col justify-between px-5 pt-6 pb-4">
                        <div className="flex flex-col items-start gap-4">
                          <img
                            src="/redesign/tsunagu.webp"
                            alt="木の丸いすに座るつなぐさん"
                            width={74}
                            height={99}
                            className="h-[92px] w-auto select-none"
                          />
                          <div className="space-y-1.5">
                            <p className="text-[15px] font-medium tracking-[-0.01em] text-foreground">
                              こんにちは、つなぐです。
                            </p>
                            <p className="text-[13.5px] leading-[1.8] text-muted-foreground">
                              {GREETING}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 space-y-1.5">
                          <p className="text-[11px] tracking-[0.04em] text-muted-foreground/80 mb-2">
                            たとえばこんなこと
                          </p>
                          <div className="flex flex-col divide-y divide-border/50 border-t border-border/50">
                            {SAMPLES.map(q => (
                              <button
                                key={q}
                                type="button"
                                disabled={pending}
                                onClick={() => void ask(q)}
                                className="group flex items-center justify-between gap-2 py-2 text-left text-[13px] text-foreground/85 hover:text-primary transition-colors disabled:opacity-50"
                              >
                                <span className="leading-snug">{q}</span>
                                <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/50 group-hover:text-primary transition-colors" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="flex flex-col gap-5 px-5 pt-2 pb-5"
                        aria-live="polite"
                      >
                        {entries.map(entry =>
                          entry.role === "user" ? (
                            <div key={entry.id} className="flex justify-end">
                              <div className="max-w-[82%] rounded-[18px] rounded-br-[4px] bg-secondary px-4 py-2 text-[14px] leading-[1.7] text-foreground whitespace-pre-wrap break-words">
                                {entry.content}
                              </div>
                            </div>
                          ) : (
                            <div key={entry.id} className="space-y-3">
                              <div className="flex items-start gap-2.5">
                                <img
                                  src="/redesign/tsunagu-dot-light.svg"
                                  alt=""
                                  width={18}
                                  height={18}
                                  className="mt-1 size-[18px] shrink-0 select-none opacity-90"
                                />
                                <div className="min-w-0 flex-1 space-y-3">
                                  <p className="text-[14.5px] leading-[1.85] text-foreground whitespace-pre-wrap break-words">
                                    {entry.content}
                                  </p>

                                  {entry.sources &&
                                    entry.sources.length > 0 && (
                                      <div className="space-y-1.5 pt-0.5">
                                        <p className="text-[11px] text-muted-foreground/85">
                                          {SOURCE_LABELS[
                                            entry.sourcesRole ?? "nearby"
                                          ] ?? "近い記録"}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                          {entry.sources.map(src => {
                                            const href = safeHref(src.url);
                                            const content = (
                                              <>
                                                <span className="size-1.5 rounded-full bg-primary/70 shrink-0" />
                                                <span className="text-muted-foreground shrink-0">
                                                  {src.label}
                                                </span>
                                                <span className="truncate max-w-[210px] text-foreground/90 font-medium">
                                                  {src.title}
                                                </span>
                                                <ArrowUpRight className="size-3 shrink-0 text-muted-foreground/70" />
                                              </>
                                            );
                                            return href ? (
                                              <a
                                                key={src.id}
                                                href={href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title={
                                                  src.date
                                                    ? `${src.title}（${src.date}）`
                                                    : src.title
                                                }
                                                className="inline-flex items-center gap-1.5 max-w-full rounded-full border border-border/80 bg-secondary/45 px-2.5 py-1 text-[11.5px] leading-none hover:border-primary/45 hover:bg-accent/60 transition-colors"
                                              >
                                                {content}
                                              </a>
                                            ) : (
                                              <span
                                                key={src.id}
                                                className="inline-flex items-center gap-1.5 max-w-full rounded-full border border-border/80 bg-secondary/45 px-2.5 py-1 text-[11.5px] leading-none"
                                              >
                                                {content}
                                              </span>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                  {entry.showContact && (
                                    <a
                                      href="/#contact"
                                      onClick={handleContactJump}
                                      className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline underline-offset-4"
                                    >
                                      <span>森木さんへの問い合わせ先を見る</span>
                                      <ArrowUpRight className="size-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        )}

                        {pending && (
                          <div className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin text-primary/70" />
                            <span>記録をたどっています…</span>
                          </div>
                        )}
                      </div>
                    )}
                  </ScrollArea>
                </div>

                <div className="px-3.5 pb-3.5 pt-2 shrink-0 bg-gradient-to-t from-card via-card to-transparent">
                  <form
                    onSubmit={handleSubmit}
                    className="flex items-end gap-2 rounded-[22px] border border-input/90 bg-background pl-3.5 pr-1.5 py-1.5 shadow-[0_2px_10px_-4px_rgba(23,27,24,0.09)] focus-within:border-primary/55 transition-colors"
                  >
                    <Textarea
                      ref={textareaRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      maxLength={400}
                      rows={1}
                      disabled={pending}
                      placeholder="つなぐに話しかける"
                      aria-label="つなぐへの話しかけ"
                      className="min-h-8 max-h-24 flex-1 resize-none border-0 bg-transparent px-0.5 py-1.5 text-[14px] leading-snug shadow-none focus-visible:ring-0 focus-visible:border-0 placeholder:text-muted-foreground/75"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={!input.trim() || pending}
                      aria-label="送信"
                      className={cn(
                        "size-8 shrink-0 rounded-full transition-colors",
                        input.trim() && !pending
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "bg-secondary text-muted-foreground/60 hover:bg-secondary"
                      )}
                    >
                      {pending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ArrowUp className="size-4 stroke-[2.2]" />
                      )}
                    </Button>
                  </form>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export function TsunaguDock() {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [mountNode, setMountNode] = React.useState<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    let style = shadow.querySelector("style[data-tsunagu-style]");
    if (!style) {
      style = document.createElement("style");
      style.setAttribute("data-tsunagu-style", "true");
      style.textContent = widgetCss;
      shadow.appendChild(style);
    }
    let container = shadow.querySelector(
      "div[data-tsunagu-root]"
    ) as HTMLDivElement | null;
    if (!container) {
      container = document.createElement("div");
      container.setAttribute("data-tsunagu-root", "true");
      shadow.appendChild(container);
    }
    setMountNode(container);
  }, []);

  return (
    <div ref={hostRef} id="tsunagu-widget-host">
      {mountNode ? createPortal(<TsunaguWidgetBody />, mountNode) : null}
    </div>
  );
}
