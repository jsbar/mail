<p align="center">
    <img src="doc/demo/logo.png" width="80px" />
    <h1 align="center">Cloud Mail · Hongchen Cloud Mail (Customized Edition)</h1>
    <p align="center"><strong>An all-in-one email service powered by Cloudflare Workers</strong></p>
    <p align="center">
        <a href="https://www.cloudflare.com/" target="_blank">
            <img src="https://img.shields.io/badge/Cloudflare-F38020?labelColor=F38020&amp;color=F38020&amp;logo=cloudflare&amp;logoColor=white" alt="Cloudflare" />
        </a>
        <a href="https://github.com/kxx4988/cloud-mail-hongchen/releases" target="_blank">
            <img src="https://img.shields.io/github/v/release/kxx4988/cloud-mail-hongchen?logo=github&amp;logoColor=white" alt="releases" />
        </a>
        <a href="LICENSE" target="_blank">
            <img src="https://img.shields.io/badge/license-MIT-green" />
        </a>
    </p>
    <p align="center">
        <a href="https://email.aiku.men" target="_blank">Live Demo</a> | <a href="README.md">简体中文</a> | English | <a href="README-ja.md">日本語</a>
    </p>
</p>

> **This repository is a customized fork of [maillab/cloud-mail](https://github.com/maillab/cloud-mail), based on the latest upstream release and licensed under MIT.**
> Deployment is the same as upstream; this document only describes the differences from upstream. For detailed upstream deployment instructions, see the [official documentation](https://docs.skymail.ink).
> The `[Sxx]` / `[Bxx]` / `[Txx]` tags in the code are internal change IDs corresponding to "Differences from Upstream" below.

## Overview

With just one domain, you can create multiple email accounts, deployed on Cloudflare Workers with no server of your own required.

On top of the upstream version, this branch adds a set of features that actually come up in daily use: user-level Telegram notifications and bot queries, enhanced sending/receiving/reply/management, third-party client (IMAP/SMTP gateway) access, unified sorting for mail lists, Trash and No-Recipient views, spam rules, contacts (address book), cross-account search, and system-following theme, with text or tooltip annotations on all icons. It also fixes 26 known issues (both upstream bugs and branch-specific ones) and has completed synchronization with upstream v3.6.1.

## ⚠️ Two Components Required (Important)

The "third-party client" capability of this project is provided by **two components** together; deploying only the main program will not enable it:

| Component | Where to deploy | What it does |
|---|---|---|
| **Main program** (this repository) | Cloudflare Workers | Web mail sending/receiving, accounts and data, Telegram notifications, app password issuance |
| **IMAP/SMTP gateway** ([kxx4988/cloud-mail-imap](https://github.com/kxx4988/cloud-mail-imap)) | Your own VPS (one-command install) | Provides IMAP 993 / SMTP 2465 for third-party clients (Outlook / Thunderbird / mobile mail apps) |

- **Without the gateway**: app passwords generated under Personal Settings → "Third-party Clients" have no server to connect to, so client setup will fail.
- **Recommended order**: deploy the main program first → deploy the gateway following its repository README → return to the main program's "System Settings" and save the gateway domain → the server addresses and connection status in Personal Settings will then display correctly.

> **Gateway compatibility**: third-party client login requires gateway v0.2.35+ (with HB_KEY); older gateways return 401.

## Screenshots

| Third-party clients (app password + setup guide) | IMAP gateway status (System Settings) |
|---|---|
| ![](doc/demo/fork-imap.jpg) | ![](doc/demo/fork-gateway.jpg) |

| User-level Telegram notifications (your own bot) | Trash (restore / permanent delete / sorting) |
|---|---|
| ![](doc/demo/fork-telegram.jpg) | ![](doc/demo/fork-deleted.jpg) |

| Spam (block rules / 30-day auto-delete / source tags) | Contacts (address book / correspondence) |
|---|---|
| ![](doc/demo/fork-spam.jpg) | ![](doc/demo/fork-contact.png) |

| Sending providers (Resend / Plunk / AhaSend) | Auto-cleanup (scopes and excluded addresses) |
|---|---|
| ![](doc/demo/fork-provider.png) | ![](doc/demo/fork-autoclean.png) |

## Differences from Upstream

Compared to upstream v3.6.1: **141 files** (79 modified / 62 added), approximately **+14,300 / −2,900 lines**. Other changes include minor bug fixes and UI corrections.

### 1. Third-party Clients (IMAP / SMTP)

- Account-level **app passwords**: can be issued individually, with notes and expiry, and record last-used time; completely separate from the login password.
- **Setup guide** dialog in Personal Settings (incoming/outgoing servers, ports, encryption, username format); when no gateway is configured, values are inferred from the email domain and marked as "inferred".
- **Server-side gateway domain**: admins set it once in System Settings and all users read the same value, no longer relying on browser local cache.
- **Gateway heartbeat**: the gateway reports its version and remaining certificate days hourly; System Settings shows online status, version, and certificate days; Personal Settings uses "last successful client login time" to tell whether an address is trustworthy.
- **Use as an outbound SMTP server for third parties such as WordPress**: once the gateway is installed, it can serve as a third-party outbound relay; sending records appear in Sent, and you can also use this site's aggregated quota for multi-provider sending.
- **More usability features**: explore them on your own — no further detail here!

### 2. Sending Providers (Resend / Plunk / AhaSend)

- Configure multiple sending providers per domain in System Settings; use a single provider or enable aggregation with automatic priority-based failover; each provider shows daily / monthly quota.
- Each provider has its own API Key / Token; webhook callback URLs are generated automatically from the current site, and secrets are delivered per account after login (not hardcoded).
- **More usability features**: explore them on your own — no further detail here!
- Multi-provider webhook callback setup tutorial & FAQ: https://blog.aiku.men/jishu/1268.html

### 3. Telegram

- 8 built-in bot commands (inbox, unread, view by account, details, extra pagination, etc.), with `/more` for paging.
- **User-level notifications**: each user binds their own bot and receives new mail for their own accounts using their own token and Chat ID, with accounts isolated from each other.
- Permission isolation: admins and regular users have different command sets; all queries enforce ownership checks and fail with an error rather than returning empty results when ownership cannot be verified.
- Broadcast announcements and spam push toggles.
- **Independent No-Recipient push toggle**: decoupled from "receive site-wide push", so you can separately control whether mail belonging to no account is pushed to the admin.
- Telegram side supports replying to emails and viewing received emails!
- For plain-text emails, "Back to mail list" in the bot preview is a real link and does not leak HTML source.
- **More usability features**: explore them on your own — no further detail here!

### 4. Mail List and Toolbar

- **Unified sorting button on all five pages** (Inbox / Sent / Trash / Spam / All Mail, newest first, extracted into a shared component).
- Global search defaults to cross-account, with an option for "current account only"; Trash / Spam also support top-bar search, with results labeled by source account.
- The primary account is always pinned at the top of the sidebar; alias accounts can be pinned with a pin icon.
- Dedicated **"No Recipient"** entry (mail with no owning account) [admin only].
- Second confirmation for site-wide delete actions; notice bars support wrapping long text.
- **More usability features**: explore them on your own — no further detail here!

### 5. Trash and Deletion

- Trash supports **restore** and **permanent delete** (single or batch).
- Restore endpoint and list parameters are handled for compatibility, avoiding 501 errors when no account owns the message.
- Search conditions are cleared automatically when switching accounts to avoid cross-account leakage.
- Trash messages show remaining time before deletion and message source (the retention time can be set by the admin).
- **More usability features**: explore them on your own — no further detail here!

### 6. Spam

- A dedicated Spam view, separate from the Inbox.
- **Block rules**: block by sender address or entire domain; matching messages go straight to Spam.
- Spam is **automatically permanently deleted after 30 days**; the retention period can be adjusted in System Settings.
- Message source tags (Inbox / Sent / Forwarded, etc.) to help tell where a message came from.
- **More usability features**: explore them on your own — no further detail here!

### 7. AI Verification Code Extraction

- Automatically extracts verification codes from message bodies; the default model is switched to `@cf/daily-co/phonellm-mini-alpha-2` (the original upstream default model has been retired).
- Tested to avoid mistaking order numbers or invoice numbers for verification codes.
- **More usability features**: explore them on your own — no further detail here!

### 8. Auto-cleanup

- Can be set to clean only "Sent / Inbox / No-Recipient" separately; when all are off, the original cleanup logic is used.
- Scope-based excluded addresses: a general box applies to all scopes; Sent / Inbox / Trash / No-Recipient each have their own exclusion box, and spam auto-cleanup has a dedicated box, with tooltip notes on each box title.
- **More usability features**: explore them on your own — no further detail here!

### 9. Contacts (Address Book)

- Dedicated Contacts page: add / edit / delete, search by name or email, batch import and batch delete.
- Recipient autocomplete from contacts on the Compose page; "View Correspondence" on the detail page matches both received and sent mail.
- Contacts are isolated per user; cross-account search and contacts share the same account view.
- **More usability features**: explore them on your own — no further detail here!

### 10. Interface and Theme

- Three theme modes: Light / Dark / **Follow System** (automatically responds to OS appearance changes).
- Top-bar language switcher: full language name on wide screens, icon only on narrow screens; site-wide times are displayed in the browser's time zone.
- "Back" on the detail page returns to the actual source view (entering from Spam goes back to Spam, not always to Inbox).
- Compose button and top-bar three-column grid layout optimized for 1366px and narrower screens.
- **More usability features**: explore them on your own — no further detail here!

### 11. Upstream Bug Fixes and Deliberate Trade-offs

- Fixed 26 known issues (B01~B25, B27): Webhook 500, KV cache 404, time-zone display, sidebar sorting, 500 on first initialization of a fresh database, app password name validation, retired AI default model, Telegram preview back link, etc.
- 7 deliberate trade-offs (T01~T07): restored the upstream compose entry layout, kept the sorting button, starred items aggregated per user, etc.
- **More usability features**: explore them on your own — no further detail here!

> Line-by-line change details are not maintained in the public repository (internal ledger); the feature descriptions above are authoritative.

> **Upgrading an existing instance**: v3.6.11 adds 2 gateway auth-failure rate-limit D1 columns (v3.6.10 added 5 per-scope exclusion columns, v3.6.9 added 6 columns, v3.6.8 added the `contact` table). After upgrading you must visit `/api/init/<JWT_SECRET>` once more to add the columns (safe to repeat), otherwise the related settings pages will return 500; GitHub Actions deployments call it automatically.

## Quick Deployment

### Option 1: GitHub Actions (recommended, one-click)

1. Fork or clone this repository into your own GitHub account.
2. Under **Settings → Secrets and variables → Actions**, add the following Secrets:

| Name | Required | Description |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | ✅ | Cloudflare API Token with Workers Scripts / D1 / KV edit permissions |
| `CLOUDFLARE_ACCOUNT_ID` | ✅ | Cloudflare account ID |
| `JWT_SECRET` | ✅ | Login token secret, any random string (do not include `? % # / \`) |
| `DOMAIN` | ✅ | Email domain as a JSON array, e.g. `["example.com"]` |
| `ADMIN` | ✅ | Admin email, e.g. `admin@example.com` |
| `PASSWORD` | ✅ | Initial admin password (required on first initialization; leaving it empty will not create an admin) |
| `CUSTOM_DOMAIN` | ⬜ | Custom domain, e.g. `mail.example.com` |
| `D1_DATABASE_ID` / `KV_NAMESPACE_ID` | ⬜ | Created automatically if left empty |
| `R2_BUCKET_NAME` | ⬜ | Fill in if you need R2 for attachments |

3. Push to `main` (triggered when `mail-worker/` or `mail-vue/` changes), or run the workflow manually from the Actions page.
4. The workflow will, in order: install dependencies → build the frontend → create/reuse KV and D1 → `wrangler deploy` → call `/api/init/<JWT_SECRET>` to initialize the database.

> If `CLOUDFLARE_API_TOKEN` or `JWT_SECRET` is not configured, the workflow skips deployment with a notice instead of failing; if `DOMAIN`, `ADMIN`, or `CLOUDFLARE_ACCOUNT_ID` is empty, the workflow exits with an error during the environment check. Be sure to fill in `PASSWORD` as listed above: leaving it empty will not trigger an error, but initialization will not create an admin.

### Option 2: Local wrangler

```bash
# 1. Fill in configuration: uncomment and complete in mail-worker/wrangler.toml
#    [[d1_databases]] database_id, [[kv_namespaces]] id, domain, admin, password, jwt_secret
# 2. Install and build
cd mail-worker && pnpm install
cd ../mail-vue && pnpm install && pnpm run build
# 3. Deploy
cd ../mail-worker && pnpm wrangler deploy
# 4. Initialize the database (replace <JWT_SECRET> with the value you set)
curl https://your-domain/api/init/<JWT_SECRET>
```

A `success` response only means table creation and migrations finished; the admin account is created only when both `admin` and `password` are non-empty. First login uses the `ADMIN` email + `PASSWORD`.

> **Do not skip this step.** Without running `/api/init`, the admin account and tables such as `imap_password` will not be created —
> you will see "user does not exist" when logging in as `ADMIN`, or a 500 when opening Personal Settings.
> If you have already run `/api/init` but still get "email does not exist", check that the login email matches `admin` character-for-character, confirm the `/api/init` request hits the same Worker / D1, and confirm `PASSWORD` / `password` is non-empty.
> Re-running is safe: table creation uses `IF NOT EXISTS`, and admins are deduplicated by email.

### After Deployment

- **Upgrading from an older version to v3.6.11**: visit `/api/init/<JWT_SECRET>` once more to add the `contact` table and the D1 columns for sending providers / auto-cleanup / per-scope excluded addresses / gateway auth-failure rate limiting (safe to repeat); GitHub Actions deployments call it automatically.
- System Settings → "Gateway Deployment": save the IMAP gateway domain (**third-party clients are unavailable without a gateway**).
- Configure Email Routing in Cloudflare to forward incoming mail to the Worker.
- When editing `wrangler.toml` yourself, do not remove `/init` and `/init/*` from `run_worker_first`: these paths must go to the Worker, otherwise initialization requests on a fresh deployment land on a static page and initialization cannot complete.

## Project Structure

```
mail-worker/             Worker backend (Cloudflare Workers + D1 + KV)
  src/api/               API layer
  src/service/           Business logic
  src/entity/            Database table definitions
  wrangler.toml          Deployment config (fill in resource IDs and secrets yourself)
mail-vue/                Frontend (Vue 3 + Element Plus + Vite)
  src/views/             Pages
  src/i18n/              Chinese and English strings
  scripts/check-i18n.mjs i18n build gate
doc/demo/                Screenshots
```

## Following Upstream

The principle of this branch is "touch upstream files as little as possible": new features prefer new files; when an upstream file must be changed, make only a minimal single-point edit with a `[Sxx]` comment. This keeps the conflict surface small and merges fast when upstream releases a new version.

Currently synced to upstream v3.6.1: image proxy handled on the frontend, `/proxy` validates against the message, static assets use a path allowlist.

If you maintain a branch of your own, feel free to use this approach; if you just want the features, follow the deployment steps above.

## License

Based on [maillab/cloud-mail](https://github.com/maillab/cloud-mail), licensed under the **MIT License** (see [LICENSE](LICENSE)), with the original author's copyright notice preserved.

## Acknowledgements

- [maillab/cloud-mail](https://github.com/maillab/cloud-mail) — upstream project and deployment docs
- [Cloudflare Workers / D1 / KV](https://www.cloudflare.com/)
- [Vue 3](https://vuejs.org/) / [Element Plus](https://element-plus.org/)
