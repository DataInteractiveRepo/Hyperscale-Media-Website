# Strategy-call pop-up: server side

Replaces the "Book a strategy call" links with a three-step pop-up. Step 1 (contact)
is saved on the server before step 2 opens, so an enquiry is kept even if the visitor
leaves. Every stage is forwarded to Zoho Flow as JSON. The browser never sees the
Flow webhook URL.

```
public_html/hm-strategy/        (public)
  widget.js                     the pop-up; opens from any [data-hm-strategy] element
  api.php                       POST /hm-strategy/contact | /brief | /listen
  .htaccess                     routes those paths to api.php, blocks everything else
hm-strategy-private/            (beside public_html, NOT inside it)
  bootstrap.php                 validation, SQLite queue, triage, delivery
  worker.php                    cron: retries undelivered enquiries, emails alerts
  config.php                    secrets (copy from config.sample.php; never commit)
  data/enquiries.sqlite         created automatically
```

## Deploy (Hostinger)

1. Upload `hm-strategy-private/` to `domains/hyperscalemedia.com.au/` (same level as `public_html`).
2. Copy `config.sample.php` to `config.php` there and paste the Zoho Flow webhook URL,
   a random `ip_salt` and the `alert_email`.
3. Upload `public_html/hm-strategy/` into `public_html/`.
4. hPanel → Advanced → Cron Jobs, every 5 minutes:
   `/usr/bin/php /home/<user>/domains/hyperscalemedia.com.au/hm-strategy-private/worker.php`
5. Staging: upload the built `dist/index.html` to `public_html/staging-strategy/index.html`.
   Enquiries from any `/staging-…` page are sent with `is_test: true`.
6. Live: back up `public_html/index.html` with a dated name, then upload the new build.

Status check over SSH: `php hm-strategy-private/worker.php --status`.

## Payload sent to Zoho Flow (JSON)

One POST per stage. Each POST carries the full, latest snapshot of the enquiry, so
Flow should **upsert by `enquiry_key`** (create on first sight, update after).

| Field | Example |
|---|---|
| enquiry_key | `c16b1534-d553-4b5f-ad9b-1a61fa8c8d18` |
| event | `contact`, `brief` or `listen` (stage that triggered this POST) |
| version | 1, 2, 3 … (higher is newer) |
| created_at / updated_at | ISO 8601 UTC |
| is_test | `true` for staging and @example.com test data |
| name, first_name, last_name, email, business, phone | |
| ai_callback | `true` only when ticked and a valid phone was given |
| brief_status | `pending`, `submitted` or `skipped` |
| services | `AI UGC / creator ads; Static and Video Ads` |
| budget | `A$3,000 – A$7,500` |
| start_timing | `Within 30 days`, `1 – 3 months`, `3+ months`, `Just exploring` |
| listen_status | `pending`, `answered` or `skipped` |
| current_marketing, change_reason, top_priority | single choices, may be empty |
| triage | `awaiting_brief`, `priority`, `discovery` or `exploratory` |
| cta_source | `header`, `hero` or `contact` |
| page, site, intake_version | |

Triage: `priority` = completed the whole form (step 2 plus all three step-3
questions) and chose "Within 30 days". `exploratory` = "Just exploring".
Everything else with a brief, or a skipped brief, is `discovery`.

Email: every submitted step (not skips) is emailed as plain text to `notify_email`
(sales@hyperscalemedia.com.au), Reply-To set to the enquirer. Delivery failures to
Flow are emailed to `alert_email` by the cron worker.

## Abuse controls

Same-origin check, 16 KB body limit, hidden honeypot field, minimum fill time,
8 new enquiries per IP per hour (IPs stored only as salted hashes), strict
whitelists for every choice field.

## Rollback

Fastest: re-upload the dated `index.html` backup to `public_html` and clear the
Hostinger cache. The CTAs fall back to `#contact` / `mailto:` as before.
Leave `hm-strategy-private/` in place so any queued enquiries still deliver.
