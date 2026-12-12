# Hyperscale Media — Website v2.0 · Handoff Brief

*Updated 14 July 2026. Supersedes the earlier handoff. The site is live on Hostinger.*

---

## START HERE: paste this into the new chat

> I'm continuing work on the live Hyperscale Media website (hyperscalemedia.com.au).
> Read `HANDOFF.md` in the attached folder first. It covers the project structure, how to
> build, how to deploy to Hostinger, the DNS setup and the rules for content.
>
> Project folder: `Z:\Hyperscale Media\Internal\Marketing\Website\Website v2.0\Final v2\hyperscale-media website 2.0`
> Raw creative assets: `Z:\Hyperscale Media\Marketing\Hyperscale Media Showcase\Finals`
>
> **The change I want:** [describe it here]

**Attach these folders to the new session:**
1. The project folder above (required)
2. The `Finals` folder above (only needed for showcase or media changes)

**Bash note:** the sandbox often can't mount `Z:` subfolders directly. If shell commands fail on a Z: path, copy the folder into a connected OneDrive folder first, e.g. `C:\Users\mflan\OneDrive\Documents\Claude\Projects\Hyperscale Media CEO`. A working copy also lives there under `hyperscale-media-project\hyperscale-media`.

---

## 1. Current state

| Item | Status |
|---|---|
| Live URL | https://hyperscalemedia.com.au (and www) |
| Host | Hostinger, Cloud Startup plan, server IP **91.108.109.158** |
| Deployed file | `public_html/index.html`: a single self-contained HTML file, about 5.4 MB, with all video, images, CSS and JS inlined |
| DNS | **GoDaddy** (nameservers ns65/ns66.domaincontrol.com). Domain is registered at GoDaddy. |
| SSL | Hostinger Lifetime SSL. It was "Installing" at handoff. If HTTPS errors persist, go to hPanel → Security → SSL → reinstall. |
| Email | **Zoho** (MX records at GoDaddy). Do not touch the MX records. |

### ⚠️ index.html vs index2.html in this folder
At handoff, the two files in the project root are swapped from what Vite expects:
- `index.html` is the **built, deployed bundle** (5.4 MB, everything inlined)
- `index2.html` is the **source entry point** (contains `<script src="/src/main.tsx">`)

**Before building**, restore the normal layout:
1. Move or rename `index.html` to something like `deployed-backup.html`
2. Rename `index2.html` to `index.html`

Vite builds from `index.html`. If it points at the bundle, the build will be wrong.

---

## 2. What the site is

A dark, cinematic, single-page React landing page with a "production monitor" look (REC dots, HUD labels, film grain). It is built on the Website Scorecard recommendation ("Ship v2").

- **Hero:** "The AI ads you keep seeing everywhere? We make those." Includes a typed cycle of formats and a drifting wall of creatives.
- **Work:** a filterable masonry grid of 12 real showcase tiles (filters: AI UGC / AI TV Commercial / Static Ad / Product Cinematic)
- **How it works:** Brief → Produce → Ship
- **Services reveal:** the "Click to see our other services" button expands 8 growth-agency services
- **Team:** "An extension of your team"
- **Contact:** CTA plus footer

### Brand tokens (`src/theme.css`)
- `--bg #050d1c` (deep navy), `--text #eff4f6`
- `--amber #ff5e10` / `--ember #fe5301` (orange: CTAs, REC dots)
- `--teal #17b6ba` (eyebrows, filter chips, links)
- Tagline: **"Own attention. Drive results."**
- Fonts: Archivo (display) + JetBrains Mono (HUD). Both load from Google Fonts at runtime in `src/main.tsx`.
- Logo mark: base64 in `src/assets/markData.ts`. Brand logos are in `C:\Users\mflan\OneDrive\Documents\Claude\Projects\Hyperscale Media CEO\` (Hyperscale-Logo-*.png, Brand-Guidelines.md).

---

## 3. File map

```
hyperscale-media website 2.0/
├── HANDOFF.md                 ← this file
├── index.html / index2.html   ← see the ⚠️ note above
├── vite.config.ts             ← Vite + vite-plugin-singlefile (inlines everything)
├── tsconfig.app.json          ← required by Vite 8 (path alias @/* → src/*)
├── package.json
├── tailwind.config.js, postcss.config.js
├── public/favicon.svg
└── src/
    ├── main.tsx               ← mounts App, loads fonts
    ├── App.tsx                ← ALL page sections and copy (Nav, Hero, Work, How, Services, Team, Contact, Footer)
    ├── theme.css              ← brand tokens + animations
    ├── index.css              ← Tailwind base
    ├── components/
    │   ├── CreativeCard.tsx   ← the SCENES array (12 showcase tiles) + tile component
    │   └── ui/                ← unused shadcn components (safe to ignore)
    ├── assets/
    │   ├── mediaData.ts       ← 12 showcase media files as base64 data URIs (about 5.4 MB)
    │   └── markData.ts        ← logo mark
    └── hooks/useReveal.ts     ← scroll-reveal animation
```

**Where to edit what:**
- **Headlines, copy, sections, CTAs:** `src/App.tsx`
- **Showcase tiles (media, captions, order):** `src/components/CreativeCard.tsx` and `src/assets/mediaData.ts`
- **Colours and fonts:** `src/theme.css`
- **SEO meta and OG tags:** `<head>` of the source `index.html` (currently `index2.html`)

---

## 4. The showcase (12 tiles in SCENES)

`RenderWall` in the hero and the mobile strip in `App.tsx` render with `video={false}`. They must only reference **static** scenes, which are **indices 2, 3, 5, 7 and 9**. If you reorder SCENES, update those index lists in `App.tsx` too.

| # | id | Type | Source file in `Finals/` | Trim |
|---|---|---|---|---|
| 0 | ugc-alis-cookies | AI UGC (video, 9:16) | `UGC/hf_20260505_013349_…mp4` (Ali's gluten-free cookies) | from 0.5s, 6s |
| 1 | tvc-skincare | AI TV COMMERCIAL (video, 16:9) | `Commercials/Green Panther Commercial FINAL.mp4` | from 21.5s, 6s |
| 2 | static-dymark | STATIC AD (16:9) | `Images/Image 6 - Clear marks - Excavator.png` | – |
| 3 | static-carmans | STATIC AD (4:5) | `Images/Carnans ICP3 A.png` (lunchbox) | – |
| 4 | cin-serum | PRODUCT CINEMATIC (video, 9:16) | `Product videos/Hyper Motion __ Green Panther.mp4` | from 3s, 5s |
| 5 | static-denu | STATIC AD (1:1) | `Images/Room Mist 11.png` (filename has a hidden control character; match with a wildcard) | – |
| 6 | ugc-tryon | AI UGC (video, 9:16) | `UGC/UGC  Virtual Try On.mp4` (Village Hardware tee, double space in name) | from 2s, 6s |
| 7 | static-minimelts | STATIC AD (4:5) | `Images/ICP3 A.png` (freezer aisle) | – |
| 8 | tvc-patrol | AI TV COMMERCIAL (video, 16:9) | `Commercials/Nissan Patrol.mp4` | from 18s, 6s |
| 9 | static-vh-garden | STATIC AD (1:1) | `Images/VH ICP2 C.png` | – |
| 10 | ugc-bondi | AI UGC (video, 3:4) | `UGC/hf_20260527_155137_…mp4` (Bondi Road Seafoods) | from 2s, 6s |
| 11 | cin-croissant | PRODUCT CINEMATIC (video, 9:16) | `Product videos/Superscale_Product_in_Inspirational_Scene (2).mp4` | from 1s, 6s |

**Deliberately excluded:**
- `Mini Melts __ better video…mp4`: the packaging is wrong ("Australia")
- `Selfie Testimonial.mp4`: Green Panther already appears twice
- Educational clips: these are long, captioned narrative pieces that don't work as loops

### Adding or replacing a showcase tile
1. **Video** (silent loop, small file):
   `ffmpeg -ss <start> -t 6 -i in.mp4 -vf "scale=-2:960,fps=24" -an -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart out.mp4`
   For 16:9 sources, use `scale=1024:-2`. Aim for under 700 KB.
2. **Still:** `ffmpeg -i in.png -vf "scale=1000:-2" -q:v 4 out.jpg` (aim for under 300 KB)
3. Base64 the file into `src/assets/mediaData.ts` as `export const name = "data:video/mp4;base64,…"`. A small Node script that reads the files and writes the .ts is easiest.
4. Add an entry to `SCENES`. Valid labels are `AI UGC | AI TV COMMERCIAL | STATIC AD | PRODUCT CINEMATIC`. Valid aspects are `aspect-video | aspect-square | aspect-[4/5] | aspect-[3/4] | aspect-[9/16]`.
5. **Check before captioning.** Build a contact sheet of the clip to confirm the trimmed window shows what the caption says:
   `ffmpeg -i out.mp4 -vf "select='not(mod(n\,24))',scale=200:-2,tile=6x1" -frames:v 1 check.jpg`

The page weight is all base64 media. Each new tile adds about 0.3–0.9 MB to the single HTML file.

---

## 5. Build

```bash
pnpm install            # npm install hung repeatedly in the sandbox; pnpm via corepack works
pnpm exec vite build    # outputs dist/index.html (single self-contained file)
```

- If pnpm is missing: `mkdir -p ~/bin && corepack enable --install-directory ~/bin && export PATH=~/bin:$PATH`
- Build in `/tmp` (for example `cp -r <project> /tmp/build`). `npm install` hung when run inside the home or mounted directories.
- `package.json` still lists old Parcel deps and many unused radix/shadcn deps. They aren't needed. A lean dependency set that builds cleanly:
  `react`, `react-dom`, plus dev deps `vite`, `@vitejs/plugin-react`, `vite-plugin-singlefile`, `tailwindcss@3.4.1`, `postcss`, `autoprefixer`, `tailwindcss-animate`.
  If you trim it this way, also move `src/components/ui/` out of the way.
- Ignore `scripts/bundle.sh`. It is the old Parcel bundler and failed to install here. Vite single-file replaced it.
- Check the build: `grep -c "data:video/mp4" dist/index.html` should be 7 and `data:image/jpeg` should be 5.

---

## 6. Deploy to Hostinger

1. Rename `dist/index.html` locally if needed. It must be named **`index.html`**.
2. Log in to hPanel → Websites → hyperscalemedia.com.au → Files → File Manager → "Access files of hyperscalemedia.com.au".
3. Open `public_html`, back up the existing `index.html` (download it), then upload the new one.
4. **Rename files on your PC before uploading.** Renaming inside Hostinger's file manager returned "400 Bad Request". Logging out and back in sometimes fixes it.
5. `default.php` (Hostinger's placeholder) may still be in `public_html`. It's safe to delete.
6. Check the result in a private window (Ctrl+F5). Hostinger cache: hPanel Dashboard → Cache → Clear cache.

---

## 7. DNS (GoDaddy): do not change unless asked

Domain: GoDaddy → My Products → hyperscalemedia.com.au → DNS.

| Type | Name | Value | Purpose |
|---|---|---|---|
| A | @ | 91.108.109.158 | Website (Hostinger) |
| CNAME | www | hyperscalemedia.com.au | Website |
| CNAME | transformvideo | f5ae01bd-…vip.gensparksite.com | Transformation-video showcase (linked from the Work section) |
| CNAME | contentmaster | target.pressmaster.ai | Pressmaster |
| MX | @ | mx.zoho.com.au (10), mx2.zoho.com.au (20) | **Zoho email. Never remove.** |
| CNAME | _domainconnect | GoDaddy default | – |

- A backup of the former Hostinger DNS zone is saved at `C:\Users\mflan\OneDrive\Documents\Claude\Projects\Hyperscale Media CEO\hostinger-dns-zone-backup-2026-07-14.txt`. Don't restore it, because its MX records would break Zoho mail.
- If Hostinger hPanel says "domain not pointing", that's expected. It wants its own nameservers, but the A record setup works.

---

## 8. Content rules (from the Website Scorecard, `Website-Scorecard-Recommendation.md`)

1. **No fabricated clients, stats or testimonials.** The showcase is AI-produced concept creative using real Australian brands' products. It was made in-house as capability demos, not commissioned work. The disclaimer under the Work grid says so. Keep that framing honest, and caption each tile to match exactly what's on screen.
2. Don't bring back the old site's unsubstantiated claims (340%, 12×, 67%, "5×"). Use checkable claims instead: "Wk 1 first creative drop", "Zero tools to learn", "$0 retainers on day one".
3. Keep the ICP copy: "180+ AI creative tools… a new launch every Tuesday… nobody on your team has time to learn ComfyUI."
4. Keep the transformvideo showcase link in the Work section.
5. The structure is proof first, then a "Click to see our other services" reveal. Don't front-load the agency stack.

---

## 9. Open items / backlog

- [ ] **Booking CTA:** "Book a strategy call" still uses `#contact` and a `mailto:hello@hyperscalemedia.com` link in `Contact()`. Wire it to a live calendar (Calendly, Cal.com or Zoho Bookings) and add the qualification fields "revenue range" and "role". Also confirm `hello@hyperscalemedia.com` is a real inbox, because the domain is `.com.au`.
- [ ] **SEO / performance:** the site is client-rendered and 5.4 MB. Consider hosting media as separate files in `public_html/media/` instead of base64 (the HTML drops to about 300 KB and loads faster). Also consider pre-rendering or static-exporting the HTML so search engines see the content.
- [ ] **OG image:** meta description and OG title/description exist, but `og:image` is missing. Upload a 1200×630 image to `public_html` and add `<meta property="og:image" content="https://hyperscalemedia.com.au/og.jpg">`.
- [ ] **Favicon:** upload `public/favicon.svg` to `public_html` and link it in `<head>`.
- [ ] **Vertical UGC:** for more 9:16 hero UGC, generate fresh pieces in Higgsfield.
- [ ] Do a mobile QA pass on real devices.
- [ ] Tidy `package.json` (remove Parcel and unused shadcn/radix deps) and fix the index.html/index2.html swap.

---

## 10. Related context

- `C:\Users\mflan\OneDrive\Documents\Claude\Projects\Hyperscale Media CEO\Website-Scorecard-Recommendation.md`: why v2 was chosen and the pre-launch conditions
- Same folder: Business Plan, Board Deck, Financial Model, Brand-Guidelines.md, logo PNGs
- Old site copy (for reference only; don't reuse its claims): the former hyperscalemedia.com.au "growth engine" site with 6 systems, a 4-phase process and a qualification form
- Contact for the business: Hyperscale Media (Michael Flanderka), Brisbane / remote
