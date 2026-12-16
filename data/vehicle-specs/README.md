# Vehicle specs

Data for **Grade Comparisons**, **Vehicle Comparisons** and the **Fuel Calculator**.
One JSON file per model, named `<brand>-<model>.json`, for example `nissan-sunny.json`.

The structure is Brand → Model → Generation → **Grade** → **Variant**:

- A generation has **every grade the maker sold**, with the exact grade names, package grades
  and special editions included (Allion 260: A15, A15 G Package, A18, A18 S Package, A20…).
  Each one is a separate grade that visitors can pick (2 to 4) and compare. Each grade has
  features, photos and an optional one-line description.
- **Different engines are separate grades** (1.0 F and 1.3 F; petrol and hybrid grades). So
  are gearboxes and body styles when the maker sold them under the same name: the name then
  says which one, e.g. “1.0 B (5-door, 5MT)”.
- A **variant** is only the **2WD or 4WD version** of a grade. A grade has one variant, or two
  when it was sold as 2WD and 4WD; each carries its own specs (weight, fuel economy, drive type…).
  The grade comparison shows a small 2WD / 4WD switch on that grade's column.

`_all-trims/` keeps the trim lists the Vitz, Passo, Aqua and Yaris files were built from
(one row per trim). It is reference data and is never imported.

Every file is checked against [`schema.json`](./schema.json) before anything is imported.
Editors such as VS Code use the schema for hints and error checks when the file starts with
`"$schema": "./schema.json"`.

## Import

```bash
npm run import-specs                     # all files
npm run import-specs -- nissan-sunny     # one or more files (name without .json)
npm run import-specs -- --dry-run        # only check the files, change nothing
npm run import-specs -- --no-images      # import data but skip downloading photos
npm run import-specs -- --prune          # also delete grades and features no longer in a file
```

The script uses `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from `.env.local`.
To import into the live database, run it with the live project's values. You can put them
in `.env.local` for the run, or set them in the shell.

- **Safe to run again.** Rows are matched and updated, never duplicated:
  - brands by name
  - models by brand + name
  - generations by model + code
  - grades by generation + name
  - variants: a grade's variants are replaced as a set when any of them changed
  - features by key
  - photos by their URL
- **Nothing is published by the import.** New models, generations and grades get the status
  **Needs review**. Items that already exist never change status, even when the import
  changes their values: published items stay published, and the import lists the published
  items it changed. Review new items in
  Admin › Dashboard (“Vehicle specs: needs review”) or Admin › Models & grades, then press
  **Publish**.
- **Nothing is deleted** unless you add `--prune`. Without it, grades and features removed
  from a file stay in the database (delete them in the admin panel). With `--prune`, grades
  and features of the imported generations that are not in the file are deleted.
  Photos are never deleted by the import.
- **Photos** are downloaded once, resized to at most 1920 px, saved as WebP and uploaded to
  Supabase Storage. You can give a direct image URL or a Wikimedia Commons file page
  (`https://commons.wikimedia.org/wiki/File:…`).
- If any file has a mistake, the script lists every problem with its location
  (e.g. `/generations/0/grades/2/fuelEconomy: must have required property 'mode'`) and
  imports nothing.
- Files whose name starts with `_` are ignored, so `_draft.json` is never imported.

## Format

```jsonc
{
  "$schema": "./schema.json",
  "brand": "Nissan",                 // created if it doesn't exist yet
  "model": "Sunny",
  "slug": "nissan-sunny",            // optional (default: brand + model)
  "tagline": "Simple, reliable family sedan",  // optional, one short line; or { "en", "si", "ta" }
  "generations": [
    {
      "code": "B15",
      "slug": "nissan-sunny-b15",    // optional (default: model slug + code)
      "chassisCodes": ["FB15", "QB15", "JB15"],
      "localName": "FB15",           // the name used in Sri Lanka, if different
      "productionStart": 1998,
      "productionEnd": 2004,         // null = still made
      "bodyType": "sedan",           // sedan, hatchback, wagon, suv, minivan, van, pickup, coupe, convertible
      "priceRange": { "minLkr": 1800000, "maxLkr": 2600000, "updated": "2026-12-06" },  // optional, see below
      "pros": ["Cheap to repair", { "en": "Parts everywhere", "si": "…", "ta": "…" }],   // optional, see below
      "cons": ["Old safety features"],
      "images": [                    // photos for the whole generation
        {
          "url": "https://commons.wikimedia.org/wiki/File:Example.jpg",
          "category": "exterior_front", // exterior_front, exterior_side, exterior_rear, interior, dashboard, seats, boot
          "credit": "Photo: Jane Doe / Wikimedia Commons",  // shown under the photo
          "license": "CC BY-SA 4.0"
        }
      ],
      "features": [                  // the rows of the feature list
        { "key": "abs", "section": "safety", "label": "ABS" },
        { "key": "airbags", "section": "safety", "label": { "en": "Airbags", "si": "…", "ta": "…" } }
      ],
      "grades": [
        {
          "name": "EX Saloon",            // the exact grade name
          "description": { "en": "Mid grade with power windows and a CD player", "si": "…", "ta": "…" },  // or plain English text, max 160
          "variants": [               // one, or two: the 2WD and the 4WD version
            {
              "name": "1.5 AT 2WD",     // optional (default: made from the specs, e.g. "1.5 AT 2WD")
              "engineCode": "QG15DE",
              "engineCc": 1497,
              "fuelType": "petrol",       // petrol, diesel, hybrid, plugin_hybrid, electric
              "transmission": "automatic", // manual, automatic, cvt, dct, amt
              "driveType": "2wd",         // 2wd, 4wd
              "powerKw": 77,              // PS is worked out on the website
              "torqueNm": 137,
              "fuelEconomy": { "kmpl": 16.4, "mode": "10-15" },  // mode: 10-15, JC08 or WLTC
              "dimensions": { "lengthMm": 4345, "widthMm": 1695, "heightMm": 1445, "wheelbaseMm": 2535 },
              "weightKg": 1040,
              "seats": 5,
              "bootL": 460                // boot space in litres
            }
          ],
          "features": { "abs": true, "airbags": "2" },  // true = ✓, false = ✗, text = value, null = unknown
          "images": []                // photos of this grade only (optional)
        }
      ]
    }
  ]
}
```

(The comments above are only for explanation. Real files must be plain JSON, without comments.)

### Rules

- Leave out, or set `null`, anything you don't know. It shows as “–” on the website.
- **Feature keys** (`abs`, `airbags`, `alloy_wheels`, `navigation`…) must be the same in every
  file for the same feature. That is how Vehicle Comparisons lines up features of different
  vehicles. Use lower case words joined by `_`.
- Every key used in a grade's `features` must be in its generation's `features` list.
- Grade names must be unique within a generation, variant names within a grade, and
  generation codes within a model.
- A grade with two variants must have one `"driveType": "2wd"` and one `"driveType": "4wd"`.
  Any other difference (engine, gearbox, doors, package) makes a separate grade.
- Fuel economy always needs its test (`10-15`, `JC08` or `WLTC`), because the figures from
  different tests aren't comparable.
- **Price range, pros and cons** are usually kept up to date in the admin panel. If a file
  leaves out `priceRange`, `pros` or `cons`, the import keeps what is in the database. If the
  file has them, they replace it (`"priceRange": null` or `"pros": []` clears them).
  `updated` is the day the price was checked; without it, the import date is used when the
  price changes.
- Photos from Wikimedia Commons need the author in `credit` and the licence in `license`.
  Check the licence on the file page; most need attribution.
