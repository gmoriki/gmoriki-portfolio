export const esc = value =>
  String(value ?? "").replace(
    /[&<>"']/g,
    ch =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[ch]
  );

export const stripHeaderControl = value =>
  String(value ?? "")
    .replace(/[\r\n\0]+/g, " ")
    .trim();

export const categoryLabels = {
  training: "講演・教職員研修",
  governance: "AIガバナンス・ガイドライン",
  advisory: "アドバイザリー・継続支援",
  other: "執筆・取材・その他",
};

export function inquiryNotificationEmail({
  id,
  receivedAt,
  category,
  name,
  organization,
  email,
  schedule,
  message,
}) {
  const categoryLabel = categoryLabels[category] || "";
  const safeOrg = stripHeaderControl(organization).slice(0, 60);
  const safeName = stripHeaderControl(name).slice(0, 40);
  const sender = [safeOrg, safeName].filter(Boolean).join(" ");
  const subject = `【gmoriki.com 相談受付】${categoryLabel ? categoryLabel + "｜" : ""}${sender}様`;

  const text = [
    "gmoriki.com の相談フォームから新しいご連絡が届きました。",
    "このメールへそのまま返信すると、ご担当者様のアドレス（Reply-To）宛に届きます。",
    "",
    `受付番号：${id}`,
    `受信日時：${receivedAt}`,
    ...(categoryLabel ? [`ご相談種別：${categoryLabel}`] : []),
    `お名前：${name}`,
    ...(organization ? [`ご所属：${organization}`] : []),
    `連絡先メール：${email}`,
    ...(schedule ? [`ご希望の時期・形式：${schedule}`] : []),
    "",
    "── ご相談内容 ──",
    message,
    "",
    "──",
    "受付基盤：gmoriki-contact（AWS 東京リージョン・90日自動削除）",
  ].join("\n");

  const html = `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<body style="margin:0;padding:0;background:#f2f5f1;color:#171b18;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Yu Gothic',sans-serif;line-height:1.85">
  <div style="max-width:580px;margin:0 auto;padding:48px 36px 56px;background:#fcfcfa;border-top:4px solid #165940">
    <div style="padding-bottom:20px;margin-bottom:32px;border-bottom:1px solid #c2cfc5;display:flex;justify-content:space-between;align-items:baseline;gap:12px">
      <strong style="color:#165940;font-size:16px;letter-spacing:-0.02em">gmoriki.com</strong>
      <span style="color:#55655a;font-size:13px">相談フォーム受付通知</span>
    </div>
    <h1 style="margin:0 0 24px;font-size:20px;line-height:1.5;font-weight:600;color:#171b18">${categoryLabel ? esc(categoryLabel) + "の" : ""}ご相談</h1>
    <p style="margin:0 0 28px;font-size:14px;color:#404e45">このメールに返信すると、<strong>${esc(email)}</strong> 宛ての返信になります。</p>
    <table role="presentation" style="width:100%;border-collapse:collapse;border-bottom:1px solid #d7e0d9;margin:0 0 36px;font-size:15px">
      <tr>
        <td style="padding:12px 16px 12px 0;border-top:1px solid #d7e0d9;color:#55655a;width:140px;vertical-align:top">お名前</td>
        <td style="padding:12px 0;border-top:1px solid #d7e0d9;color:#171b18;font-weight:500">${esc(name)}</td>
      </tr>
      ${
        organization
          ? `<tr>
        <td style="padding:12px 16px 12px 0;border-top:1px solid #d7e0d9;color:#55655a;vertical-align:top">ご所属</td>
        <td style="padding:12px 0;border-top:1px solid #d7e0d9;color:#171b18;font-weight:500">${esc(organization)}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:12px 16px 12px 0;border-top:1px solid #d7e0d9;color:#55655a;vertical-align:top">メール</td>
        <td style="padding:12px 0;border-top:1px solid #d7e0d9;color:#165940"><a href="mailto:${esc(email)}" style="color:#165940">${esc(email)}</a></td>
      </tr>
      ${
        schedule
          ? `<tr>
        <td style="padding:12px 16px 12px 0;border-top:1px solid #d7e0d9;border-bottom:1px solid #d7e0d9;color:#55655a;vertical-align:top">時期・形式</td>
        <td style="padding:12px 0;border-top:1px solid #d7e0d9;border-bottom:1px solid #d7e0d9;color:#171b18">${esc(schedule)}</td>
      </tr>`
          : ""
      }
    </table>
    <h2 style="margin:0 0 14px;font-size:15px;color:#55655a;font-weight:600">ご相談内容</h2>
    <div style="padding:20px 22px;background:#f2f5f1;border:1px solid #c2cfc5;border-radius:8px;white-space:pre-wrap;font-size:15px;line-height:1.9;color:#171b18">${esc(message)}</div>
    <p style="margin:36px 0 0;padding-top:18px;border-top:1px solid #d7e0d9;font-size:12px;color:#55655a">
      受付番号：${esc(id)} ／ 受信：${esc(receivedAt)}<br>
      保管：東京リージョン DynamoDB（90日後に自動削除）
    </p>
  </div>
</body>
</html>`;

  return { subject, text, html };
}
