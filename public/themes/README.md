# Seasonal theme assets

Every theme draws its characters and objects with built-in SVG drawings.
To use your own artwork instead, put a file with the **exact name** below in
the theme's folder. The website uses your file automatically and still moves
it with code (sway, fall, fly, flicker).

```
public/themes/<folder>/<name>.<type>
```

**File types**, in order of preference when two files share a name:

1. `.json`: a Lottie animation (exported from After Effects / LottieFiles)
2. `.webp`: transparent image (best for photos and painted art)
3. `.png`: transparent image
4. `.svg`: vector drawing

Sounds: `.mp3` (or `.ogg` / `.m4a`).

**After adding or replacing a file**, restart `npm run dev`, or run
`npm run theme-assets`. `npm run build` does this for you. The list of
found files is saved to `components/themes/asset-manifest.json` (commit it
with your new files). To go back to the built-in drawing, delete the file
and run the command again.

Keep files small: images under about 150 KB and Lottie files under about
300 KB. Use transparent backgrounds. Sizes below are the size each item is
shown at on a computer screen; supply images at 2× that size for sharp
phone screens.

## christmas/

| File name    | What it is                                  | Shown at        | Notes |
|--------------|---------------------------------------------|-----------------|-------|
| `santa-hat`  | Santa hat that sits on the navbar logo      | 46 px wide      | Drawn tilted to the left by code; draw it upright, brim at the bottom. |
| `snowflake`  | One snowflake (used for every falling flake) | 4–14 px          | White on transparent. Lottie is not used for snow (image only). |
| `santa-sleigh` | Santa's sleigh with reindeer, flying about once a minute | 230 px wide (140 on phones) | **Facing right.** Image only (drawn on the canvas; not Lottie). The star trail is drawn by code. |
| `christmas-suv` | SUV driving along the bottom every 40–60 s | 150 px wide (96 on phones) | **Facing right**, wheels at the bottom edge of the image. Image only. Snow kicked up by code. |

Drawn by code (no file needed): the snow along the top of the navbar, the snow on the home page vehicle cards, the sleigh's star trail.

## newyear/ (New Year, 1 January)

No files are needed: everything is drawn by code, and there are no files to
replace yet.

- **Confetti:** gold and white pieces tumble down for about 4 seconds when the
  page opens, then stop.
- **Fireworks:** after the confetti, a firework every few seconds in the upper
  part of the screen (gold, red, white and soft blue): a rising trail, a burst
  of sparks with gravity, fading sparkles and a soft glow. At most 2 at once
  (1 on phones; 1 / 3 for low / high intensity).
- **Banner:** the new year in gold with a slow shimmer (the coming year on
  31 December, the current year from 1 January). On 31 December it shows a
  live countdown to midnight Sri Lanka time; at midnight it changes to the
  greeting and a big burst of fireworks runs for about 10 seconds.

## avurudu/ (Sinhala and Tamil New Year)

| File name    | What it is                                  | Shown at        | Notes |
|--------------|---------------------------------------------|-----------------|-------|
| `koha`       | Asian koel (koha bird) flying               | 130 px wide (88 on phones) | **Facing right**; mirrored by code when it flies left. A still image is given a tilt, a wing-beat bob and a soft scale change by code. A Lottie wing-flap loop also works. |
| `koha-call`  | The bird's "koo-ooh" call (sound)           | about 1–2 s     | `.mp3`. Plays when the bird is in the middle of the screen, only after the visitor turns the speaker button on. Without it, a soft built-in whistle is used. |
| `erabadu`    | Erabadu (Indian coral tree) flower          | 14–54 px tall   | Image only (not Lottie). Used for every falling flower, in three depth layers (far ones are blurred and faded by code). |
| `kiri-ithiruma` | Milk pot boiling over on the hearth      | 120 px tall (desktop only) | Bottom-left corner. Fire about 52% across and 82% down, pot mouth at the top: the firelight glow and steam are placed there by code. |
| `onchilla`   | Rope swing hanging from a branch            | 160 px tall (desktop only) | Bottom-right corner. Keep the branch (and where the ropes are tied) in the **top 17%** of the image: that part stays still and the rest swings. |
| `raban`      | Raban drum icon in the banner               | 22 × 22 px      | Beats gently every few seconds (by code). |
| `kevum`      | Kevum icon in the banner                    | 22 × 22 px      | |
| `avurudu-kevili` | Tray of Avurudu sweets, next to the nakath countdown in the banner | 35 × 26 px | Only shown when nakath times are entered. |

Drawn by code (no file needed): the gokkola (young coconut leaf)
decoration under the navbar.

## vesak/

| File name         | What it is                                  | Shown at         | Notes |
|-------------------|---------------------------------------------|------------------|-------|
| `lantern-octagon` | Octagonal Vesak lantern (atapattama) with paper tails | about 74 px wide (45 px on phones) | Transparent background, hanging loop at the top centre. The code cuts the picture at **64 %** of its height: everything below moves in the breeze. Keep the solid body above that line. |
| `lantern-star`    | Star lantern (tharu kuduwa) with tails       | about 72 px wide (43 px on phones) | Same as above; the cut is at **61 %**. |
| `lantern-bucket`  | Bucket (drum) lantern with frills and long ribbons | about 62 px wide (37 px on phones) | Same as above; the cut is at **70 %**. |
| `lotus`           | Lotus flower in bloom with leaves            | 140 × 120 px, bottom-left corner (desktop only) | Transparent background, stem at the bottom centre: it sways from that point. |
| `pahana`          | Clay oil lamp (row along the bottom)         | 52 px wide (38 px on phones) | Transparent background. The flickering flame and glow are drawn by code on the wick, which must be at **21.7 % across, 51 % down** (as in the current file). A different picture needs that position changed in `components/themes/kinds/LampRow.tsx` (`IMAGE_FLAME_AT`). |

| `lotus-petal`     | One lotus petal (falling petals)             | 13–38 px on its longest side | Transparent background. Drawn many times in three depth layers (far ones smaller, fainter and softly blurred). Without this file, soft pink and white petals are drawn by code. |

All current Vesak files: `lantern-octagon.webp`, `lantern-star.webp`, `lantern-bucket.webp`, `lotus.webp`, `lotus-petal.webp`, `pahana.webp`.

## poson/

| File name       | What it is                                  | Shown at        | Notes |
|-----------------|---------------------------------------------|-----------------|-------|
| `moon`          | Full moon                                   | 90 px (56 px on phones), upper right | Transparent background, round and centred. The wide breathing glow is drawn by code. |
| `mihintale`     | Silhouette of Mihintale (rock and dagoba)   | up to 680 px wide, about 4:1, bottom left | Shown at 35 % opacity with a slow scroll parallax; hidden on screens under 640 px. |
| `poson-lantern` | White round Poson lantern with paper tails  | about 60 px wide (36 px on phones) | Transparent background, hanging loop at the top centre. The code cuts the picture at **58 %** of its height: everything below (the tails) moves in the breeze. |
| `pahana`        | Clay oil lamp (row along the bottom)        | 52 px wide (38 px on phones) | Currently the same file as `vesak/pahana`; the flame is drawn by code on the wick, see the Vesak notes. |
| `brass-pahana`  | Standing brass lamp, centre of the lamp row | 40 px wide (30 px on phones) | Transparent background. Two flames are drawn by code on the wicks at **12.6 % and 90.5 % across, 26 % down** (as in the current file); a different picture needs `BRASS_FLAMES_AT` in `components/themes/art/lamps.tsx` changed. |
| `lotus`         | Lotus flower with leaves                    | about 98 × 84 px, bottom-right corner (desktop only) | Currently the same file as `vesak/lotus`. |
| `lotus-petal`   | One lotus petal (falling petals)            | 13–38 px        | Currently the same file as `vesak/lotus-petal`. |
| `dansala`       | Dansala (alms hall)                         | about 42 × 29 px, in the greeting banner | Shown next to the dansala place, date and time, only when those are filled in the admin. |

All current Poson files: `moon.webp`, `mihintale.webp`, `poson-lantern.webp`, `dansala.webp`, `brass-pahana.webp`, `pahana.webp`, `lotus.webp`, `lotus-petal.webp`.

## Rules for Vesak and Poson art

- **Never** use any image or drawing of the Buddha.
- Calm and slow only: no flashing, sparkles or fast movement, and no sound.
- Greetings only: no offers, prices or discount badges in any artwork.
