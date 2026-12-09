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
| `christmas-tree` | Small tree, bottom-right corner (desktop only) | 110 px tall | Put the star at the top centre: a glow and twinkling lights are added by code. |
| `ornament-red` | Red bauble hanging from the top edge | 44 px wide (30 on phones) | Hanging loop at the top centre; ball in the lower part (as in the 120 × 151 files). A shine sweeps across by code. |
| `ornament-gold` | Gold bauble | same as above | |
| `ornament-silver` | Silver bauble | same as above | |

Drawn by code (no file needed): fairy lights and the snow along the top of
the navbar, the snow on the home page vehicle cards, the sleigh's star trail.

## avurudu/ (Sinhala and Tamil New Year)

| File name    | What it is                                  | Shown at        | Notes |
|--------------|---------------------------------------------|-----------------|-------|
| `koha`       | Asian koel (koha bird) flying               | 130 × 65 px     | **Facing right**; it is mirrored when it flies left. A Lottie of a wing-flap loop is ideal. |
| `koha-call`  | The bird's "koo-ooh" call (sound)           | about 1–2 s     | `.mp3`. Only plays after the visitor turns the speaker button on. Without it, a soft built-in whistle is used. |
| `erabadu`    | Erabadu (Indian coral tree) flower          | 12–40 px        | Image only (not Lottie). Used for every falling flower. |
| `raban`      | Raban drum icon in the banner               | 22 × 22 px      | |
| `kevum`      | Kevum icon in the banner                    | 22 × 22 px      | |

## vesak/

| File name         | What it is                                  | Shown at         | Notes |
|-------------------|---------------------------------------------|------------------|-------|
| `lantern-octagon` | Traditional octagonal Vesak lantern (atapattama) | 62 px wide, about 1:2 | The string is drawn by code above it; put the hanging point at the top centre. |
| `lantern-star`    | Star-shaped Vesak lantern                   | 62 px wide, about 1:2 | Same as above. |
| `pahana`          | Clay oil lamp (row at the bottom)           | 46 × 37 px       | A Lottie with its own flame flicker is ideal; an image is shown without the built-in flicker. |

## poson/

| File name    | What it is                                  | Shown at        | Notes |
|--------------|---------------------------------------------|-----------------|-------|
| `moon`       | Full moon                                   | 92 × 92 px      | The soft glow around it is drawn by code. |
| `mihintale`  | Silhouette of Mihintale (rock and dagoba)   | up to 720 px wide, about 3.5:1 | Dark, soft silhouette; sits at the bottom left of the screen. |
| `pahana`     | Clay oil lamp                               | 46 × 37 px      | Can be the same file as `vesak/pahana`. |

## Rules for Vesak and Poson art

- **Never** use any image or drawing of the Buddha.
- Calm and slow only: no flashing, sparkles or fast movement, and no sound.
- Greetings only: no offers, prices or discount badges in any artwork.
