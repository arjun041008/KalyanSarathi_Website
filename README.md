# KalyanSarathi website

One-page site (English and Hindi) in plain HTML, CSS and JavaScript, built with Vite.

```bash
npm ci          # install (first time)
npm run dev     # run locally
npm run build   # build into dist/
```

Pushing to `main` publishes the site to GitHub Pages.

- **Text:** edit both `en` and `hi` in `i18n.js`, plus the English copy in `index.html`. Testimonials are in `script.js`.
- **Language:** opens in English unless the visitor chose Hindi before or the link has `?lang=hi`.
- **Screenshots:** replace the files in `assets/app/` (540x1136; Hindi ones end in `-hi.png`) and their `alt` text in `i18n.js`.
- **Download button:** serves `KalyanSarathi.apk` from the app repo's latest release, so keep that exact filename.
- **Privacy policy:** `privacy.*` in `i18n.js` and `index.html` must match the app's `pp_*` strings.
- **Custom domain:** replace the `github.io` addresses in `index.html`.
