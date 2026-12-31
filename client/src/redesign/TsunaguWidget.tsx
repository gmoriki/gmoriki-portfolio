import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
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

  const scrollBodyRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const launcherRef = React.useRef<HTMLButtonElement>(null);
  const restoreLauncherFocusRef = React.useRef(false);

  const hasConversation = entries.length > 0;

  const scrollToBottom = React.useCallback(() => {
    requestAnimationFrame(() => {
      const viewport = scrollBodyRef.current;
      if (viewport) {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
      }
    });
  }, []);

  React.useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => textareaRef.current?.focus());
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          restoreLauncherFocusRef.current = true;
          setOpen(false);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        cancelAnimationFrame(id);
      };
    }

    if (restoreLauncherFocusRef.current) {
      restoreLauncherFocusRef.current = false;
      const id = requestAnimationFrame(() => launcherRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  const handleClose = () => {
    restoreLauncherFocusRef.current = true;
    setOpen(false);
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
    if (e.key !== "Escape") {
      e.stopPropagation();
    }
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void ask(input);
    }
  };

  const handleContactJump = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("contact");
    if (target) {
      e.preventDefault();
      restoreLauncherFocusRef.current = false;
      setOpen(false);
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="tw-dock" aria-label="つなぐさん案内ウィジェット">
        <AnimatePresence initial={false}>
          {!open ? (
            <motion.div
              key="launcher"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.14, ease: EASE }}
              className="tw-launcher-wrap"
            >
              <span aria-hidden="true" className="tw-launcher-hint">
                つなぐと話す
              </span>
              <button
                ref={launcherRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={false}
                aria-label="つなぐと話す"
                className="tw-launcher"
              >
                <img
                  src="/redesign/tsunagu-dot-light.svg"
                  alt=""
                  width={32}
                  height={32}
                  className="tw-launcher-icon"
                />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="tw-panel-motion"
            >
              <section
                role="dialog"
                aria-label="つなぐとの対話"
                className="tw-panel"
              >
                <header className="tw-header">
                  <button
                    type="button"
                    onClick={() => setSwayTick(n => n + 1)}
                    className="tw-brand-btn"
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
                      className="tw-brand-icon"
                    />
                    <span className="tw-brand-name">つなぐ</span>
                  </button>

                  <div className="tw-header-actions">
                    {hasConversation && (
                      <button
                        type="button"
                        onClick={handleReset}
                        title="はじめから"
                        aria-label="はじめから"
                        className="tw-icon-btn"
                      >
                        <RotateCcw className="tw-icon-sm" />
                      </button>
                    )}
                    {debugEnabled && (
                      <button
                        type="button"
                        onClick={() => setLabOpen(v => !v)}
                        title="検証情報"
                        aria-label="検証情報"
                        aria-expanded={labOpen}
                        className={`tw-icon-btn${labOpen ? " is-active" : ""}`}
                      >
                        <SlidersHorizontal className="tw-icon-sm" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClose}
                      title="閉じる"
                      aria-label="閉じる"
                      className="tw-icon-btn"
                    >
                      <X className="tw-icon-md" />
                    </button>
                  </div>
                </header>

                {debugEnabled && labOpen && (
                  <div className="tw-debug">
                    {lastResult?.usage ? (
                      <p className="tw-tabular">
                        {lastResult.mode} ·{" "}
                        {lastResult.usage.neurons.toFixed(2)} Neurons（
                        {lastResult.usage.promptTokens}+
                        {lastResult.usage.completionTokens} tok）· 1日約
                        {lastResult.usage.answersPerDay ?? "—"}回
                      </p>
                    ) : (
                      <p>話しかけると実測 Neurons がここに表示されます。</p>
                    )}
                  </div>
                )}

                <div ref={scrollBodyRef} className="tw-body">
                  {!hasConversation ? (
                    <div className="tw-empty">
                      <div className="tw-intro">
                        <img
                          src="/redesign/tsunagu.webp"
                          alt="木の丸いすに座るつなぐさん"
                          width={74}
                          height={99}
                          className="tw-figure"
                        />
                        <div className="tw-intro-copy">
                          <p className="tw-intro-title">
                            こんにちは、つなぐです。
                          </p>
                          <p className="tw-intro-text">{GREETING}</p>
                        </div>
                      </div>

                      <div className="tw-samples">
                        <p className="tw-samples-label">たとえばこんなこと</p>
                        <div className="tw-samples-list">
                          {SAMPLES.map(q => (
                            <button
                              key={q}
                              type="button"
                              disabled={pending}
                              onClick={() => void ask(q)}
                              className="tw-sample-btn"
                            >
                              <span>{q}</span>
                              <ArrowRight
                                className="tw-sample-arrow"
                                aria-hidden="true"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="tw-thread" aria-live="polite">
                      {entries.map(entry =>
                        entry.role === "user" ? (
                          <div key={entry.id} className="tw-user-row">
                            <div className="tw-user-bubble">
                              {entry.content}
                            </div>
                          </div>
                        ) : (
                          <div key={entry.id} className="tw-assistant-row">
                            <img
                              src="/redesign/tsunagu-dot-light.svg"
                              alt=""
                              width={18}
                              height={18}
                              className="tw-assistant-icon"
                            />
                            <div className="tw-assistant-body">
                              <p className="tw-assistant-text">
                                {entry.content}
                              </p>

                              {entry.sources && entry.sources.length > 0 && (
                                <div className="tw-sources">
                                  <p className="tw-sources-label">
                                    {SOURCE_LABELS[
                                      entry.sourcesRole ?? "nearby"
                                    ] ?? "近い記録"}
                                  </p>
                                  <div className="tw-sources-list">
                                    {entry.sources.map(src => {
                                      const href = safeHref(src.url);
                                      const content = (
                                        <>
                                          <span
                                            className="tw-source-dot"
                                            aria-hidden="true"
                                          />
                                          <span className="tw-source-kind">
                                            {src.label}
                                          </span>
                                          <span className="tw-source-title">
                                            {src.title}
                                          </span>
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
                                          className="tw-source-chip"
                                        >
                                          {content}
                                        </a>
                                      ) : (
                                        <span
                                          key={src.id}
                                          className="tw-source-chip"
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
                                  className="tw-contact-link"
                                >
                                  <span>森木さんへの問い合わせ先を見る</span>
                                  <ArrowRight
                                    className="tw-contact-arrow"
                                    aria-hidden="true"
                                  />
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      )}

                      {pending && (
                        <div className="tw-pending">
                          <Loader2 className="tw-spin" aria-hidden="true" />
                          <span>記録をたどっています…</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="tw-composer-wrap">
                  <form onSubmit={handleSubmit} className="tw-composer">
                    <textarea
                      ref={textareaRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      maxLength={400}
                      rows={1}
                      disabled={pending}
                      placeholder="つなぐに話しかける"
                      aria-label="つなぐへの話しかけ"
                      className="tw-input"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || pending}
                      aria-label="送信"
                      className={`tw-send${input.trim() && !pending ? " is-ready" : ""}`}
                    >
                      {pending ? (
                        <Loader2 className="tw-spin-sm" aria-hidden="true" />
                      ) : (
                        <ArrowUp className="tw-send-icon" aria-hidden="true" />
                      )}
                    </button>
                  </form>
                </div>
              </section>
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
