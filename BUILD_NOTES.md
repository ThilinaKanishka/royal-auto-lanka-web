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
