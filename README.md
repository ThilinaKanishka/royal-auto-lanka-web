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

## 2. Vehicles, photos and the admin panel

Vehicles live in a **Supabase** database and are managed at **`/admin`** (works on a phone).

- **Add vehicle** → fill in the form, add photos (they are resized and compressed on your phone
  before upload), then **Add vehicle**. The website updates immediately.
- **Photos:** hold and drag to reorder; the first photo is the cover (or tap **Cover** on any photo).
- **Vehicle list:** search, and one-tap **Mark sold**, **Featured** (shown first on the home page),
  **Visible / Hidden**, **Edit** and **Delete**.
- Text fields have **EN / සිං / தமிழ්** tabs. Only English is required; an empty Sinhala or Tamil
  text shows the English text instead.

### Local development with a local database

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) running.

```bash
npm run db:start                  # starts a local Supabase and applies supabase/migrations
# copy the printed URL + publishable/secret keys into .env.local (see .env.example)
npm run import:vehicles           # one-time: copies data/vehicles.json + photos into the database
npm run create-admin -- you@example.com "a-strong-password"
npm run dev                       # http://localhost:3000/admin
```

Database changes are SQL files in `supabase/migrations/`. Row Level Security: the public can only
read published content; only users in the `admins` table can create, edit and delete.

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

## 4. Change the hero and showroom pictures

The two big scroll scenes use photos:

- `public/images/hero.webp` — first scene (headlights glow, slow zoom while scrolling)
- `public/images/showroom.webp` — car under the ceiling spotlight

To change one, replace the file with a new picture of the **same size (1920×1072)** and the same name.
If the car is in a different place, update the positions at the top of the component:

- `components/home/Hero.tsx` → `HEADLIGHTS` (percent of the picture's width/height) and `focusXMobile`
  (which part of the picture phones show: `0` = left edge, `1` = right edge)
- `components/home/ShowroomReveal.tsx` → `SPOT` (the spotlight) and `focusXMobile`

**Logo intro:** to replace it, overwrite `public/videos/logo-intro.mp4` and run `npm run intro`
(creates the compressed `logo-intro-web.mp4` + `.webm` the site actually uses).

---

## 5. Deploy free on Vercel

1. Push this project to GitHub (a private repository is fine).
2. Go to <https://vercel.com>, sign in with GitHub (Hobby plan is free).
3. **Add New… → Project**, pick the repository, leave all settings as detected (Next.js) → **Deploy**.
4. In the project's **Settings → Environment Variables** add every variable from `.env.example`
   (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`), then **Redeploy**.
5. Optional: **Settings → Domains** to connect your own domain.

Every push to GitHub redeploys the site automatically. Vehicle changes made in `/admin` appear
immediately and do not need a redeploy.

---

## Project map

```
app/[locale]/              pages (home, inventory, inventory/[slug]) for /en /si /ta
app/admin/                 admin panel (login, dashboard, vehicles) + Server Actions
components/admin/          admin UI: vehicle form, photo manager, 3-language field
lib/data/                  cached database queries for the public site
lib/supabase/              Supabase clients (public, logged-in admin, browser, service role)
supabase/migrations/       database tables, Row Level Security and storage rules
components/home/           hero, showroom, brands, latest, about, why us, CTA
components/vehicles/       vehicle card, inventory filters, gallery
components/layout/         navbar, language switcher, footer, WhatsApp button, smooth scroll
components/intro/          logo splash screen
config/site.ts             business details  ← edit me
data/vehicles.json         sample vehicles (imported once with npm run import:vehicles)
messages/*.json            translations       ← edit me
scripts/                   logo-intro ffmpeg script, vehicle import, create-admin
```
