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
