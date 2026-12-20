import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { contactAvailability } from "./site";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          size?: "normal" | "flexible" | "compact";
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId?: string) => void;
    };
  }
}

const configuredEndpoint = (
  import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined
)?.trim();
const turnstileSiteKey = (
  import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
)?.trim();

function isLocalPreviewHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return (
    host === "127.0.0.1" ||
    host === "localhost" ||
    host === "mac-studio" ||
    host.endsWith(".ts.net")
  );
}

function resolveEndpoint(): string | null {
  if (isLocalPreviewHost()) return "/__local_contact__";
  if (configuredEndpoint) return configuredEndpoint;
  return null;
}

const fields = [
  { name: "name", label: "お名前", autoComplete: "name", limit: 80 },
  {
    name: "organization",
    label: "ご所属",
    autoComplete: "organization",
    limit: 120,
  },
  { name: "email", label: "メールアドレス", autoComplete: "email", limit: 254 },
  { name: "message", label: "ご相談内容", limit: 3000 },
] as const;

type Field = (typeof fields)[number]["name"];
type Inquiry = Record<Field, string>;

function mailto(values: Inquiry) {
  const body = [
    values.name.trim(),
    values.organization.trim(),
    values.email.trim(),
    "",
    values.message.trim(),
  ].join("\r\n");
  return `mailto:info@gmoriki.com?subject=${encodeURIComponent("ご相談")}&body=${encodeURIComponent(body)}`;
}

export function ContactSection() {
  const formId = useId();
  const endpoint = resolveEndpoint();
  const [values, setValues] = useState<Inquiry>({
    name: "",
    organization: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState<Partial<Inquiry>>({});
  const [interacted, setInteracted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "submitting" | "error" | "sent" | "trial"
  >("idle");
  const [notice, setNotice] = useState("");
  const turnstileBox = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const receipt = useRef<HTMLDivElement>(null);
  const useTurnstile = Boolean(turnstileSiteKey) && !isLocalPreviewHost();
  const sent = status === "sent" || status === "trial";
  const busy = status === "submitting";

  useEffect(() => {
    if (sent) receipt.current?.focus();
  }, [sent]);

  // Lazy-load Cloudflare Turnstile strictly upon form interaction (zero external load at rest).
  useEffect(() => {
    if (!interacted || !useTurnstile || !turnstileBox.current || sent)
      return;
    let cancelled = false;

    function onFailure() {
      if (cancelled) return;
      setTurnstileToken("");
      setVerificationFailed(true);
    }

    function mountWidget() {
      if (
        cancelled ||
        !window.turnstile ||
        !turnstileBox.current ||
        widgetIdRef.current
      )
        return;
      widgetIdRef.current = window.turnstile.render(turnstileBox.current, {
        sitekey: turnstileSiteKey!,
        theme: "light",
        size: window.innerWidth < 360 ? "compact" : "flexible",
        callback: token => {
          setTurnstileToken(token);
          setNotice("");
          setVerificationFailed(false);
        },
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": onFailure,
      });
    }

    if (window.turnstile) {
      mountWidget();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-turnstile-script="1"]'
      );
      if (existing) {
        existing.addEventListener("load", mountWidget, { once: true });
        existing.addEventListener("error", onFailure, { once: true });
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.turnstileScript = "1";
        script.addEventListener("load", mountWidget, { once: true });
        script.addEventListener("error", onFailure, { once: true });
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [interacted, sent]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setInteracted(true);
    const form = event.currentTarget;
    const invalid: Partial<Inquiry> = {};
    if (!values.name.trim()) invalid.name = "お名前をご記入ください。";
    const email = values.email.trim();
    if (
      !/^[a-z0-9_%+.-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email) ||
      /^\.|\.\.|\.@/.test(email)
    ) {
      invalid.email = "メールアドレスをご確認ください。";
    }
    if (!values.message.trim())
      invalid.message = "ご相談内容をご記入ください。";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (!endpoint) return;
    if (useTurnstile && !turnstileToken) {
      setNotice("送信前の確認が終わってから、もう一度お試しください。");
      return;
    }

    setStatus("submitting");
    setNotice("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...values,
          website: new FormData(form).get("website"),
          "cf-turnstile-response": turnstileToken,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const payload = await response.json();
      if (response.ok && payload?.ok) {
        setStatus(payload.trial ? "trial" : "sent");
        return;
      }
      setNotice(payload?.error || "送信を完了できませんでした。");
    } catch {
      setNotice("通信できませんでした。時間をおいて再度お試しください。");
    }
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
    setTurnstileToken("");
    setStatus("error");
  }

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="contact-copy">
        <h2 id="contact-title">
          一緒に、
          <br />
          次の実践を。
        </h2>
        <p>
          大学のAI研修や人材育成、ガバナンスの相談を受け付けています。
          <br />
          企画が固まる前の段階でも構いません。
        </p>
        <p className="contact-availability">{contactAvailability}</p>
        <p className="contact-direct-mail">
          <span>メールで直接送る場合</span>
          <a className="contact-mail" href="mailto:info@gmoriki.com">
            info@gmoriki.com
          </a>
        </p>
      </div>
      {sent ? (
        <div
          className="contact-receipt"
          ref={receipt}
          tabIndex={-1}
          role="status"
        >
          <h3>ご相談を受け付けました</h3>
          <p>
            {status === "trial"
              ? "ローカル環境でのテスト受付です。実際のメールは送信されていません。"
              : "内容を確認のうえ、ご記入いただいたメールアドレスにお返事します。"}
          </p>
          <button
            type="button"
            className="contact-reset"
            onClick={() => {
              setStatus("idle");
              setValues({ ...values, message: "" });
              setNotice("");
            }}
          >
            フォームに戻る
          </button>
        </div>
      ) : (
        <form
          className="contact-form"
          noValidate
          onSubmit={handleSubmit}
          onFocus={() => setInteracted(true)}
          onPointerDown={() => setInteracted(true)}
        >
          {fields.map(field => {
            const { name, label, limit } = field;
            const id = `${formId}-${name}`;
            const props = {
              id,
              name,
              value: values[name],
              maxLength: limit,
              required: name !== "organization",
              readOnly: busy,
              "aria-invalid": Boolean(errors[name]),
              "aria-describedby": errors[name] ? id + "-error" : undefined,
              onChange(
                event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
              ) {
                setValues({ ...values, [name]: event.target.value });
                if (errors[name]) setErrors({ ...errors, [name]: undefined });
              },
            };
            return (
              <div key={name} className="contact-field">
                <label htmlFor={id}>
                  {label}
                  {name === "organization" && <small>任意</small>}
                </label>
                {name === "message" ? (
                  <textarea {...props} rows={5} />
                ) : (
                  <input
                    {...props}
                    type={name === "email" ? "email" : "text"}
                    autoComplete={field.autoComplete}
                  />
                )}
                {name === "message" && values.message.length > 2700 && (
                  <small className="contact-count">
                    残り{limit - values.message.length}字
                  </small>
                )}
                {errors[name] && (
                  <small className="contact-error" id={id + "-error"}>
                    {errors[name]}
                  </small>
                )}
              </div>
            );
          })}
          <div className="contact-honeypot" aria-hidden="true">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          {endpoint && useTurnstile && interacted && (
            <div ref={turnstileBox} />
          )}
          <div className="contact-submit">
            <p>
              送信内容は返信と日程調整にのみ使います。非公開の情報は含めないでください。
            </p>
            {endpoint && (
              <button type="submit" disabled={busy}>
                {busy ? "送信中…" : "送信する"}
              </button>
            )}
            {(notice || verificationFailed || !endpoint) && (
              <div role="status" className="contact-notice">
                <p>
                  {!endpoint
                    ? "現在、フォームから送信できません。"
                    : verificationFailed
                      ? "送信前の確認に失敗しました。"
                      : notice}
                </p>
                {(!endpoint || verificationFailed || status === "error") && (
                  <a className="contact-mail" href={mailto(values)}>
                    入力した内容でメールを作成する
                  </a>
                )}
              </div>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
