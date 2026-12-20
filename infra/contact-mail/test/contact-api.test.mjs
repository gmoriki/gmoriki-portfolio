import test from "node:test";
import assert from "node:assert/strict";
import { handleContactRequest } from "../src/contact-api.mjs";

function makeMockServices(overrides = {}) {
  const counts = new Map();
  const saved = [];
  const mails = [];
  return {
    saved,
    mails,
    services: {
      now: () => 1797750000,
      allowedOrigins: ["https://gmoriki.com"],
      maxPerHour: 3,
      localTrial: false,
      async checkRateLimit(key, max) {
        const next = (counts.get(key) || 0) + 1;
        if (next > max) return false;
        counts.set(key, next);
        return true;
      },
      async verifyTurnstile(token) {
        return token === "valid-turnstile-token";
      },
      async saveInquiry(record) {
        saved.push(record);
      },
      async sendMail(mail) {
        mails.push(mail);
      },
      ...overrides,
    },
  };
}

function makeEvent(body, headers = { origin: "https://gmoriki.com" }) {
  return {
    requestContext: { http: { method: "POST", sourceIp: "203.0.113.10" } },
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
}

test("accepts valid inquiry, sets 90-day TTL, and sanitizes CR/LF from headers", async () => {
  const { services, saved, mails } = makeMockServices();
  const res = await handleContactRequest(
    makeEvent({
      category: "governance",
      name: "森木\r\nテスト",
      organization: "〇〇大学\n企画課",
      email: "staff@example.ac.jp",
      schedule: "2027年2月頃・オンライン",
      message: "ガイドライン改定に向けた執行部向け研修を相談したいです。",
      agree: "yes",
      website: "",
      "cf-turnstile-response": "valid-turnstile-token",
    }),
    services
  );

  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.ok, true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].ttl, 1797750000 + 90 * 86400);
  assert.ok(!saved[0].name.includes("\n"));
  assert.equal(mails.length, 1);
  assert.equal(mails[0].replyTo, "staff@example.ac.jp");
  assert.ok(!mails[0].subject.includes("\r"));
  assert.ok(!mails[0].subject.includes("\n"));
});

test("rejects honeypot submissions without sending email", async () => {
  const { services, mails } = makeMockServices();
  const res = await handleContactRequest(
    makeEvent({
      category: "training",
      name: "Bot",
      organization: "Spam Corp",
      email: "bot@example.com",
      schedule: "",
      message: "Hello",
      agree: "yes",
      website: "https://spam.example",
      "cf-turnstile-response": "valid-turnstile-token",
    }),
    services
  );
  assert.equal(res.statusCode, 400);
  assert.equal(mails.length, 0);
});

test("rejects invalid Turnstile token and disallowed Origin", async () => {
  const { services, mails } = makeMockServices();
  const badOrigin = await handleContactRequest(
    makeEvent(
      {
        category: "training",
        name: "担当者",
        organization: "大学",
        email: "user@example.ac.jp",
        message: "相談",
        agree: "yes",
        "cf-turnstile-response": "valid-turnstile-token",
      },
      { origin: "https://evil.example" }
    ),
    services
  );
  assert.equal(badOrigin.statusCode, 403);

  const badTurnstile = await handleContactRequest(
    makeEvent({
      category: "training",
      name: "担当者",
      organization: "大学",
      email: "user@example.ac.jp",
      message: "相談",
      agree: "yes",
      "cf-turnstile-response": "bad-token",
    }),
    services
  );
  assert.equal(badTurnstile.statusCode, 400);
  assert.equal(mails.length, 0);
});

test("enforces hourly IP rate limit (429)", async () => {
  const { services } = makeMockServices();
  const payload = {
    category: "training",
    name: "担当者",
    organization: "大学",
    email: "user@example.ac.jp",
    message: "相談です。",
    agree: "yes",
    "cf-turnstile-response": "valid-turnstile-token",
  };
  for (let i = 0; i < 3; i++) {
    const r = await handleContactRequest(makeEvent(payload), services);
    assert.equal(r.statusCode, 200);
  }
  const limited = await handleContactRequest(makeEvent(payload), services);
  assert.equal(limited.statusCode, 429);
});

const minimal = {
  name: "担当者",
  email: "staff@example.ac.jp",
  message: "ご相談です。",
  "cf-turnstile-response": "valid-turnstile-token",
};

test("accepts the three required fields without inventing a category or organization", async () => {
  const { services, saved, mails } = makeMockServices();
  const response = await handleContactRequest(makeEvent(minimal), services);
  assert.equal(response.statusCode, 200);
  assert.equal(saved[0].ttl, services.now() + 90 * 86400);
  assert.equal(mails[0].replyTo, minimal.email);
  assert.equal(mails[0].subject, "【gmoriki.com 相談受付】担当者様");
  for (const body of [mails[0].text, mails[0].html]) {
    assert.doesNotMatch(body, /講演・教職員研修|ご所属|時期・形式|ご相談種別/);
    assert.ok(body.includes(minimal.message));
  }
});

test("accepts an optional organization and escapes it in HTML", async () => {
  const { services, mails } = makeMockServices();
  const body = { ...minimal, organization: "大学<図書館>" };
  assert.equal(
    (await handleContactRequest(makeEvent(body), services)).statusCode,
    200
  );
  assert.match(mails[0].html, /大学&lt;図書館&gt;/);
});

test("rejects missing required fields, invalid legacy input and missing origin before saving", async () => {
  const { services, saved, mails } = makeMockServices();
  for (const patch of [
    { name: undefined },
    { message: " " },
    { email: undefined },
    { email: "a@b" },
    { message: "あ".repeat(3001) },
    { organization: "あ".repeat(121) },
    { category: "invalid" },
    { agree: "no" },
    { schedule: "あ".repeat(121) },
  ]) {
    const result = await handleContactRequest(
      makeEvent({ ...minimal, ...patch }),
      services
    );
    assert.equal(result.statusCode, 400);
  }
  assert.equal(
    (await handleContactRequest(makeEvent(minimal, {}), services)).statusCode,
    403
  );
  assert.equal(saved.length, 0);
  assert.equal(mails.length, 0);
});
