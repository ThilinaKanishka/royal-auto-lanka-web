# Build notes (Phases 2–5)

Decisions made while building, things that need your input, and placeholders
to fill in. Newest phase last.

## Phase 2: Articles

- **Scheduled publishing:** an article whose publish time is in the future is
  hidden from the public by the database (Row Level Security). Public article
  pages and the home page refresh at least every 5 minutes, so a scheduled
  article goes live within 5 minutes of its time. Saving in the admin panel
  still updates the website immediately.
- **Times are Sri Lanka time.** The publish date field in the admin panel and
  every date on the website use Asia/Colombo time, whatever time zone the
  phone or computer is set to.
- **Article text is stored as HTML per language** and cleaned on the server
  before saving (`lib/sanitize.ts`). Only the formatting the editor offers is
  kept. YouTube videos use the privacy-friendly youtube-nocookie.com player.
- **Images inside articles** are compressed in the browser and stored in the
  `media` bucket under `articles/<article id>/`. When you remove an image from
  an article (or delete the article), the unused files are deleted when you save.
- **Publishing needs** an English title, an English excerpt, English article
  text and a cover image. Drafts can be saved with only a title and excerpt.
- **Translations:** empty Sinhala or Tamil fields show the English text. The
  page's `lang` attribute follows the language actually shown, which helps
  Google and screen readers.
- **Categories:** the four starting categories (Vehicle Guides, Auction Sheets,
  Colours, News) are created by the migration, with Sinhala and Tamil names.
  Please check those translations. Deleting a category keeps its articles
  (they just have no category). Only categories that have at least one
  published article are shown as filter buttons.
- **Admin menu:** the phone's bottom bar now shows the main sections plus a
  "More" button for the rest. "Add vehicle" moved to a button at the top of
  the Vehicles page.

## Phase 3: Vehicle information tools

- **Tools menu:** a "Tools" dropdown in the navbar (an accordion on phones)
  lists every tool, plus a `/tools` index page. Each tool page has an
  explanation at the top, an "Ask us on WhatsApp" button, its own SEO title
  and description, and WebApplication structured data.
- **Brands and models are shared** by grade comparison, vehicle comparison
  and (in Phase 4) the fuel calculator. The migration adds common Japanese
  brands (Toyota, Honda, Nissan, Suzuki, Mitsubishi, Mazda, Subaru, Daihatsu,
  Lexus). A model's web address (slug) must be unique across all brands.
  Models are only shown on the site when they are marked "Published".
- **Grade names are not translated** (they are product names such as
  "Z Play Package"). Feature names and text values have EN / SI / TA, and
  empty translations use English.
- **Vehicle comparison** compares 2–3 models (with a shareable link such as
  `?models=vezel,yaris-cross`) or 2–3 inventory vehicles (chosen with the
  "Compare" button on vehicle cards). "Best value" marks the lowest price,
  best fuel economy, biggest boot, most seats and most safety items; for
  inventory vehicles, the lowest price, newest year, lowest mileage and fewest
  owners. The compare list is kept in the visitor's browser (maximum 3).
- **Shipping schedule:** the "last updated" date changes automatically
  whenever a row is added, edited or deleted. Old rows (departed more than 45
  days ago) are hidden on the public page but kept in the admin. Pasted dates
  are read day-first (5/12/2026 = 5 December 2026), the Sri Lankan format.
- **Manufacture year check:** the production ranges are private. The public
  page sends the chassis number to the server, which returns only the match,
  so the whole table can't be copied. A result is always shown as an estimate.
  You need to enter or import the ranges yourself (CSV columns:
  chassis_code, serial_from, serial_to, year, month, model, grade).
- **Searches are logged** (which model was compared, which chassis code was
  checked, and whether it matched) for the Phase 5 dashboard. No personal
  data is stored. Anyone could send fake searches, which would only affect
  those statistics.

## Phase 4: Calculators, forms, test drives, saved vehicles and alerts

- **Things only you can set up** (everything works safely without them):
  - **Resend** (`RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL`). Without
    them no email is sent: forms are still saved, and the emails are written
    to the server log. Price drop alert sign-ups still work, but nobody can
    confirm them until email is set up.
  - **Cloudflare Turnstile** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`,
    `TURNSTILE_SECRET_KEY`). Without them, forms are protected by a hidden
    "honeypot" field, a minimum fill-in time and a limit of 3 requests per
    phone number per 15 minutes. If Cloudflare can't be reached, the form is
    accepted rather than losing a customer.
- **Tax calculator rates are examples.** The migration adds sample Sri Lankan
  rates (customs duty 20%, surcharge 50%, excise per cc by fuel, luxury tax
  above a threshold, SSCL 2.5%, VAT 18%) and 1 JPY = 2.00 LKR. Please check
  every rate before telling customers about the calculator. In the admin
  (Tools › Tax rates) each tax is a "component" with "bands": the first band
  that matches the vehicle type, fuel, age and engine size is used. Electric
  vehicles use motor power (kW) instead of cc. Vehicle types offered: car,
  SUV/jeep, van, pickup/double cab. Age choices: under 1, 1–2, 2–3, 3+ years.
- **Fuel calculator:** fuel economy comes from Models & grades (km/l), from a
  new optional "Fuel economy" field on each vehicle, or typed in by the
  visitor. Electric vehicles aren't included (no fuel price). Diesel vehicles
  default to Auto Diesel, the rest to Petrol 92.
- **Customer requests** (Find a Vehicle, Sell, auction translation, test
  drives) are stored in one `requests` table, so Phase 5's Inbox shows them all.
  Only admins can read them; the website saves them on the server.
- **Photos sent by customers** are compressed in the browser and kept in a
  PRIVATE storage bucket (`requests`). Admins see them through short-lived
  links. Up to 8 photos (Sell) or 4 (auction sheet), about 4 MB in total,
  because Vercel accepts at most 4.5 MB per request.
- **Test drives:** one booking per time slot (the database prevents double
  booking). Default hours: Monday–Friday 9.00–17.00, Saturday 9.00–13.00,
  Sunday closed, 60-minute slots, bookable 21 days ahead, and same-day slots
  must start at least an hour from now. Change these in Admin › Test drives.
  The customer gets a private status link (on screen, in the WhatsApp message
  and by email if they gave one). Email is optional on the booking form;
  without it you confirm by phone or WhatsApp.
- **Saved vehicles** are kept in the visitor's browser (up to 50), as asked.
  The navbar heart shows how many are saved.
- **Price drop alerts:** double opt-in. The confirm and unsubscribe links open
  a page with a button (so email security scanners that open links can't
  confirm or unsubscribe by themselves). Emails also carry a one-click
  "List-Unsubscribe" header. An email goes out when an admin lowers the price
  or marks the vehicle sold; alerts for a sold vehicle are then deleted.
- **Privacy Policy** (`/privacy`) is a general template in three languages.
  Please have it checked; it names Vercel, Supabase, Resend and Cloudflare.
- **Admin emails are in English**, like the admin panel. Customer emails are in
  the language the customer used on the website.
- **Restart needed:** the request size limit for photo uploads is now 4.5 MB
  (`next.config.ts`). A running dev server must be restarted to pick it up.

## Phase 5: Inbox, lead tracking and dashboard

- **Inbox** (`/admin/inbox`) lists every Find a Vehicle, Sell, auction
  translation and test drive request. It opens on "Open" requests (New,
  Contacted, In progress); "All" also shows Done and Rejected. Each request has
  one-click Call and WhatsApp buttons, a status, private notes and Delete (which
  also deletes the customer's photos). The menu shows the number of new
  requests, and Test drives shows the number waiting for confirmation.
- **Lead tracking** (`leads` table): every click on a WhatsApp or phone link
  anywhere on the site, plus every form sent. Only the kind, where it was
  clicked (vehicle page, floating button, footer…), the vehicle and the page
  are stored. No IP address, name or number.
- **Vehicle views** (`vehicle_views` table): one per visitor per vehicle per
  day. The visitor is stored as a one-way hash of IP + browser + the date +
  a secret (`ANALYTICS_SALT`, optional), so the same person can't be followed
  across days. Bots (by user agent) and anyone logged in to the admin panel are
  not counted. Ad blockers may block a few of these counts.
- **"Inquiries"** on the dashboard and vehicle list = WhatsApp clicks + call
  clicks + form submissions about that vehicle.
- **Slow seller:** available, in stock 45+ days and fewer than 5 views in the
  last 7 days. These vehicles are highlighted in the vehicle list (with a "Slow
  sellers" filter) and listed on the dashboard. The limits are in
  `lib/admin/dashboard.ts`.
- **Dashboard charts:** views and inquiries are two separate charts (they have
  very different sizes), each with a "Show table" view. "Most viewed" is all
  time; the search charts cover the last 30 days. Models count searches from
  Grade comparison, Vehicle comparison (both sides) and the Fuel calculator;
  chassis codes come from the Manufacture Year check. The chart color is the
  brand gold made slightly stronger so it reads well on the dark background.

## Vehicle specs (Brand → Model → Generation → Grade → Variant)

This replaces the Phase 3 model and grade tables.

- **The old model tables were removed** (`car_models`, `model_grades`,
  `model_features`, `grade_feature_values`). They only held test data. The
  Phase 3 link `?models=…` no longer exists. Vehicle comparison now compares
  2–3 *grades* (`?grades=nissan-sunny-b15.1-5-ex-saloon,…`).
- **Boot space** (litres) is a grade field. **Price range in Sri Lanka**
  (from / to, in rupees, with a "last updated" date) and **pros and cons**
  (EN / SI / TA, up to 20 each) belong to the generation and are edited on its
  admin page under Details. The date changes to today by itself when the price
  changes, unless you set a different date. In Vehicle comparison the lowest
  price is marked "Best". The price is a guide to the market price, and the
  page says so.
- **The import does not touch the price, pros or cons** unless the file has
  them, so prices kept up to date in the admin panel aren't overwritten.
- **Grades are every grade the maker sold** (changed from "main trims only"),
  with the exact grade names, package grades and special editions included,
  e.g. Allion 260: A15, A15 G Package, A18, A18 S Package, A20. Different
  engines, fuels, gearboxes and door counts are separate grades; when two
  share a name, the name says which one ("1.0 B (5-door, 5MT)"). Only the
  **2WD and 4WD versions** of one grade are **variants** (`car_grade_variants`),
  each with its own specs. The import and the admin refuse any other kind of
  variant. Grade descriptions (EN / SI / TA) are optional; each model has a tagline.
- **2WD / 4WD switch:** in the grade comparison table, a grade sold as 2WD and
  4WD has a small 2WD / 4WD switch under its name; the spec rows show the
  chosen version. Grade cards show "2WD / 4WD" or "4WD". When a generation has
  more than 12 grades, a search box filters the grade cards (e.g. "1.3",
  "Hybrid", "Package").
- **Pages:** `/tools/grade-comparison` lists every model as a card, grouped by
  brand, with a search box (brand, model or chassis code). A model's page is
  `/tools/grade-comparison/<model>` (newest generation) or
  `/tools/grade-comparison/<model>/<generation>` (e.g. `toyota-vitz/xp90`).
  Visitors tick 2 to 4 grade cards and the table appears: grade photos at the
  top (header stays on screen while scrolling the table), rows grouped as
  Engine and performance, Size and weight, Safety, Comfort and interior,
  Exterior, Technology; "Show only differences"; a help box with phone and
  WhatsApp at the bottom. Old generation links
  (`/tools/grade-comparison/toyota-vitz-xp90`) redirect to the new address.
- **Admin:** a model's page lists its generations, each with grade cards
  (photo, name, description, status, Publish). A grade's page has everything in
  one form: name, description, variants, features, photos. Publish buttons
  exist for a grade, a generation with all grades, and a whole model.
- **Published / Needs review:** models, generations and grades each have a
  status. Only Published ones show on the website, and a grade shows only when
  its generation and model are published too. New and imported data starts as
  Needs review. The admin dashboard lists it, and "Publish" there publishes the
  generation with all its grades (and the model, if needed). The import never
  changes the status of an item that already exists (a published item stays
  published; the import lists the published items it changed). In Models &
  grades, each brand has a **Publish all** button that publishes all of the
  brand's models, generations and grades, after a popup with the count.
- **Feature keys** (`abs`, `airbags`, `navigation`…) line up features across
  generations in Vehicle comparison. Use the same key for the same feature
  everywhere. The key is made from the English name when a feature is added in
  the admin, and it never changes after that.
- **Power is stored in kW.** PS is worked out on the website.
- **Fuel economy always has its test** (10-15, JC08 or WLTC). "Best" is only
  marked when every vehicle being compared uses the same test.
- **Photos** are compressed before upload (in the browser in the admin, with
  sharp in the import) and stored in the `media` bucket under `specs/`. A photo
  file is deleted from storage when nothing uses it any more. Credit and licence
  show under the photo and in the full-screen viewer.
- **Duplicate grade** copies the specs and feature values, but not the photos.
  The copy is named "… (copy)" and needs review.
- **Import** (`npm run import-specs`, see `data/vehicle-specs/README.md`)
  uses the service role key and runs only on your computer, never on the
  website. It never publishes anything, and deletes only with `--prune`.

### Vehicle specs data (research progress)

- Sources: Carsensor catalogue pages (manufacturer catalogue data) for the
  Japanese-market specs and equipment. Goo-net refused connections and the
  Toyota GAZOO catalogue returned 403, so they were not used. Values not found
  are left empty, never guessed. Rounded catalogue dimensions are left empty.
- Photos: Wikimedia Commons only, CC BY / BY-SA / CC0 / public domain, with
  author and licence saved as credit.
- Toyota Vitz, Yaris, Aqua and Passo were rebuilt with the new grades rule
  from their full trim lists in `data/vehicle-specs/_all-trims/` (not
  researched again).

#### How the Toyota data is made

- **Tools** (in `scripts/research/`, run on a computer, not part of the
  website): `carsensor-crawl.mjs` downloads catalogue pages into a cache
  (politely: 3 at a time with pauses; robots.txt allows /catalog/);
  `build-carsensor.mjs` turns the cache into spec files using the model list
  in `toyota-models.mjs`; `commons-photos.mjs` adds Wikimedia Commons photos;
  `names-ja.mjs` is the Japanese → English dictionary for grade names.
- **Every trim on Carsensor is a grade.** A trim sold in several facelift
  periods is kept once, with the specs of its latest period. Engine sizes are
  compared to the nearest 50 cc (Carsensor lists the same engine as 1494 and
  1496 cc). The engine size in front of grade names ("1.5 A15") is dropped when
  every grade stays unique without it.
- **Left out on purpose:** Welcab (wheelchair, swivel and lift-up seat)
  conversions and driving-school cars. They are special-purpose conversions of
  a grade, not grades customers compare, and would double some lists.
- **Fuel economy:** one test per generation where possible (the one most of its
  trims have), so "Best" can be marked. Cars from before 1991 used the old
  "10 mode" test, which isn't stored, so their economy is empty.
- **Dimensions are empty:** Carsensor rounds them to 10 mm (1695 mm shows as
  1.70 m), and rounded values are not stored.
- **Grade names:** Japanese names are translated with the dictionary, using
  Toyota's English spelling where known. Names to check (spelling not
  confirmed): Corolla Axio "Luxel Simplea", Starlet "Soleil L Can", Corolla
  Fielder "X Light", Carina "Jun", Aqua "Lilvie", Vitz "F Amie".
- **Photos:** the generation's Commons category is found automatically
  (preferring categories named with the generation or chassis code; categories
  of other models such as "Yaris Cross" are skipped), then one exterior front,
  one exterior rear and one interior photo are chosen. Engine bays, details,
  modified cars, prototypes and photos showing two cars are skipped. Where
  Commons has only the twin model (Passo C10 = Daihatsu Boon), the twin's photo
  is used. Please look over the photos before publishing.

#### Not covered by the Japanese catalogues

Carsensor's (and carview's) catalogue starts in about 1987–1989. These
generations sold from 1980 are not in it and need another source; they are
listed at the end of the Toyota work below.

#### Toyota progress

- Batch 1 (Starlet, Corolla, Corolla Axio, Corolla Fielder, Sprinter): built,
  imported as "Needs review". Not in the catalogue: Starlet P60 / P70, Corolla
  E70 / E80, Sprinter E70 / E80 / E90.
- Batch 2 (Carina, Corona, Premio, Allion, Belta): built, imported as "Needs
  review". Not in the catalogue: Carina A60 / T150, Corona T140 / T150.
- Check a batch is in the database with
  `npx tsx --env-file=.env.local scripts/research/check-db.mts <file> …`
  (model, every generation, grade counts and status).
- Batch 3 (Prius, Camry, Mark II, Mark X, Crown): built, imported as "Needs
  review". Crown: the Royal, Athlete and Hybrid ranges of one generation are
  one generation (grade names say "Athlete" / "Hybrid"); the S130 / S150
  pillared sedan is in the same generation as "Sedan …"; the 1999–2007 Crown
  Estate, the 2001–2019 Crown Sedan (XS10, taxi body) and the four 2022–
  bodies (Crossover, Sedan, Sport, Estate) are their own generations. Crown
  Majesta comes later as its own model. Not in the catalogue: Camry V10,
  Mark II X60 / X70, Crown S110 / S120.
- Batch 4 (Chaser, Cresta, Platz, Probox, Succeed): built, imported as "Needs
  review". Probox / Succeed: the van and the 2002–2014 wagon ("Wagon …"
  grades) are one model; the 2014 facelift (NCP160, hybrid from 2018) is its
  own generation XP160. Platz 1.3 was sold only with 4WD. Not in the
  catalogue: Chaser / Cresta X60 / X70.
- Grade names always start with the engine size ("1.5 Hybrid DX", not
  "Hybrid 1.5 DX").
- Batch 5 (WiLL Vi, WiLL VS, WiLL Cypha, Raum, Porte, Ractis, Auris): built,
  imported as "Needs review". The three WiLL cars are separate models.
  Uncertain names: Porte "à la Mode Deux / Trois", Auris "Char's Custom
  Auris" (Gundam tie-in).
- Batch 6 (Wish, Prius Alpha, Caldina, Corsa, Tercel): built, imported as
  "Needs review". Where a grade's 4WD was sold with two gearboxes but its 2WD
  with one, the second 4WD is its own grade ("2.0 CZ 4WD" next to "2.0 CZ").
- Batch 7 (ist, bB, Corolla Rumion, Corolla Runx, Allex): built, imported as
  "Needs review". Photos for batches 1 and 2 imported (Corona Premio T210 has
  none on Commons).
- Batch 8 (Corolla Spacio, Spade, Funcargo, Corolla Wagon, Corolla Touring):
  built, imported as "Needs review". Corolla Wagon is the 1991–2002 E100
  wagon; Corolla Touring the 2019– E210 wagon.
- Batch 9 (Sienta, Isis, Roomy, Tank, FJ Cruiser, Crown Majesta): built,
  imported as "Needs review". Roomy and Tank are the same car sold by two
  Toyota dealer chains (Tank ended 2020); both are listed.
- Batch 10 (Estima, Estima Emina, Estima Lucida, Alphard, Vellfire): built,
  imported as "Needs review" (checked: 12 generations, 451 grades). Estima
  Emina and Lucida are the narrow-body XR10 Estimas, kept as their own models.
- The database is a local Supabase (`npx supabase start`), so Docker Desktop
  must be running before `npm run import-specs` ("fetch failed" otherwise).
  The import does not stop on "fetch failed", so always run `check-db.mts`
  afterwards.
- Batch 11 (Land Cruiser, Land Cruiser Prado, Harrier, C-HR, Corolla Cross,
  Rush, Vanguard, Kluger, Hilux Surf, RAV4, Raize, Yaris Cross): imported as
  "Needs review" (checked: all 12 files, 35 generations).
- Batch 13 (Noah, Voxy, Esquire, Townace, Liteace, Hiace): built and
  imported as "Needs review" (checked: 7 files with Hilux, 22 generations,
  1,377 grades). Hiace H100 (1989–2004) and H200 (2004–, including KDH) each
  join the wagon ("Wagon …"), van ("Van …") and commuter ("Commuter …")
  pages; factory special vans (freezer, lift, insulated) are grades. One H100
  trim pair kept the same name, so the second is "2.0 Commuter DX (5MT,
  1RZ-E) 2"; check it in the admin. Townace Noah and Liteace Noah (1996–2001) are the R40
  generation of Townace / Liteace ("Noah …" grades); vans are "Van …" grades,
  wagons "Wagon …". Liteace 1988–1996 is split by chassis code into M30
  (CM3x / KM3x / YM3x / M4x) and R20 (the Townace twin, CR / KR / YR).
  Name to check: Liteace Noah "Excerv" (エクサーブ).
- Batch 14 (Hilux): built and imported as "Needs review". Photos: Commons
  has none for Hilux N80 / N140 and only interiors for AN120 / AN220. N80 = 1988–1997
  (LN / YN 80–110), N140 = 1997–2004 Sports Pickup and work trucks, AN120 =
  2017– GUN125 (Hilux Revo; the "Revo Rocco Edition" is a grade), AN220 =
  2026– GUN226 (generation code to check).
- The Carsensor page cache is in
  `C:\Users\KMN IT\AppData\Local\Temp\claude\s\805402220421\scratchpad\cache`
  (pass it as `<cacheDir>`; it is temporary, so it may be cleared).

- Batch 15 (Regius, Touring Hiace, Regius Ace, Granvia, Grand Hiace, Hiace
  Truck, Townace Truck, Liteace Truck): built and imported as "Needs review"
  (checked: 8 files, 14 generations, 675 grades). Carsensor spells two
  addresses oddly: `grand_hoace` (Grand Hiace), `townace_track` /
  `liteace_track` (the trucks).
  - **Regius**: sold as Hiace Regius 1997–1999 and Regius 1999–2002 (RCH4x /
    KCH4x); both pages make one generation, H40. Touring Hiace is its twin
    (H40, 1999–2002). Granvia (1995–2002) and its twin Grand Hiace (1999–2002)
    are XH10.
  - **Regius Ace** is the Hiace van under another name: H100 (1999–2004) and
    H200 (2004–2020; the name ended in May 2020 when every Toyota dealer could
    sell the Hiace).
  - **Hiace Truck**: Carsensor's one page mixes two generations. Split by
    chassis code: H80 = LH8x / LH9x / YH81 (1985–May 1995, confirmed by the
    Gulliver catalogue); Y100 = LY1xx / YY1xx (1995–2001, the Toyoace / Dyna
    1-tonner sold as Hiace Truck, Wikipedia ja).
  - **Townace / Liteace Truck**: split by chassis code, with the Carsensor
    periods agreeing: M50 = YM5x / 6x, CM5x / 6x, KM51 (1986–1999); M70 =
    KM7x / 8x, CM7x / 8x (1999–2007); S400 = S402U / S412U (+ S403U / S413U
    1.5 from Sept 2020). The codes M50 and M70 are named after the chassis
    codes; Wikipedia gives no series name for these trucks. The Townace
    Truck is still sold (toyota.jp); the Liteace Truck page is gone (end 2020,
    as for the Liteace van).
  - Names to check: Granvia "Extage" (エクステージ), Hiace Regius "Wind
    Tourer" (ウインドツアラー).
  - No photos yet for batch 15 (step 4).
- Batch 16 (Dyna, Toyoace): built and imported as "Needs review" (checked:
  2 files, 8 generations, 989 grades: Dyna 481, Toyoace 508). How the
  generations were split is under "Dyna / Toyoace generations" below.
  Carsensor has few trims for the 2011– U600 (Dyna 18 grades, Toyoace 9).

- Batch 17 (Fortuner, RAV4 XA40) and batch 18 (Rush F800): hand-entered
  with `scripts/research/manual-batch-17-18.mjs` (each value's source is in
  the script) and imported as "Needs review" (checked: Fortuner AN150 4
  grades, RAV4 XA40 10, Rush F800 2). These generations are not on Carsensor,
  so each grade's description names its market.
  - **Fortuner AN150** (2015–): Toyota Australia grades GX (6AT and 6MT), GXL,
    Crusade, all 4WD. Automatics have the 2020 facelift specs (150 kW / 500
    Nm, CarExpert 2021 pages; the 2024 pages list no variants); the GX manual
    has 2015 specs (130 kW / 420 Nm), the only manual found. Thai grades were
    not used: no Toyota Thailand spec sheet could be read and the press reports
    disagree.
  - **RAV4 XA40** (Australia 2013–2018): GX, GXL, Cruiser with 2.0 petrol
    (2WD), 2.5 petrol and 2.2 diesel (4WD), 2018 specs. CarExpert gives the
    2.0 engine as 3ZR-FE. Combinations sold only before 2018 were not checked.
  - **Rush F800** (2018–): UMW Toyota Malaysia grades G and S (1.5, 4AT, rear
    drive, 7 seats), paultan.org spec pages. Power is the launch article's 105
    PS (77.2 kW); the spec pages say 104 hp.
  - **Rebuilding:** `build-carsensor.mjs` rewrites `toyota-rav4.json` and
    `toyota-rush.json` from the cache and drops XA40 / F800. After a rebuild,
    run `node scripts/research/manual-batch-17-18.mjs` again.
  - Photos: Fortuner AN150 and Rush J200 / F800 have Commons photos. The RAV4
    photo search stalled for over 10 minutes and was stopped, so no RAV4
    generation has photos yet.

#### Dyna / Toyoace generations

Carsensor has one page per model (`dyna/F001`, `toyoace/F001`) mixing every
generation since 1988, with the same period on every trim, so each trim is
put in a generation by its chassis code. The list follows Wikipedia (ja: トヨタ・ダイナ,
トヨタ・トヨエース; en: Toyota Dyna, Toyota ToyoAce), which names each
generation by the "U" (2–4 t) and "Y" (1–1.5 t) series in the chassis code:

| Generation | Years | Chassis codes |
| --- | --- | --- |
| U60 (5th) | Dyna 1984 / Toyoace 1985 – 1995 | BU6x–9x, WU7x–9x, YU60 (U60–U90); LY5x / 6x, YY61 (Y50 / Y60) |
| U100 (6th) | 1995 – 2001 | BU1xx / 2xx, RZU100 (U100–U200); LY1xx, YY1xx (Y100); FB4J / FB5B (3 t) |
| U300 (7th) | 2 t 1999 – 2011, 1 t 2001 – now | BU3xx / 4xx, XZU3xx–5xx, TRU, RZU3xx (U300–U500); LY2xx, YY2xx, RZY, TRY, KDY, GDY (Y200) |
| U600 (8th) | 2011 – now | XZU6xx / 7xx (7xx = hybrid), XZC6xx |

- GDY231 / GDY281 (1GD diesel, from August 2021) were a partial change of the
  Y200 1-tonner, not a new generation (Toyota parts catalogue; the July 2021
  change was reported as a partial improvement), so they are in U300.
- Toyoace was sold until March 2020, so its U300 and U600 end in 2020.
- Every Dyna and Toyoace trim on Carsensor matched exactly one rule: none
  were left out.

#### Toyota: what is left

Done so far: batches 1–18. Left, in this order (step 3 sources: Toyota
regional sites and brochures first, then reliable spec databases and
Wikipedia; grade names as sold in that market; never guess; add new
generations to a script like `manual-batch-17-18.mjs`):

1. **Fortuner AN50 / AN60** (2004/05–2015) and **Hilux Vigo** (2004–2015).
   Toyota's newsroom pages give no specs, and the press reports read
   disagree (power, gearboxes, 2WD / 4WD by grade), so a Toyota brochure or
   a full per-variant spec database is needed (e.g. CarExpert / Redbook for
   Australian Hilux 2005–2015, or paultan.org research pages for Malaysian
   Hilux Vigo and Fortuner).
2. **Hilux Revo outside Japan** (Thai grades, including Rocco; the Japanese
   "Revo Rocco Edition" grade is already in AN120).
3. **Land Cruiser 40** (BJ40, FJ40 and related, 1960–1984). Wikipedia gives
   engines and wheelbases but does not tie power figures (the F engine has
   three) or sizes to chassis codes, and Toyota's history pages had no specs
   (landcruiser.toyota.com reset the connection; try again).
4. **Hilux before 1988** (RN / LN 30–60), **Stout**, **Coaster**, **Hiace H50
   and earlier**, **Townace / Liteace before 1988**.
5. **Earlier car generations**: Starlet P60 / P70, Corolla E70 / E80,
   Sprinter E70 / E80 / E90, Carina A60 / T150, Corona T140 / T150, Camry
   V10, Mark II X60 / X70, Crown S110 / S120, Chaser / Cresta X60 / X70.
6. **Photos** (step 4): run `commons-photos.mjs` one file at a time (a long
   run can stall) on: RAV4 (all generations), batches 3–10, Starlet, Premio
   T240 / T260, Hilux N80 / N140, batch 15 (Regius, Touring Hiace, Regius
   Ace, Granvia, Grand Hiace, Hiace Truck, Townace / Liteace Truck) and batch
   16 (Dyna, Toyoace; no `commons` names yet), then import again. Commons
   may not have photos of the trucks.
7. Before an import, check Docker Desktop is running (`docker ps`); right
   after it starts, the first import can fail with "Could not query the
   database for the schema cache": wait a minute and run it again.

#### Nissan

Made the same way as Toyota, with the same grades rule. The model list is
`scripts/research/nissan-models.mjs` (`models.mjs` joins it to the Toyota
list for `build-carsensor.mjs` and `commons-photos.mjs`). Carsensor's Nissan
pages are cached under `nissan/` in the same cache folder as Toyota.

- **Tool changes:** 4WD trims named "ATTESA" or "e-4ORCE" are paired with
  the 2WD trim of the same name, like "Four" (e.g. Sunny "1.8 SSS" and
  "1.8 SSS ATTESA 4WD" are one grade with a 2WD and a 4WD variant). Nissan's
  welfare conversions (Life Care Vehicle, Anshante, Chair Cab, Driving
  Helper, transfer types, "Mighty Grip" driver grip) are left out like Welcab.
  The photo script searches "Nissan <model>" for Nissan files.
- **Sri Lankan names:** Sunny B13 / B14 / B15 have `localName` FB13 / FB14 /
  FB15. FB11 and FB12 (B11 / B12, 1981–1990) are not on Carsensor and come
  in hand-researched batch 13.
- Batch 1 (Sunny B13 / B14 / B15, Sunny Truck B120, Bluebird U12 / U13 /
  U14, Bluebird Sylphy G10 / G11, Sylphy B17): built and imported as "Needs
  review" (checked: 5 files, 10 generations, 318 grades). All have Commons
  photos.
- Batch 2 (Pulsar N14 / N15, Presea R10 / R11, Tiida C11, Tiida Latio C11,
  Latio N17): built and imported as "Needs review" (checked: 5 files, 7
  generations, 216 grades). All have Commons photos; Tiida Latio's are from
  "Nissan Tiida (C11) sedan", with the front photo chosen by hand (the
  automatic pick was a street scene). Pulsar N14 joins the
  hatchback and sedan pages (doors in the name tell them apart); N15 joins
  the sedan and the Pulsar Serie hatchback ("Serie …" grades). Latio N17 is
  the car sold as Sunny N17 / Almera / Versa abroad.
- Names to check (spelling not confirmed from a Nissan source): Bluebird
  "Eprise" (エプリース), Sunny "Splend" (スプレンド), Presea "Refina"
  (レフィナ), Pulsar Serie "Lezzo" (レッツォ).
- **New spec fields** (model codes, tyre and wheel sizes, leather seats, body
  colours) were added to batches 1–2 with `enrich-carsensor.mjs` (it now
  reads the joint Toyota + Nissan list in `models.mjs`; 534 of 534 grades
  matched). Batches 3 onwards get them from `build-carsensor.mjs` directly.
  Nissan colour words were added to `colours-ja.mjs`; colour names it can't
  split keep only the Japanese name (122 of 10,664, e.g. スペクトルブルー,
  グラスグリーン, セトブルー, and Carsensor typos such as "グリ ン").
- **More 4WD pairing (grades.mjs):** Nissan's "-four" ("14e-four") and a "4"
  on the grade name right before "4WD" ("20L4 4WD", "G-4 4WD") now mark the
  4WD version of a grade. Because of this, Bluebird Sylphy G10 "18Vi-4 4WD"
  became the 4WD variant of "18Vi" (the file was rebuilt; the old separate
  grade was removed with `--prune`). Where the 4WD had a different engine
  (Wingroad / AD 1.8 4WD, March K12 1.4 e-four) it stays its own grade.
- **More welfare trims left out:** passenger slide-up seat (助手席スライドアップ
  / スライドUP), assist grip, boarding grip, strap grip, safety grip package
  and auto step trims.
- Batch 3 (March K10 / K11 / K12 / K13, Note E11 / E12 / E13, Note Aura
  FE13, Leaf ZE0 / ZE1 / ZE2, Dayz B21W / B43W, Dayz Roox B21A, Roox ML21S /
  B40A / BB1A): built and imported as "Needs review" (checked: 7 files, 17
  generations, 566 grades). Every generation has Commons photos; Note Aura
  FE13 and Dayz B21W have only an interior photo (Commons search found no
  exterior; pick by hand).
- Batch 4 (Wingroad Y10 / Y11 / Y12, AD Y10 / Y11 / Y12, Avenir W10 / W11,
  Primera P10 / P11 / P12, Cefiro A31 / A32 / A33): built and imported as
  "Needs review" (checked: 5 files, 14 generations, 660 grades). Every
  generation has Commons photos (front and rear; few have an interior).
  Cefiro A33's are of the Taiwan-built A33 (same body).
  AD Y10 joins the AD Van and AD Wagon pages ("Wagon …" grades); AD Y12
  joins AD, AD Expert ("Expert …") and NV150 AD (2016–2021, the same van
  renamed). Primera P11 joins the sedan, wagon ("Wagon …") and Primera Camino
  ("Camino …"); P12 the sedan and wagon. Cefiro A32 joins the sedan and the
  Cefiro Wagon ("Wagon …"). Dayz / Roox second generations are named by their
  series code as Commons names them: B40W (chassis B43W–B48W)
  and B40A (B44A–B48A); the 2025 Roox is BB1A (BB1A–BB6A; Commons files it
  as "BA2"). Leaf ZE2 (2025–) is filed as an SUV (crossover body).
- Batch 5 (Laurel C33 / C34 / C35, Cedric and Gloria Y31 / Y32 / Y33 / Y34,
  Maxima J30, Teana J31 / J32 / L33): built and imported as "Needs review"
  (checked: 5 files, 15 generations, 576 grades). Every generation has
  Commons photos.
  Cedric / Gloria Y31 join the hardtop page and both sedan pages ("Sedan …"
  grades; the Y31 sedan was built until 2014, taxi versions included). The
  third Teana is L33 (the list said J33).
- Batch 6 (Skyline R32 / R33 / R34 / V35 / V36 / V37, Silvia S13 / S14 /
  S15, Fairlady Z Z31 / Z32 / Z33 / Z34 / RZ34): built and imported as
  "Needs review" (checked: 3 files, 14 generations, 484 grades). Every
  generation has Commons photos. Two colour names keep only the Japanese
  (ストラフィアブルー, ライトイングイエロー).
  Every Skyline generation joins the sedan and coupe pages ("Coupe …"
  grades). Carsensor's 2013– Skyline page also has the V36 sedan that was
  sold next to the V37: it is split by chassis code into V36. Skyline GT-R
  (R32–R34) is not included (it was not in the list).
- Batch 7 (Vanette C22 / S20 / S21, Vanette Truck S20 / S21, NV200 Vanette
  M20, Largo GC22 / W30, Prairie M11 / M12, Lafesta B30 / B35) and batch 8
  (Caravan E24 / E25 / E26, Homy E24, Serena C23–C28): imported on
  2026-12-20 with batch 9 (`check-db.mts` passed). Older note: On 2026-12-18 the
  database address did not resolve (the Supabase project looked paused or
  its address changed). Next session: make sure the project is running, then
  run `npm run import-specs -- nissan-vanette nissan-vanette-truck
  nissan-nv200-vanette nissan-largo nissan-prairie nissan-lafesta
  nissan-caravan nissan-homy nissan-serena` and `check-db.mts` on the same
  files before starting batch 9. Every generation has Commons photos.
  Vanette: Carsensor's first page mixes the last C22 Coach (1993–1995 only;
  the C22 from 1985 isn't in the catalogue) with the Bongo-based S20, split by
  chassis code. Vanette Truck photos are of its twin, the Mazda Bongo Truck
  (4th / 5th generation). NV200 Vanette joins the wagon and van ("Van …").
  Largo GC22 is the Vanette Largo page. Prairie M11 joins Prairie Joy ("Joy
  …"); M12 joins Prairie Liberty and Liberty ("Liberty …"). Lafesta Highway
  Star (2011–2018, Mazda Premacy CW) is filed as B35 (code to check).
  Caravan E24 / E25 join the Coach pages ("Coach …"); E26 joins NV350
  Caravan, the 2021– Caravan, both wagons ("Wagon …") and the Microbus
  ("Microbus …"). Homy E24 joins Homy Coach. Serena C23 joins Vanette Serena
  and Serena Cargo ("Cargo …").
- **Tool changes (batches 7–8):** Serena / NV200 "Step type" (ステップタイプ,
  the power-step welfare conversion) is left out like other welfare trims.
  Long grade names are still cut to 80 characters, but where that would make
  two names the same (Caravan freezer vans, kindergarten buses) the middle is
  cut instead ("… Long Body…Turbo (4-door, 5MT)") (`grades.mjs`).
- Names to check from batches 7–8: Largo "Umibozu" (ウミボウズ), "Grandage"
  (グランデージ), Prairie Liberty "Kitakitsune" (キタキツネ), Lafesta
  "Supremo" (スプレモ), Caravan "Planeta Roof" (プラネタルーフ), "Bikkuri
  Window" (ビックリウインドウ), Serena "Luxion" (ルキシオン), "Fino" (フィノ).
- Names to check from batches 5–6: Laurel "Serencia" (セレンシア), Silvia
  "Dia Selection" / "Dia Package" (ダイヤ…), Silvia "Almighty" (オールマイティ).
- More names to check: March K11 "C Sharp" / "E Flat" (Cシャープ / Eフラット),
  "Rafeet" (ラフィート), Roox "Rock Creek" (ロック クリーク, Commons spells it so), Note "Kagayaki
  Edition", Avenir "Salut" (サリュー), Cefiro "Excimo" (エクシモ), "Ecsaine
  Selection" (エクセーヌセレクション), Dayz "Rider" trims whose names Carsensor
  cut short ("Rider Highway Star X V Selection +SafetyII … -less Base").
- `commons-photos.mjs` saves a file only when it has finished all its
  generations, so do not stop it early; a run that stalls can be stopped and
  started again (generations with photos are kept). Never run two at once
  on the same file.
- Commons and the import's photo downloads can answer "too many requests":
  wait a few minutes and run the import again (it only fetches what failed).

- Batch 9 (2026-12-20, imported, `check-db.mts` passed): Elgrand E50 / E51
  / E52 / E53 (`elgrand` F001–F004; E53 is the 2026– e-POWER, 6 grades),
  Presage U30 / U31, Bassara U30 (the Presage U30's upmarket twin, chassis
  JU30), Patrol Y60 / Y61 (Carsensor `safari`; filed as "Patrol", alias
  "Safari", so the hand-researched Patrol generations can join the same
  file). Every generation has Commons photos (Bassara needed the category
  hint "Nissan Bassara").
- Names to check from batch 9: Presage "Pacifique" (パシフィーク), Elgrand /
  Safari "Field Base" (フィールドベース), Safari "Granroad" (グランロード),
  "Kingsroad" (キングズロード); Elgrand E51 "Black Leather Urban Sele"
  (ブラックレザーアーバンセレ, cut short by Carsensor, full name not confirmed).

- Batch 10 (2026-12-20, imported, `check-db.mts` passed): Terrano WD21 /
  R50 (R50 joins Terrano Regulus, "Regulus …"), X-Trail T30 / T31 / T32 /
  T33 (the T31 clean diesel DNT31 sold until 2015 is on Carsensor's T32 page
  and is moved to T31 by chassis code), Murano Z50 / Z51, Dualis J10 (alias
  Qashqai). Mistral (`mistral`) was not built (not in the requested list).
  Every generation has Commons photos.
- Tool change (batch 10): "2列車" / "3列車" (two / three rows of seats) become
  "2-Row" / "3-Row" (`grades.mjs`).
- Names to check from batch 10: Terrano "Astroad" (アストロード), "Starfire"
  (スターファイア), Murano "Bianero" / "Bianerosso" (ビアネロ / ビアネロッソ),
  "Arte" (アルテ), "Artero Set" (アルテーロセット), "Encore" (アンコール),
  X-Trail "Extremer" (エクストリーマー).

#### Nissan: what is left

Done so far: batches 1–10 imported. Still to do from the 15-model list
(2026-12-20): Juke F15 (`juke`), Kicks P15 / 2026– (`kix` F002–F003),
Datsun truck D21 / D22 (`datsun`) from Carsensor; Pathfinder, Navara,
Sentra, Almera (and Patrol 160 / 260 / Y62, Qashqai J11 / J12 into the
existing Patrol / Dualis files) hand-researched.
Left, in this order (2 batches per session; after
each session import, run `check-db.mts`, commit, push and update this list).
Carsensor addresses are in brackets.

7. Vanette (`vanette`, `vanette_track`, `nv200_vanette`, `nv200_vanette_van`;
   check the chassis codes to name the generations); Largo GC22 / W30
   (`vanette_largo`, `largo`); Prairie M11, Prairie Joy, Prairie Liberty,
   Liberty (`prairie`, `prairie_joy`, `prairie_liberty`, `liberty`); Lafesta
   B30 and Highway Star (`lafesta`, `lafesta_highwaystar`).
8. Caravan / Urvan E24 / E25 / E26 (`caravan` F001–F003, `caravan_coach`,
   `caravan_wagon`, `nv350_caravan`, `nv350_caravan_wagon`,
   `nv350_caravan_migrobus`); Homy E24 (`homy`, `homy_coach`); Serena C23 /
   C24 / C25 / C26 / C27 / C28 (`serena` F001–F006, `vanette_serena`,
   `serena_cargo`).
9. Elgrand E50 / E51 / E52 / E53 (`elgrand` F001–F004); Presage U30 / U31
   (`presage`); Bassara (`bassara`).
10. Safari / Patrol Y60 / Y61 (`safari`); Terrano WD21 / R50 (`terrano`,
    `terrano_regulus`); Mistral (`mistral`); X-Trail T30 / T31 / T32 / T33
    (`x-trail` F001–F004).
11. Murano Z50 / Z51 (`murano`); Dualis J10 (`dualis`); Juke F15 (`juke`);
    Kicks P15 and 2026– (`kix` F002–F003; F001 is the 2008–2012 Kix kei car);
    Datsun truck D21 / D22 (`datsun`).
12. Also common in Sri Lanka: Atlas (`atlas`, one page since 1991: split by
    chassis code like Dyna), Cube (`cube`, `cube_3`), Clipper / NV100 Clipper
    (`clipper`, `nv100_clipper`), Fuga (`fuga`), Stagea (`stagea`), Lucino
    (`lucino`), Moco (`moco`), Otti (`otti`), Sakura (`sakura`), Ariya
    (`ariya`).
13. Hand-researched (before Carsensor's catalogue): Sunny B11 (FB11) / B12
    (FB12), Bluebird 910 / U11, Skyline R30 / R31, Silvia S12, Laurel C32,
    Cedric / Gloria Y30, Prairie M10, Vanette C120.
14. Hand-researched (not sold in Japan or before 1987): Patrol 160 / 260 /
    Y62, Pathfinder, Datsun 620 / 720, Navara D21 / D22 / D40 / D23.
15. Hand-researched: Sentra, Almera, Maxima outside Japan, Urvan (export),
    Qashqai, Civilian bus (Carsensor lists no generations).
16. Final: import everything, `check-db.mts` on every Nissan file, print the
    table (model, generation, years, grades, photos) and the list of what was
    not found.

#### Honda

Made the same way as Toyota and Nissan. The model list is
`scripts/research/honda-models.mjs` (`models.mjs` joins it to the others).
Carsensor's Honda pages are cached under `honda/` in the cache folder
(this session: `C:\Users\KMN IT\AppData\Local\Temp\claude\s\030541225441\scratchpad\cache`;
it is temporary). Every Honda model uses **mergeBody**: a grade is the trim name
only, so gearbox and door versions are one grade, and 2WD / 4WD stay variants.
Officially separate model names sold alongside go into the same generation with
a prefix: Civic "Ferio …", "Coupe …", "Type R …", "GX …" (natural gas),
"Hybrid …"; Fit "Hybrid …" (GE); Freed "Spike …" (GB3) and "Freed+ …" (GB5);
CR-V "e:FCEV" (RS). The photo script now knows the Honda brand.

- **Batch 1** (Vezel RU / RV, Fit GD / GE / GK / GR, Grace GM, Civic SL / AG /
  EF / EG / EK / EU / FD / FB / FC / FL): built 2026-12-22.
  - Civic 1979–1987 (SL, 2nd generation; AG, 3rd generation "Wonder Civic") are
    not on Carsensor: entered by `manual-honda-batch-1.mjs` from Honda's own spec
    sheets (honda.co.jp/auto-archive/civic/…). The archive keeps the line-up when
    each model ended, so grades dropped earlier in a generation are missing.
    Honda gives 10-mode and 60 km/h fuel figures only, which the schema has no
    test for: fuel economy is left empty. Hondamatic counts as automatic. The
    1983–1987 5-door Civic Shuttle is left for the Civic Shuttle file (batch 7).
    The 1979–1983 Civic Country wagon is a grade ("1.5 Country") of SL.
  - Civic FB (9th generation, 2011–2015): Japan only had the Type R (FK2, from
    Carsensor). The sedan grades (1.8S, 2.0S, 2.0 Navi, 1.5 Hybrid) are
    Malaysian, from paultan.org research pages; engine codes and chassis codes
    are not given there and are left empty. Run `build-carsensor.mjs honda-civic`
    first, then `manual-honda-batch-1.mjs` (the rebuild drops the FB sedan grades).
  - Not covered: Civic 8th-generation European hatchback (FK / FN) and other
    export-only Civics.
- **Batch 2** (CR-V RD1 / RD4 / RE / RM / RW / RS, Insight ZE1 / ZE2 / ZE4 /
  RM7, Freed GB3 / GB5 / GT, Shuttle GG (Fit Shuttle) / GK): built 2026-12-22,
  all from Carsensor. CR-V RW has both "Hybrid EX" and "e:HEV EX" grades:
  Honda renamed Hybrid to e:HEV in 2020 and the catalogue lists both. RS starts
  in 2024 here (the Japanese e:FCEV; the e:HEV came to Japan in 2026). Insight
  RM7 is the 2026 electric Insight.
- **Names transliterated (no English spelling found from Honda; please check):**
  Fit "Number 1 Edition" (ナンバー1エディション), "Casa" (カーサ), "Maison"
  (メゾン), "Welcome Edition", "Fine Edition", "Fine Style"; Civic "Extra"
  (エキストラ), "Formula" (フォーミラ / フォーミュラ), "Quality Edition",
  "Clean Edition", "Car of the Year Award Commemorative Edition" (and the
  Japan COTY / RJC special edition), "INTRAC" (イントラック); Vezel
  "Brilliant" (ブリリアント); CR-V "Fullmark" (フルマーク), "Performa"
  (パフォーマ), "Navio" (ナビオ), "Smartscape", "Activescape", "Dressy",
  "Masterpiece"; Fit Shuttle "Fine Line" (ファインライン); Freed "Flex",
  "Just Selection", "AIR Biz" (エアー ビズ); Insight "Internavi Select",
  "Honda ON Limited Edition". Confirmed on Honda pages: "She's" (シーズ),
  "TRAILSPORT" (トレイルスポーツ). Nameless base trims are "Standard"
  (Carsensor's ベースモデル).

#### Honda: what is left

Done: batches 1–2. Next, 2 batches per session (Carsensor addresses in brackets):

3. City (`city`), Accord (`accord`, `accord_hybrid`, `accord_plugin_hybrid`,
   `accord_coupe`, `accord_aerodeck`, `accord_ca`, `accord_inspire`),
   Stepwgn (`step_wgn`), Odyssey (`odyssey`). Also check `grace` against City
   abroad and `jade`.
4. Airwave (`airwave`), Fit Aria (`fit_aria`), HR-V (`hr-v`), N-WGN (`n_wgn`).
5. N-Box (`n_box`, `n_box_plus`, `n_box_slash`), N-One (`n_one`, `n_one_e`),
   Stream (`stream`), Mobilio (`mobilio`, `mobilio_spike`).
6. Elysion (`elysion`), Crossroad (`crossroad`), Integra (`integra`,
   `integra_sedan`, `integra_r`, `integra_r_sedan`, `integra_sj`), Prelude
   (`prelude`, `prelude_inx`).
7. CR-Z (`cr-z`), Logo (`logo`), Life (`life`), Civic Shuttle / Orthia /
   Partner (`civic_shuttle`, `orthia`, `partner`, `civic_pro`).
8. Accord Wagon (`accord_wagon`, `accord_tourer`), Acty / Vamos (`acty`,
   `acty_truck`, `vamos`, `vamos_hobio`, `vamos_hobio_van`), ZR-V (`zr_v`),
   WR-V (`wr_v`).
9. Element (`element`), MDX (`mdx`).

## Seasonal themes (branch feature/seasonal-themes)

### Progress (update after every step; a new chat continues from here)

- [x] Step 1: database + admin "Seasonal themes" page + dashboard reminder
- [x] Step 2: public banner, animation layer, off button, preview, asset loader
- [x] Step 3: Christmas animation
- [x] Step 4: Sinhala and Tamil New Year animation (koha, erabadu, nakath, sound)
- [x] Step 5: Vesak animation
- [x] Step 6: Poson animation (+ dansala)
- [x] Step 7: /public/themes/README.md asset list, final checks (all steps done)
- [x] Step 8: Christmas without the hanging ornaments and the corner tree; dates 15–30 Dec
  (migration `20261217000001_christmas_dates.sql`)
- [x] Step 9: New Year theme (31 Dec–3 Jan, every year): fireworks, confetti, gold year,
  countdown to midnight and a 10 s finale (`kinds/NewYear.tsx`, migration
  `20261217000002_new_year_theme.sql`). Checked on desktop and phone with a faked
  browser clock (countdown, midnight, 2 Jan).

### How it is built

- **Table** `seasonal_themes` (migration `20261209000001_seasonal_themes.sql`).
  `kind` picks the animation (christmas, newyear, avurudu, vesak, poson, banner) and is
  also the asset folder name `/public/themes/<kind>/`. Avurudu nakath and the
  Poson dansala live in the `extras` JSON column.
- **Rules** are in `lib/themes.ts` (shared by server, admin and browser):
  Sri Lanka dates, "repeat every year", and "latest start date wins".
- **Admin:** `/admin/themes` (`components/admin/ThemesAdmin.tsx`, actions in
  `app/admin/actions/themes.ts`). Vesak/Poson banners refuse offer/discount
  words. The dashboard shows `ThemeDateReminder` for themes that do not
  repeat yearly when their dates passed or are within 4 months.
- **Starting data:** all five themes are switched on. Christmas (15–30 Dec),
  New Year (31 Dec–3 Jan) and Sinhala and Tamil New Year (8–20 Apr) repeat yearly. 2026's Vesak and Poson had passed
  when this was built (Dec 2026), so they start at the **2027** full moon
  weeks: Vesak 17–23 May 2027 (poya 20 May), Poson 15–21 June 2027 (full moon
  about 18 June; please confirm against the gazetted 2027 poya calendar).
  The Sinhala and Tamil greetings were written by the AI: please have them
  checked. No nakath times were added (enter the official ones each year).
- **Public data:** `lib/data/themes.ts` sends only switched-on themes that are
  in season or start within 40 days (usually an empty list). The browser
  picks the active one by today's Sri Lanka date, so themes start and stop on
  time even on cached pages.
- **Preview:** `/en?theme-preview=<id>` → the browser asks
  `/api/theme-preview?id=` which only answers for a logged-in admin.
- **Public runtime** (`components/themes/`): `SeasonalTheme.tsx` is the only
  always-loaded part (tiny). It lazy-loads `ThemeRuntime.tsx` (banner, layer,
  corner buttons, `themes.css`), which lazy-loads one file from `kinds/`.
  Banner height is published as `--theme-banner-h`; the navbar and `<body>`
  move down by it. The navbar has `data-season-anchor="navbar"` and
  `data-season-anchor="logo"` for decorations (Christmas hat).
  Layer z-index 39 (under the WhatsApp button and navbar), `pointer-events: none`.
  Reduced motion → banner only. Animation off / sound on / banner closed are
  remembered per theme id (local/session storage).
- **Assets:** `scripts/theme-assets.mjs` (runs before `dev` and `build`, or
  `npm run theme-assets`) writes `components/themes/asset-manifest.json`.
  `ThemeArt` / `useAssetImage` in `components/themes/assets.tsx` use the file
  if listed, otherwise the built-in SVG. Lottie (`lottie-web` light) is only
  downloaded when a `.json` asset exists.
- **Testing tip:** an uncommitted page `app/[locale]/theme-test/` (renders
  `ThemeRuntime` with `?kind=`) was used for headless-Chrome screenshots. It
  must NOT be committed; delete it when done.
- **New Year:** koha flies every 20–30 s (first after 2.5 s), alternating
  direction. Sound is off by default; the speaker button turns it on. It
  plays `/public/themes/avurudu/koha-call.mp3` if present, otherwise a soft
  synthesised two-note "koo-ooh". Nakath countdown and raban/kevum icons are
  in `Banner.tsx`.
- **Vesak / Poson:** CSS-only animations (slow sway 6–9 s, flame flicker
  2–3.5 s, glow breathing 7–12 s): no canvas, no sound, no flashing. The lamp
  row (`kinds/LampRow.tsx`, `art/lamps.tsx`) is shared and leaves the
  WhatsApp corner free.
- **Asset list** for the owner: `public/themes/README.md`.
- **Checks done:** `tsc --noEmit` and eslint clean; date rules tested
  (Sri Lanka midnight, Christmas year wrap, later start wins); headless
  Chrome screenshots of all four themes (desktop, narrow, si/ta). Production
  build: compiles and prerenders every page as static (●). On this PC the
  build's own type-check step ran out of memory (only ~1 GB free with
  Docker running), so it was verified with
  `next build --experimental-build-mode compile` then `generate`.
- **Not verified in a real browser session:** the admin page and Preview
  while logged in (no login was available to the AI). Please click through
  once.

### Every year (for the owner)

1. Christmas (15 Dec – 2 Jan) and New Year (8 – 20 Apr) repeat by
   themselves. Change them only if you want different days.
2. Vesak and Poson: in January, open **Seasonal themes**, click the pencil
   on Vesak and on Poson, and set the start and end dates for this year's
   full moon week (check the government poya calendar). The dashboard shows
   a reminder until the festival is over.
3. New Year: add this year's nakath times (Edit → Avurudu nakath) when the
   official list is published. Delete last year's.
4. Poson: update the dansala place, date and time if you hold one.

## Christmas: premium additions (owner images in /public/themes/christmas/)

- One canvas (`Sky` in `kinds/Christmas.tsx`) draws snow, the sleigh
  (`santa-sleigh`, ~every 55–65 s, first after 6 s, wave path, sparkle trail)
  and the SUV (`christmas-suv`, every 40–60 s, first after 18 s, bounce,
  kicked-up snow). Their timers use scene time, so they pause with the tab.
  Canvas images come from `useAssetImageOr` (owner file, else SVG text in
  `art/christmas.tsx`).
- Ornaments (DOM + CSS pendulums, shine sweep): 5/6/7 by intensity; on phones
  only the 3 edge ones. Tree (desktop only) sits left of the WhatsApp button.
- Snow caps are CSS (`christmas.css`): the navbar strip is portalled into
  the navbar (`NavbarSnow`); the home page cards get it via `data-season-anchor="home-cards"`
  (in `LatestArrivals.tsx`) and `html[data-xmas-deco]`, which is set only
  while the Christmas animation runs (so "animation off" removes it too).
  The card cap fades in with `@starting-style` + transition, because a CSS
  animation there was held back by the cards' GSAP scroll reveal.
- Everything fades in with `.xmas-in` (staggered `--in` delays).
- The fairy lights along the top of the navbar were removed at the owner's
  request (code and styles deleted); the navbar snow cap stays.

## New Year: premium additions (owner images in /public/themes/avurudu/)

- Koha (`kinds/Avurudu.tsx`): upper part of the screen, wave path, tilt from
  the path slope, 2.6 Hz bob + soft scale for a still image, mirrored by
  `scale(-1, 1)` when flying left. The call plays once at mid-screen if sound
  is on. First flight 0.7 s after opening, then every 20–30 s.
- Erabadu: one canvas, 3 depth layers (`LAYERS`). Far-layer blur is baked
  into per-layer sprites once (canvas `filter`; browsers without it just get
  sharp flowers). Shared gentle wind (`wind(t)`). On opening the flowers start
  just above the screen and enter over the first seconds, after the koha.
- Kiri ithiruma (bottom left) and onchilla (bottom right, left of WhatsApp):
  desktop only, CSS only. The onchilla image is drawn twice: the top 17%
  (branch) stays still, the rest swings from 50% / 14%.
- Gokkola strip: SVG portalled under the navbar; each flap sways (position is
  on an outer `<g>` because the CSS rotate replaces the SVG transform).
- Banner: raban beat and kevili tray (`Banner.tsx`); the beat only runs while
  `html[data-avu-deco]` is set (animation on, no reduced motion).
- Testing note: headless Chrome renders only a few frames a second, so canvas
  scene time runs slowly in screenshots. Use long `--timeout` values.

## Vesak: premium additions (owner images in /public/themes/vesak/)

- Lanterns (`kinds/Vesak.tsx`): 5/6/7 by intensity, 3 on phones (near the
  edges, `MOBILE_SPOTS`), cycling octagon / star / bucket. Strings start behind
  the navbar and have different lengths. Each lantern lowers in over 2.2 s
  (`.vk-drop`), then swings as a pendulum (`.vk-lantern`, 6.5–9.5 s). The warm
  glow behind each breathes over 4–6 s.
- Paper tails: the art is drawn twice and cut at a "seam" (`KINDS[].seam`,
  one value for the owner's image, one for the built-in SVG). The lower copy
  is skewed with its origin on the seam, so the join never moves.
- Lamps (`kinds/LampRow.tsx`, shared with Poson): the flame and its glow are
  now drawn by code on top of the lamp art at the wick (`IMAGE_FLAME_AT` for
  pahana.webp, `PAHANA_FLAME_AT` for the SVG). Uneven per-lamp flicker in
  height and brightness, no flashing. With `ignite` (Vesak only, 2.3 s) the
  lamps warm up and light one by one from the centre outwards. `startGap`
  keeps the lotus corner free on desktop.
- Lotus: bottom left, 140 × 120 px, desktop only, soft glow and slow sway.
- Lotus petals: one canvas with 3 depth layers, drawn from SVG
  (`PETAL_SVGS`, pink and white). Sparse: `particleCount(10)`, slow fall
  (7–20 px/s). They fade in at 3.2 s.
- Golden glow: `.vk-glow`, fades in, then breathes over 12 s.
- Testing note: in headless Chrome the CSS clock also crawls, so entrance
  animations with a delay look unstarted. To check the settled look, set
  `animation-delay: -20s !important` on the entrance classes temporarily.

## Poson: premium additions (owner images in /public/themes/poson/)

- Shared with Vesak now: `kinds/Lanterns.tsx` + `lanterns.css` (hanging
  lanterns: lower-in, pendulum, breathing glow, tails cut at a seam and
  skewed), `kinds/Petals.tsx` (3-layer canvas petals; uses
  `<theme>/lotus-petal.*`, else the SVG petals) and `kinds/CornerLotus.tsx`.
  Vesak's petals now use `vesak/lotus-petal.webp`.
- Moon: fades in and rises 14 px over 4 s; wide glow breathing over 9 s.
- Mihintale: 35 % opacity, bottom left, sinks up to 40 px as the page
  scrolls (rAF-throttled scroll listener, `Hill`); hidden under 640 px.
- Lanterns: `poson-lantern`, 3/4/5 by intensity, 2 on phones, kept left of
  the moon (`spread` 4–76 %). Lower in at 1.2 s.
- Lamps: `LampRow` with `brassCentre` (odd count, at least 3; brass lamp
  with two code-drawn flames at `BRASS_FLAMES_AT`, the same spots on the
  image and the SVG) and `endGap` to keep the lotus corner free. They light
  from the centre (the brass lamp first) at 3.6 s.
- Lotus: bottom right, left of WhatsApp, desktop only. Petals fade in at 4.4 s.
- Banner: `dansala` image (or `DansalaIcon`) inside `DansalaInfo`, which is
  only rendered when the admin filled in the dansala details.
- Opening order: moon (0 s) → lanterns (1.2 s) → lamps (3.6 s) → petals.

## Chassis Number Check (branch feature/chassis-lookup)

### Progress (update after every step; a new chat continues from here)

- [ ] Step 1: model codes, tyres, interior, colours added to the grade specs
- [ ] Step 2: colour codes table + admin page with CSV import
- [ ] Step 3: public page /[locale]/tools/chassis-check

Notes for the next chat:
- The Carsensor cache still exists at
  `C:\Users\KMN IT\AppData\Local\Temp\claude\s\805402220421\scratchpad\cache`
  (29,157 Toyota pages, 116 slugs). Aqua, Vitz, Yaris, Passo and Fortuner are
  not in it (they were built from `_all-trims`).
- Plan for step 1: `scripts/research/enrich-carsensor.mjs` rebuilds the grades
  in memory from the cache and copies only the new fields into the existing
  JSON files (grade matched by name, variant by 2WD/4WD), so nothing else in
  the files changes.
- Carsensor has: 型式 (model code, e.g. DBA-NZT260), タイヤサイズ 前/後,
  標準色 / オプション色 (Japanese colour names, no colour codes), 本革シート.
  It has no interior colour and no seat material other than leather.
  Dimensions are rounded to 10 mm there, so they stay empty.

## Customer tools (branch feature/customer-tools)

### Progress (update after every phase; a new chat continues from here)

- [x] Phase 1: "Royal Certified" inspection report
- [x] Phase 2: Hybrid and EV battery health (+ draft article)
- [x] Phase 3: "Which car suits me?" quiz (/tools/car-finder)
- [x] Phase 4: 5-year cost of ownership calculator (/tools/ownership-cost)
- [x] Phase 5: Happy customers gallery
- [x] Phase 6: Digital service book and reminders (**gap:** the buyer page
  `/[locale]/service-book/[token]` was never built; see Phase 6 below)
- [x] Phase 7: Auto reels for social media (branch feature/auto-reels)

Rules for every phase: type check (`npx tsc --noEmit`; run `npx next typegen`
first after adding a route), lint, commit, push, update this list.
`npm run lint` is clean (the 2 old errors in
`scripts/research/check-plate-fields.mts` were fixed).

**Apply the migrations** in `supabase/migrations/` (newest:
`20261220000001_reel_music.sql`) to the live database before
deploying this branch: the website now reads `vehicles.certified`, so pages
that list vehicles fail until the migration has run. On 2026-12-18 the
Supabase project address did not resolve (paused?), so nothing here has been
tried against the real database yet.

### Phase 1: Royal Certified inspection report

- **Admin:** Vehicles › Edit vehicle › "Royal Certified inspection" (below the
  vehicle form; it has its own Save button, and appears once the vehicle has
  been saved). 13 items (exterior paint, body and rust, tyres, engine,
  gearbox, OBD scan, suspension, brakes, AC, electrics, interior, underbody,
  documents), each Pass / Attention / Fail (tap again to clear), a short note
  in EN / SI / TA (empty = English) and up to 12 photos. Extra fields: paint
  thickness per panel (13 panels, microns, optional), tread depth and tyre
  year for 4 tyres + spare, and the document check (registration checked,
  number of owners, original book).
- **Complete = certified:** when every item has a result and the inspector
  name and date are filled in, the save marks the inspection complete and a
  database trigger sets `vehicles.certified`. Only then do the badge (vehicle
  cards, vehicle page) and the public report appear. A complete inspection
  with Fail items is allowed (the admin shows a warning); the report shows
  them openly. "Delete report" removes it, its photos and the badge.
- **Score:** Pass = full marks, Attention = half, Fail = none, out of 100.
- **Table** `vehicle_inspections` (one row per vehicle, deleted with the
  vehicle). The public can read only complete reports of published vehicles
  (Row Level Security). Photos are in the `media` bucket under
  `vehicles/<id>/inspection/`; removed photos are deleted on save, and all of
  them when the vehicle is deleted.
- **Vehicle page:** "Inspection report" section with the score ring, every
  item, photos opening full screen (swipe / arrow keys), paint and tyre
  tables, and the document check. The badge next to the brand jumps to it.
- **Download PDF:** opens `/inventory/<slug>/inspection-report`, a white,
  A4-friendly version with the logo; its button opens the print dialog,
  where "Save as PDF" downloads it. A PDF library was not used because they
  can't shape Sinhala and Tamil text; the browser can. That page is
  `noindex`.
- **Inventory:** "Royal Certified only" filter (shown once at least one
  vehicle is certified).
- Translations to check: the Sinhala and Tamil item and panel names in
  `messages/si.json` / `ta.json` under `inspection`.

### Phase 2: Hybrid and EV battery health

- **Admin:** Vehicles › Edit vehicle › "Battery health", shown only when the
  vehicle's fuel is Hybrid or Electric (save the fuel type first). Electric:
  check date, capacity bars out of 12 (Nissan Leaf) and / or state of health %
  (one of them is required). Hybrid: check date, test result (Excellent /
  Good / Fair / Weak), optional health % if the tester gives one. Both: notes
  in EN / SI / TA and one photo of the test screen.
- **Vehicle page:** "Battery health" card with a half-circle gauge (green 75
  and up, amber 50–74, red below 50), the 12 capacity bars for electric
  vehicles, the result, notes, the check date and the photo (opens full
  screen). Gauge value: health % if given, otherwise bars (12 = 100%), or the
  hybrid result (Excellent 95, Good 80, Fair 60, Weak 35).
- **Table** `vehicle_battery_checks` (one row per vehicle). The public sees it
  only for published hybrid / electric vehicles. Photo in `media` under
  `vehicles/<id>/battery/`; deleted when replaced, removed or the vehicle is
  deleted.
- **Article (draft, for you to review):** "How to check the battery of a
  used Aqua, Prius or Leaf before you buy", in English, Sinhala and Tamil,
  category Vehicle Guides, address `/articles/check-used-aqua-prius-leaf-battery`.
  The migration adds it as a draft (Admin › Articles). Add a cover image and
  publish it; the battery card links to it automatically once it is
  published. Please check the Sinhala and Tamil wording, and the facts in it
  (Leaf bars: the first bar goes at about 85% health, then about 6–7 points
  per bar; apps named: Dr. Prius, Hybrid Assistant, LeafSpy).

### Phase 3: "Which car suits me?" quiz (/tools/car-finder)

- **Page:** `/[locale]/tools/car-finder`, first in the Tools menu and the
  sitemap (it is in `TOOLS` in `lib/tools.ts`). 7 questions, one per screen
  with big buttons: budget, family size, daily distance, roads, fuel, body
  type, what matters most. A Back button and a progress bar.
- **Results:** the top 3 models (the best generation of each), each with its
  match %, up to 3 "why it suits you" reasons, a link to its Grade Comparison
  page, and matching vehicles from our stock (same brand, model name at the
  start of the vehicle's model, e.g. "Vezel" → "Vezel Z Hybrid"). No stock =
  "Find one for me" (Find a vehicle form).
- **Share:** the answers are in the address (`?b=5to8&f=3-4&d=…`), so the
  link opens the same results. "Share on WhatsApp" (any contact) and "Copy
  link".
- **Rules** (`lib/car-finder.ts`): each part scores 0–1 and the match % is the
  weighted average. Budget: the generation's price range (Models & grades ›
  generation › price) against the band; no price = neutral. Seats: enough for
  the family. Fuel and body type: also filters (relaxed only when nothing
  matches). Fuel economy: best km/l, 8 km/l = 0 up to 25 km/l = 1, electric =
  best (except over 100 km a day); counts up to 2× for long distances. Roads:
  city prefers compact (hatchback or up to 1500 cc); village / hill prefer
  SUV, pickup or 4WD, and hill country also wants 1300 cc+, hybrid or
  electric. Ground clearance is not in the specs data, so body type and 4WD
  stand in for it. What matters most: fuel saving = economy; comfort =
  sedan / SUV / minivan, 1500 cc+; space = 7+ seats or van / minivan / wagon /
  SUV; low maintenance and resale = the brand lists below.
- **Admin:** Tools › Car finder quiz: the 7 weights (0–10, 0 = off) and the
  "low maintenance" and "resale value" brand lists. Stored in `settings`
  (key `car_finder`); defaults come with the migration.
- **Data:** database view `car_finder_generations` (one row per generation,
  summing up its published grades; it respects Row Level Security). Only
  published generations appear. Filling in generation price ranges in
  Models & grades makes the budget question much more useful (most are
  empty now).
- Translations to check: `tools.finder` in si / ta. The Tamil budget answers
  use lakhs and crores (ரூ. 50 – 80 லட்சம்); change them to மில்லியன் if you
  prefer.

### Phase 4: 5-year cost of ownership calculator (/tools/ownership-cost)

- **Page:** `/[locale]/tools/ownership-cost` (in the Tools menu after the fuel
  calculator). Yearly distance (with 10k / 15k / 20k / 30k buttons) and up to
  3 vehicles, each chosen from our stock or from any published model
  generation. The choice fills in price, fuel, km/l, engine cc, body type and a
  usual wheel size; every value can be changed (price must be entered when a
  model has no price range).
- **Results:** a card per vehicle (5-year total, per year, running costs,
  value after 5 years) with "Cheapest to own" on the lowest total; a stacked
  bar chart of the 5-year total by type (hover a segment for its amount;
  colours checked for colour-blind readers on the dark panel); and a table
  per vehicle with every year and the total. A clear "these are estimates"
  note with the dates the rates and the fuel prices were last updated.
- **Rules** (`lib/ownership-cost.ts`): fuel = km ÷ km/l × the admin fuel
  price (petrol 92 for petrol and hybrid, auto diesel for diesel; electric =
  kWh per 100 km × electricity price). Revenue licence = the cc band (hybrid:
  a % of the petrol fee; electric: one fee). Insurance = % of that year's
  value. Service = LKR per km by body type × a fuel %. Tyres = km ÷ tyre life
  × 4 × the price per tyre for the wheel size. Value after 5 years = price ×
  (1 − depreciation % for the body type + the fuel adjustment); the value
  falls by the same share each year (used for insurance). Total = running
  costs + value lost.
- **Admin:** Tools › Ownership cost rates: every rate above, plus licence
  bands you can add or remove. Saved in `settings` (key `ownership_costs`);
  saving sets the "last updated" date. **The starting values are examples,
  not official figures; please replace them** (especially the licence fees,
  which also differ by province). Until you save, the calculator uses the
  examples and shows no "last updated" date for the rates.
- No migration for this phase.

### Phase 5: Happy customers gallery

- **Admin:** Happy customers (main menu): add / edit / hide / delete
  stories. Fields: photo (customer with the vehicle or keys), first name,
  town, vehicle, delivery date, review in the customer's own words (and its
  language, so it is shown as written, not translated), star rating, and the
  required "Customer gave permission to publish" tick, plus "Show on the
  website".
- **Permission is enforced by the database:** a story can't be shown without
  permission (table check), and the public can only read stories that are
  shown and have permission (Row Level Security). Photos are in `media` under
  `customers/`; replaced or deleted photos are removed.
- **Public:** `/[locale]/happy-customers` (grid, in the footer and the
  sitemap) and a swipeable slider on the home page after "Why us" (up to 10
  newest; hidden until the first story is shown).
- **Structured data: none, on purpose.** Google does not allow review rich
  results for reviews a business collects and shows about itself on its own
  website ("self-serving reviews" for LocalBusiness / Organization), and
  marking them up can lead to a manual action. These stories are about our
  service, not about a product page, so there is no place on the site where
  review markup is allowed for them. Google reviews (Google Business
  Profile) are the place for star ratings in search.

### Phase 6: Digital service book and reminders

- **Admin:** Service books (main menu; the link was missing from the menu
  until Phase 7): a book per buyer with the vehicle, buyer name, phone, email,
  language, sale date, revenue licence and insurance expiry, next service date
  / km, and the service records (date, km, work done, cost, garage). Each book
  has a private link (long random token; "new link" makes the old one stop
  working), "Email the link" and a WhatsApp welcome message.
- **Reminders:** 14 days before the licence, insurance or service date. A
  daily Vercel cron (`vercel.json`, 02:30 UTC = 8.00 AM Sri Lanka) calls
  `/api/cron/service-reminders`, which emails each reminder once (needs
  `CRON_SECRET` in Vercel, see `.env.example`). Buyers without an email show in
  the admin's "Reminders due" list with a pre-filled WhatsApp message and a
  "Sent" tick. Emails carry a one-click unsubscribe (`/api/service-book/stop`).
- **Tables** `service_books`, `service_records`, `service_reminders_sent`
  (migration `20261218000005_service_books.sql`), admins only; the public
  side reads with the service key, by token only.
- **Gap (not built yet):** the buyer's page `/[locale]/service-book/[token]`
  (service history, the dates, and a button to turn reminders off).
  `getBookByToken()` and `stopRemindersByToken()` in
  `lib/data/service-books.ts` are ready for it, but the page and its texts
  are missing, so the "Open my service book" button and the "turn off
  reminders" link in the emails and WhatsApp messages lead to the
  not-found page.

### Phase 7: Auto reels for social media

- **Where:** Vehicles › Edit vehicle › "Social media reel" › **Create reel**.
  It uses the saved vehicle (save first after changes). Everything happens in
  the admin's browser: canvas + `MediaRecorder`, no server, no paid service,
  nothing uploaded.
- **The reel:** 1080×1920, 15 s, 30 fps. Logo intro (0–2 s); up to 7 photos
  in the vehicle's order with a slow zoom and pan (landscape photos are a
  little wider than the frame over a blurred copy of themselves, so the whole
  car stays visible); model and year with the manufactured / registered
  years; then the 3 key specs (mileage, engine cc + fuel, gearbox); then the
  price (+ "Negotiable"); the "Royal Certified" badge when the vehicle is
  certified; final card (12–15 s) with the phone, WhatsApp and website from
  `config/site.ts`.
- **Options:** language (English, Sinhala, Tamil; the text comes from the
  existing `messages/*.json` strings, so no new translations), 3 styles:
  Royal gold (dark, gold lines, cross-fades), Clean white (white info card,
  sliding transitions), Bold colour (yellow price tag, zoom + flash
  transitions). A live preview with a time slider and "Play preview".
- **Music:** Admin › Reel music: upload your own royalty-free tracks (MP3,
  M4A, AAC, OGG, WAV, FLAC; up to 20 MB), rename, listen, delete. Pick one (or
  "No music") when making the reel: it fades in, loops if shorter than 15 s
  and fades out at the end. Storage bucket `reel-music` (public, audio only,
  admins upload / delete) and table `reel_music` (admins only), migration
  `20261220000001_reel_music.sql`.
- **Format:** MP4 (H.264 + AAC) when the browser can record it (Chrome / Edge
  130+, Safari), otherwise WebM, which the panel says plainly (fine for
  Facebook and TikTok; Instagram prefers MP4). Recording takes the real 15 s:
  **keep the tab on screen** (it stops with a message if the tab is hidden,
  because browsers pause animation in hidden tabs).
- **Photos must allow CORS** to be drawn into a recordable canvas: Supabase
  Storage URLs do; photos under `/public` are same-origin. A photo that fails
  to load is left out (the panel says how many).
- **Code:** `lib/reels/render.ts` (draws a frame for time t: timeline, 3
  styles), `lib/reels/record.ts` (loading, music, preview, recording),
  `lib/reels/text.ts` (the reel's text per language, server side),
  `components/admin/reels/ReelMaker.tsx`, `components/admin/reels/MusicLibrary.tsx`,
  `app/admin/(panel)/reel-music/page.tsx`, `app/admin/actions/reel-music.ts`.
- **Tested:** frames of all 3 styles in English, Sinhala and Tamil rendered
  in headless Edge, and a real recording in headless Chrome: MP4, 1080×1920,
  14.94 s, about 10 MB, with an audio track. Not yet tried against the real
  database (the music upload needs the migration).

## Vehicle Assistant (branch feature/vehicle-assistant)

A free chat on the public website. No AI API, API key or outside service: the
answers come only from our own database (specs, inventory, chassis ranges, FAQ).

### Progress (update after every step; a new chat continues from here)

- [x] Step 1: synonyms file, question parser (pure, no database), tests (59/59 pass)
- [x] Step 2: migration `20261218000001_vehicle_assistant.sql` (not run yet: Docker was off; run `npm run db:reset` or push it)
- [x] Step 3: server answer builder (`lib/assistant/answer.ts`) + server action (`app/actions/assistant.ts`) + EN/SI/TA texts (`assistant` in messages)
- [x] Step 4: chat widget (`components/assistant/*`, mounted in `app/[locale]/layout.tsx`); inventory reads `?q=`, Find a vehicle reads `?brand=…&model=…`
- [x] Step 5: admin page `/admin/assistant` (recent questions with unanswered highlighted, FAQ editor in 3 languages, extra words)
- [x] Step 6: final notes, lint, typecheck, pass rate (59/59 = 100%)

Plan (files):
- `lib/assistant/synonyms.ts` – every word list (intents, features, model nicknames, language markers)
- `lib/assistant/text.ts` – normalising, tokens, fuzzy matching, language detection
- `lib/assistant/parser.ts` – `parseQuestion(text, catalog, context)`; pure, so tests run without a database
- `lib/assistant/answer.ts` (server only) – turns a parse into answer cards
- `lib/data/assistant.ts` – cached catalog loader (reuses `getSpecCatalog`)
- `app/actions/assistant.ts` – `askAssistant()` server action, logs question + result type only
- `components/assistant/*` – floating button + chat panel
- Tests: `tests/assistant/*.test.ts`, run with `npm run test:assistant` (node:test via tsx); they build the catalog from `data/vehicle-specs/*.json`

### How it works

- **One request per question:** the chat calls the `askAssistant` server
  action. It loads the cached catalog (model, generation and grade names,
  feature names), parses the question, loads full specs only for the vehicle
  found, and sends back answer cards. Only the question text, language, kind
  of question, result type and vehicle found are logged (`assistant_questions`).
- **Understanding (no AI):** exact words and phrases first (longest wins),
  then single words with small spelling mistakes (1 mistake for 4–5 letters,
  2 for longer). Sinhala and Tamil words are found anywhere in the question,
  so word endings don't matter. Chassis codes (NZE141), generation codes
  (E160), Sri Lankan names (FB15) and code letters ("Hiace KDH") pick the
  generation; a year ("Axio 2015") picks the generation made that year; grade
  names are matched word by word (longest name wins: "A15 G Package" beats "A15").
- **Answer language:** Sinhala or Tamil letters decide. **Singlish** (e.g.
  "vitz ekka fuel kiyada") is answered **in Sinhala**; Tamil in English letters
  in Tamil; clear English in English; anything unclear in the site's language.
- **Ask back instead of guessing:** when a model has several generations and
  the question doesn't say which, the chat asks ("Which Toyota Vitz do you
  mean?" with the generations as buttons). For a comparison it uses the newest
  generation (or the one the year points to).
- **Never invents:** an empty value becomes "We don't have the … for … yet.
  Ask us on WhatsApp". Grades with no value show "Not available yet".
- **Follow-ups:** the chat remembers the last model, generation, grade, kind
  of question and feature for this visit (sessionStorage, cleared when the tab
  closes). "What about the tyre size?" uses the last vehicle; "and the Aqua?"
  asks the last question about the new model.
- **Buttons under every answer:** Compare grades (Vehicle comparison with the
  grades preselected), See this model (Grade comparison page), Check our stock
  (inventory with the search filled in, `?q=`), Ask on WhatsApp (pre-filled
  with the question; counted as a lead with source `assistant`).
- **Stock:** `assistant_find_stock()` (trigram index on brand + model, small
  spelling mistakes allowed). "Not in stock" shows "Find me a vehicle", which
  opens the form with brand and model filled in.
- **Chassis numbers** use the same lookup as Chassis Number Check
  (`lookupChassis`).
- **Business questions** (hours, location, phone, test drive, selling) are
  answered from `config/site.ts`; your own FAQ answers come from Admin →
  Assistant. Two starting FAQ answers (leasing, importing) are added by the
  migration: please check the wording.

### Changed outside the assistant

- **Fixed: the spec catalog missed grades past the first 1000.** The database
  API returns at most 1000 rows per request and there are about 10,000
  grades, so Grade comparison, Vehicle comparison and the fuel calculator
  could leave out generations. `selectAll()` in `lib/data/specs.ts` now reads
  them in pages.
- Inventory reads `?q=`; Find a vehicle reads `?brand=` and `?model=`.

### Needs your input / to check

- **Run the migration** `20261218000001_vehicle_assistant.sql` (Docker was
  off, so it has not been run here). Until it runs, the chat still answers
  from the built-in words; stock falls back to the cached inventory list, and
  logging and the admin page need the new tables.
- **Not tried in a browser yet**, because the local database wasn't running.
  Typecheck, lint and the parser tests pass. Please open the site, ask a few
  questions and check the admin page.
- **Translations:** the Sinhala and Tamil chat texts (`assistant` in
  `messages/si.json` and `ta.json`) and the Sinhala/Tamil words in
  `lib/assistant/synonyms.ts` were written by me. Please have them checked.
- **Models whose name is a common word** (e.g. Toyota Rush, Tank, Roomy,
  Nissan March) are only found with the brand ("Toyota Rush"). The
  list is `COMMON_WORD_MODELS` in `synonyms.ts`.

### Tests

`npm run test:assistant` runs 59 example questions (English, Singlish,
Sinhala, Tamil, spelling mistakes, follow-ups) against the catalog built from
`data/vehicle-specs/*.json`, and prints the pass rate. Last run: 59/59 (100%).

## Assistant accuracy (branch fix/assistant-accuracy)

Goal: a more accurate Vehicle Assistant using only our own data (no AI
service, no API key, no downloaded model; everything runs on our server).

Progress:

- [x] Step 0: 163 new varied test questions (`tests/assistant/accuracy.test.ts`).
  **Before** any change: old tests 136/136 (100%), new tests **142/163 (87.1%)**.
  Misses were spelling mistakes in general questions ("sel my car", "thnx",
  "ur adress pls"), misspelled model names ("alyon", "lief", "aksio"), other
  Sinhala/Tamil spellings ("ප්‍රියුස්", "ஆக்சியோ") and "KDH 201".
- [x] Step 1: training examples table `assistant_examples`
  (`supabase/migrations/20261219000001_assistant_training.sql`) with question,
  language (en / si / ta / singlish), intent and optional brand, model,
  generation, grade, feature, and where it came from (seed, correction,
  confirmed, admin). Seeded with **434 examples** covering all 28 intents
  (179 English, 118 Singlish, 72 Sinhala, 65 Tamil), with spelling mistakes
  and casual words (machan, aiya, bn). Source:
  `lib/assistant/training/examples.ts`; the seed migration
  (`…000002_assistant_examples_seed.sql`) is generated from it with
  `npx tsx scripts/assistant-examples-sql.ts`. None of the 163 accuracy test
  questions is in the examples. The same migration adds review columns to the
  question log (what was understood, "correct" / "corrected").
  - **Fixed a migration clash:** `20261218000001_vehicle_assistant.sql` had
    the same version number as `…000001_vehicle_inspections.sql`, so Supabase
    skipped it (the assistant tables did not exist in the local database).
    Renamed it to `20261218000006_vehicle_assistant.sql`. Run
    `supabase migration up` (or `npm run db:reset` locally) to create them.
- [x] Step 2: intent classifier (`lib/assistant/classifier.ts`), no AI model.
  - Normalises each word: lower case, friendly/filler words dropped (machan,
    aiya, bn, pls…), chat spellings (u, ur, wat, tym, thx, no → number),
    Singlish spelling (th/t, w/v, z/s, ph/f, double letters), Sinhala and Tamil
    long/short vowels and similar letters made the same. Vehicle names,
    chassis numbers and years are removed first by the parser (the same way
    for training examples and visitors' questions).
  - Features: character 3–5-grams of each word + whole words + word pairs,
    TF-IDF, cosine similarity. Score = ½ best matching example + ½ the
    intent's average.
  - Trained from the examples table **plus the intent words of the synonyms
    dictionary** (and intent words added in the admin). Without the
    dictionary words, cross-validation was 55.8%; with them **85.0%**.
  - Combined with the rules in `parseQuestion`: rules sure (the intent's own
    word typed correctly, a chassis number, two vehicles, a feature, the stock
    list) → rules. Otherwise the classifier, if its score ≥ 0.42 and it is
    ≥ 0.06 ahead of the next intent. Otherwise the rules' guess if any;
    otherwise, if the classifier has some idea (≥ 0.30), the assistant **asks
    back with 2–3 options** ("What would you like to know? Our location /
    Vehicles we have"); clicking one answers that question. A classifier answer
    that is impossible (compare with one vehicle, chassis year without a
    number) is not used.
  - Trained at build time (`prebuild` runs `scripts/train-assistant.ts`: it
    reports cross-validation accuracy and speed and stops the build below 75%
    or above 50 ms per question), and on the server from the examples table,
    retrained when the examples change (cache tag `assistant`). Speed: about
    0.7 ms per question (worst 6 ms); training about 0.5 s once per server.
  - The question log now also saves what was understood: model and
    generation slugs, how (rules / classifier / context / ask) and confidence.
  - Small rule fix: "size" alone is now a weak dimensions word, so "what size
    tyres" is a tyre question.
  - Tests: old 136/136, new **153/163 (93.9%)** (remaining misses are vehicle
    names, step 3). `ASSISTANT_RULES_ONLY=1 npm run test:assistant` runs
    without the classifier for comparison.
- [x] Step 3: vehicle name index (`lib/assistant/names.ts`), built from our
  catalog: model names, brand + name, joined names, the second part of
  names ("Prado"), local names, the admin's model words, and a list of other
  spellings (`NAME_SPELLINGS`: common mistakes and Sinhala / Tamil spellings
  of popular models; chassis and generation codes keep their own index).
  - Latin: a sound-alike key (double letters, y/i, ie/ea/ee, x/ks, c/k/q,
    z/s, w/v, ph/f, th/t are the same), then character-trigram similarity,
    over 1–3 word phrases ("land cruser").
  - Sinhala / Tamil: compared after evening out vowel lengths and similar
    letters, with word endings allowed, then the same consonants
    ("ප්‍රියුස්" = "ප්‍රියස්"), then trigram similarity.
  - Two names next to each other where one continues the other are one
    vehicle ("land cruser" + "prado" → Land Cruiser Prado, not a comparison).
  - A chassis code shared by a popular model and a rare twin means the
    popular one (KDH201 → Hiace, not Regius Ace).
  - The year in the question still picks the generation.
  - To test honestly, none of the misspellings in the accuracy tests are in
    `NAME_SPELLINGS`: they are found by the fuzzy index.
  - "spare", "parts", "service", "leasing", "loan", "insurance" never name a
    vehicle (before: "spare parts" → Toyota Spade).
  - Rules + classifier: when the rules guessed from a misspelt or weak word
    and the classifier is not sure either, the assistant now asks back with
    the options; a near tie is broken by the rules ("ඇක්වා කීයද" = price).
  - Tests: old 136/136, new **163/163 (100%)**. With the classifier off
    (`ASSISTANT_RULES_ONLY=1`): new 153/163, so the classifier adds 10.
- [x] Step 4: "Teach the assistant" in Admin → Assistant.
  - Each logged question shows what was understood (question type, vehicle,
    how: rules / learned / follow-up / asked back, and how sure) and whether
    it was answered. New filter: "Not reviewed".
  - **Mark as correct**: confirms it; the question is added to the training
    examples with what the assistant understood (source "confirmed").
  - **Correct this**: choose the right question type, vehicle and
    (optionally) generation from dropdowns → **Save and teach**. The question
    is saved as a training example (source "correction"; Sinhala / Tamil
    letters → si / ta, English letters on a Sinhala/Tamil answer → singlish).
    Reviewing a question again replaces its example.
  - Accuracy cards for the last 7 and 30 days: of the questions you reviewed,
    the share marked correct (corrected ones count as wrong).
  - "Training examples" section: counts by source and the latest taught
    examples, each can be deleted.
  - Retraining: saving calls updateTag("assistant"), so the next question
    reloads the examples and the server retrains (about 0.1–0.7 s once).
  - Checked against the local database: logging with the new columns, review
    update, example insert (duplicates ignoring case/spaces are blocked), and
    retraining (one correction raised confidence on that question from 0.47
    to 0.65). Visitors and non-admins can't read examples or change reviews.
  - Not checked in a browser: the admin page needs an admin login. `next build`
    compiles it.
  - Build: `npm run build` passes. (The Car Finder pages log "statement
    timeout" from the local database while prerendering; unrelated.)
  - **To do on the live database:** apply the migrations
    (`20261218000006_vehicle_assistant`, `20261219000001_assistant_training`,
    `20261219000002_assistant_examples_seed`). Until then the assistant uses
    the built-in examples and logs without the new columns.
- [x] Step 5: tests (`npm run test:assistant`, 317 tests).
  - `tests/assistant/accuracy.test.ts`: 163 varied questions not in the
    examples (other wordings, typos, Singlish, Sinhala, Tamil, follow-ups,
    general questions after a vehicle question, one ask-back).
  - `tests/assistant/classifier.test.ts`: asking back, a clicked option,
    teaching (a correction makes it understand that question and similar
    ones), names not learned as question words, speed (< 50 ms), spelling
    keys, 10 more name spellings, ordinary words not taken as vehicles.

### Pass rate before → after

| Tests | Before | After |
|---|---|---|
| Old parser tests | 112/112 (100%) | 112/112 (100%) |
| Old stock tests | 24/24 (100%) | 24/24 (100%) |
| New accuracy questions | 142/163 (87.1%) | **163/163 (100%)** |
| New accuracy, classifier off | — | 153/163 (93.9%) |
| Classifier cross-validation (classifier alone) | — | 85.0% |

The accuracy questions were written before the work started and only one
expectation was changed afterwards ("how do I get to your yard" now expects
the assistant to ask back with "Our location" first, as designed).
