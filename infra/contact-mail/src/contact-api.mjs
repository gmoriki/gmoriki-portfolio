import { createHash, randomBytes } from "node:crypto";
import {
  categoryLabels,
  inquiryNotificationEmail,
  stripHeaderControl,
} from "./templates.mjs";

const ALLOWED_KEYS = new Set([
  "category",
  "name",
  "organization",
  "email",
  "schedule",
  "message",
  "agree",
  "website",
  "cf-turnstile-response",
]);

const EMAIL_RE = /^[a-z0-9_%+.-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const DAY_SECONDS = 86400;

export const hashIp = ip =>
  createHash("sha256")
    .update(String(ip || "unknown"))
    .digest("hex")
    .slice(0, 32);

function corsHeaders(origin, allowedOrigins) {
  const matched =
    origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    "Access-Control-Allow-Origin": matched,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

function jsonResponse(statusCode, payload, origin, allowedOrigins) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
      ...corsHeaders(origin, allowedOrigins),
    },
    body: JSON.stringify(payload),
  };
}

export async function handleContactRequest(event, services) {
  const method = event.requestContext?.http?.method || event.method || "POST";
  const sourceIp =
    event.requestContext?.http?.sourceIp || event.sourceIp || "0.0.0.0";
  const headers = Object.fromEntries(
    Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
  );
  const origin = headers.origin || "";
  const allowedOrigins = services.allowedOrigins || ["https://gmoriki.com"];

  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: corsHeaders(origin, allowedOrigins),
      body: "",
    };
  }

  if (method !== "POST") {
    return jsonResponse(
      405,
      { ok: false, error: "POST メソッドのみ受け付けます。" },
      origin,
      allowedOrigins
    );
  }

  if (!allowedOrigins.includes(origin)) {
    return jsonResponse(
      403,
      { ok: false, error: "許可されていない送信元です。" },
      origin,
      allowedOrigins
    );
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : String(event.body || "");

  if (!rawBody || Buffer.byteLength(rawBody, "utf8") > 16384) {
    return jsonResponse(
      400,
      { ok: false, error: "送信データのサイズが大きすぎます。" },
      origin,
      allowedOrigins
    );
  }

  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    return jsonResponse(
      400,
      { ok: false, error: "送信形式を確認してください。" },
      origin,
      allowedOrigins
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return jsonResponse(
      400,
      { ok: false, error: "入力内容を確認してください。" },
      origin,
      allowedOrigins
    );
  }

  for (const key of Object.keys(data)) {
    if (!ALLOWED_KEYS.has(key) || typeof data[key] !== "string") {
      return jsonResponse(
        400,
        { ok: false, error: "不正な項目が含まれています。" },
        origin,
        allowedOrigins
      );
    }
  }

  // Honeypot triggered: reject quietly without invoking SES or Turnstile.
  if (data.website && data.website.trim() !== "") {
    return jsonResponse(
      400,
      { ok: false, error: "送信を完了できませんでした。" },
      origin,
      allowedOrigins
    );
  }

  const category = data.category || "";
  const name = stripHeaderControl(data.name);
  const organization = stripHeaderControl(data.organization);
  const email = stripHeaderControl(data.email).toLowerCase();
  const schedule = stripHeaderControl(data.schedule || "");
  const message = String(data.message || "").trim();
  const agree = data.agree;

  if (
    (category && !Object.hasOwn(categoryLabels, category)) ||
    !name ||
    name.length > 80 ||
    organization.length > 120 ||
    !email ||
    email.length > 254 ||
    email.startsWith(".") ||
    /\.\.|\.@/.test(email) ||
    !EMAIL_RE.test(email) ||
    schedule.length > 120 ||
    !message ||
    message.length > 3000 ||
    (agree !== undefined && agree !== "yes")
  ) {
    return jsonResponse(
      400,
      {
        ok: false,
        error: "お名前、メールアドレス、ご相談内容をご確認ください。",
      },
      origin,
      allowedOrigins
    );
  }

  const nowEpoch = services.now();
  const rateKey = `rate#${hashIp(sourceIp)}#${Math.floor(nowEpoch / 3600)}`;
  const maxPerHour = services.maxPerHour ?? 10;
  const withinLimit = await services.checkRateLimit(
    rateKey,
    maxPerHour,
    nowEpoch + 3600
  );
  if (!withinLimit) {
    return jsonResponse(
      429,
      {
        ok: false,
        error:
          "短時間に多くの送信がありました。しばらく時間をおいてお試しいただくか、info@gmoriki.com へメールでお送りください。",
      },
      origin,
      allowedOrigins
    );
  }

  const turnstileOk = await services.verifyTurnstile(
    data["cf-turnstile-response"] || "",
    sourceIp
  );
  if (!turnstileOk) {
    return jsonResponse(
      400,
      {
        ok: false,
        error:
          "不正送信防止の確認を通過できませんでした。画面を更新して再度お試しいただくか、メールソフトからお送りください。",
      },
      origin,
      allowedOrigins
    );
  }

  const id = `inq_${nowEpoch}_${randomBytes(6).toString("hex")}`;
  const receivedAt = new Date(nowEpoch * 1000).toISOString();
  const ttl = nowEpoch + 90 * DAY_SECONDS;

  const record = {
    pk: `inquiry#${id}`,
    id,
    receivedAt,
    category,
    name,
    organization,
    email,
    schedule,
    message,
    ttl,
  };

  await services.saveInquiry(record);
  const notification = inquiryNotificationEmail(record);
  await services.sendMail({
    replyTo: email,
    subject: notification.subject,
    text: notification.text,
    html: notification.html,
  });

  return jsonResponse(
    200,
    { ok: true, id, trial: Boolean(services.localTrial) },
    origin,
    allowedOrigins
  );
}
