# KalyanSarathi website

A one-page site for the KalyanSarathi Android app, in English and Hindi. Plain HTML, CSS and JavaScript, built with
Vite. Fonts are bundled, so the page loads nothing from other sites.

## Run and build

Needs Node.js 18, 20 or 22+.

```bash
npm ci            # install
npm run dev       # development server
npm run build     # production build into dist/
npm run preview   # serve dist/
```

`node_modules/` and `dist/` are not in git; these commands recreate them.

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure, with the English text as a fallback before JavaScript runs |
| `i18n.js` | All translatable text: an `en` and a `hi` dictionary |
| `script.js` | Language, mobile menu, screenshot tabs, testimonials, opening the privacy section |
| `styles.css` | All styling, with a block of Hindi (Devanagari) adjustments |
| `public/og-image.jpg` | Image for link previews |
| `assets/` | App icon, and the app screenshots in `assets/app/` |

## Edit text and translations

- Text uses `data-i18n="some.key"` in `index.html`; attributes use `data-i18n-attr="alt:some.key;aria-label:other.key"`.
- Change the key in **both** `en` and `hi` in `i18n.js`, and the English fallback in `index.html`. A missing Hindi key
  shows the English text.
- `\n` is a line break. `{name}` is filled in by code.
- In Hindi the name is written "कल्याणसारथी"; only the logo stays "KalyanSarathi".
- Testimonials are in `script.js`, in English only. The first one must match `index.html`.
- The numbers in the stats row (300, ₹30, 02) are in `index.html`; their labels are in `i18n.js`.

The language comes from `?lang=en` or `?lang=hi`, then the visitor's saved choice, then the browser language.

## Download link

The `downloadButton` link in `index.html` always points to `KalyanSarathi.apk` in the newest release of
[the app's repository](https://github.com/arjun041008/KalyanSarathi/releases). Attach a file with exactly that name to
each new release (not a pre-release) and the website needs no change.

## Publishing

Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

When moving to a custom domain, set it under **Settings > Pages**, then replace
`https://arjun041008.github.io/KalyanSarathi_Website/` in `index.html` (language links and preview images).

## Replace screenshots

Save over `screen-1.png` to `screen-3.png` (English) and `screen-1-hi.png` to `screen-3-hi.png` (Hindi) in `assets/app/`.
Screen 1 is also in the phone at the top of the page.

- Current size is 540x1136 with the Android status and gesture bars cropped off. If the size changes, update `width` and
  `height` on `#heroShot` and `#appShot` in `index.html`.
- Update the descriptions `hero.shot.alt` and `preview.shot1.alt` to `preview.shot3.alt` in `i18n.js`.
- Use a made-up profile, never a real person's details.

## Update the privacy policy

The policy in the footer is the app's policy. Change it in the app and here together, in both languages, with the date:

- App: `pp_*` in `../KalyanSarathi-App/app/src/main/res/values/strings.xml` and `values-hi/strings.xml`
- Website: `privacy.*` in `i18n.js`, and the English fallback in `index.html`

`privacy.website` is about the website itself and has no copy in the app. `footer.note` is the app's `footer_note`.
