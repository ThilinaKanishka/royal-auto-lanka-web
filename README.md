# Royal Auto Lanka — website

Cinematic, scroll-driven website for a used-vehicle showroom, in **English, Sinhala and Tamil**.
Built with Next.js (App Router) + TypeScript, Tailwind CSS, next-intl, GSAP ScrollTrigger and Lenis.

---

## 1. Run it locally

Requirements: [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install        # first time only
npm run dev        # http://localhost:3000  (redirects to /en)
```

Production check: `npm run build` then `npm start`.

> The logo intro plays only on the first visit of a browser session. To see it again,
> open a new private/incognito window (or clear *Session Storage* in dev tools).

---

## 2. Add, edit or mark a vehicle as sold — `data/vehicles.json`

Each vehicle is one `{ … }` block. Copy an existing block, paste it, and change the values:

| Field | Example | Notes |
| --- | --- | --- |
| `slug` | `"toyota-axio-2018"` | Used in the URL. Lowercase, dashes, must be unique |
| `brand`, `model` | `"Toyota"`, `"Axio G"` | |
| `manufactureYear`, `registrationYear` | `2017`, `2018` | |
| `mileageKm` | `68000` | Numbers only, no commas |
| `engineCc` | `1500` | |
| `fuel` | `"petrol"` | `petrol` · `diesel` · `hybrid` · `electric` |
| `transmission` | `"automatic"` | `automatic` · `manual` |
| `colour` | `{ "en": "White", "si": "සුදු", "ta": "வெள்ளை" }` | |
| `owners` | `1` | |
| `price` | `8500000` | In LKR, no commas — shown as **Rs. 8,500,000** |
| `negotiable` | `true` | Shows the "Negotiable" tag |
| `sold` | `false` | **Set to `true` to mark as sold** (shows the "Sold" badge) |
| `addedDate` | `"2026-12-04"` | Newest dates appear first in "Latest arrivals" |
| `images` | `["/vehicles/toyota-axio-2018/1.jpg", …]` | First image is the cover photo |
| `conditionNotes` | `{ "en": "…", "si": "…", "ta": "…" }` | |
| `description` | `{ "en": "…", "si": "…", "ta": "…" }` | |

**Photos:** create a folder `public/vehicles/<slug>/` and put the photos in it (JPG/WebP, ideally
landscape ~1600×1000). Then list them in `images`. They are resized and lazy-loaded automatically.

**To remove a vehicle**, delete its block (mind the commas between blocks).
After editing, run `npm run build` (or just push to GitHub — Vercel rebuilds automatically).

> Tip: check your JSON at <https://jsonlint.com> if the build complains — usually a missing comma or quote.

---

## 3. Edit the English, Sinhala and Tamil text

All site text lives in three files with **identical keys**:

- `messages/en.json` — English
- `messages/si.json` — Sinhala (සිංහල)
- `messages/ta.json` — Tamil (தமிழ்)

Find the sentence in `en.json`, then change the value with the **same key** in `si.json` / `ta.json`.
Only change the text on the right of the `:` — never the key on the left.
Keep placeholders such as `{amount}`, `{year}`, `{name}` exactly as they are.

Write English normally (not in capitals) — headings are turned into capitals automatically for English
only. Sinhala and Tamil are never uppercased and get their own fonts and sizes.

Business details (phone, WhatsApp, address in 3 languages, map, Facebook, opening hours, the
numbers in "Driven by trust") are in **`config/site.ts`** — every placeholder is marked `// PLACEHOLDER`.

---

## 4. Add your hero and showroom videos

1. Put the videos in `public/videos/`:
   - `public/videos/hero.mp4` — the first scroll scene (already added)
   - `public/videos/showroom.mp4` — the car revealed in the showroom
2. Run the frame extractor:

   ```bash
   npm run frames              # converts every video in public/videos (except logo-intro)
   npm run frames showroom     # or just one video
   ```

   This creates `public/frames/<video-name>/desktop/`, `…/mobile/` (lighter frames for phones)
   and a `manifest.json`. ffmpeg is included through the `ffmpeg-static` package; if you have
   ffmpeg installed system-wide it is used instead. On Windows run it from **Git Bash** or any
   terminal where `bash` works.
3. Restart `npm run dev`. Until a video's frames exist, that section shows an animated placeholder.

Tips: 4–8 second clips work best. Smaller files: `FPS=20 QUALITY=55 npm run frames`.

**Logo intro:** to replace it, overwrite `public/videos/logo-intro.mp4` and run `npm run intro`
(creates the compressed `logo-intro-web.mp4` + `.webm` the site actually uses).

---

## 5. Deploy free on Vercel

1. Push this project to GitHub (a private repository is fine).
2. Go to <https://vercel.com>, sign in with GitHub (Hobby plan is free).
3. **Add New… → Project**, pick the repository, leave all settings as detected (Next.js) → **Deploy**.
4. In the project's **Settings → Environment Variables** add
   `NEXT_PUBLIC_SITE_URL` = your final address, e.g. `https://royalautolanka.lk`
   (used for SEO, sitemap and WhatsApp links), then **Redeploy**.
5. Optional: **Settings → Domains** to connect your own domain.

Every push to GitHub redeploys the site automatically — including vehicle changes.

---

## Project map

```
app/[locale]/              pages (home, inventory, inventory/[slug]) for /en /si /ta
components/home/           hero scroll video, showroom, brands, latest, about, why us, CTA
components/vehicles/       vehicle card, inventory filters, gallery
components/layout/         navbar, language switcher, footer, WhatsApp button, smooth scroll
components/intro/          logo splash screen
config/site.ts             business details  ← edit me
data/vehicles.json         inventory          ← edit me
messages/*.json            translations       ← edit me
scripts/                   ffmpeg scripts (frames + intro)
```
