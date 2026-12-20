# gmoriki.com 相談フォーム受付基盤（AWS 東京リージョン）

公開サイト（`https://gmoriki.com`／GitHub Pages）は完全静的なまま維持し、相談フォームの送信データや個人情報を公開リポジトリ・公開CIへ一切通さないための独立した非公開受付スタック（`ap-northeast-1`）です。

## 構成と安全境界

1. **公開サイトとの分離**：フォーム送信（`POST /contact`）のみを受け付け、`Origin: https://gmoriki.com` 完全一致・16KB上限・項目ホワイトリスト・CR/LFヘッダー混入除去を適用します。
2. **ボット・濫用対策**：フォーム操作時のみ遅延読込する Cloudflare Turnstile（`siteverify`、秘密鍵は SSM `SecureString`）＋ハニーポット＋IP単位の時間あたり10件レート制限を組み合わせます。
3. **最小保管と即時通知**：東京リージョンの暗号化 DynamoDB に保存（**90日後に TTL で自動削除**）し、Amazon SES 東京から `info@gmoriki.com` 宛に `Reply-To` 付きで即時通知メールを届けます（Gmail 上でそのまま返信可能）。外部 LLM への自動転送は行いません。
4. **フォールバック保証**：受付基盤の未配備時や学内ネットワーク制限時でも、画面上の「メールソフトで開く」「文面をコピー」および `info@gmoriki.com` から入力内容を失わずに送信できます。

## ローカル単体テスト

AWS 認証不要で検証できます。

```sh
node --test infra/contact-mail/test/*.test.mjs
```

## 本番配備手順（承認後に実行）

1. Cloudflare Turnstile で `gmoriki.com` 用のウィジェットを1つ作成し、Secret Key を東京リージョンの SSM Parameter Store `/gmoriki-contact/turnstile-secret`（`SecureString`）へ保存します。
2. カスタムドメインを使う場合は東京リージョンの ACM 証明書と `contact.gmoriki.com` を用意します（`CustomDomainName` 指定時は既定の `execute-api` URL が自動で無効化されます）。
3. `infra/contact-mail/` で `sam build && sam deploy --guided --region ap-northeast-1` を実行します（`FromEmail` には東京 SES で検証済みの送信元アドレスを指定）。
4. ビルド時の環境変数 `VITE_CONTACT_ENDPOINT`（カスタムドメインの `/contact` URL）と `VITE_TURNSTILE_SITE_KEY` を設定して `pnpm run build:client` をビルドします。
