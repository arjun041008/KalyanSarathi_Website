import { translations } from './i18n.js';

// The download link is in index.html (search for "TODO(owner)"), not here.

/* ---------- Language (English / Hindi) ---------- */

const STORAGE_KEY = 'ks-lang';
let currentLang = 'en';
const languageListeners = []; // functions to re-run when the language changes

const isSupported = (lang) => Object.hasOwn(translations, lang);

// Storage can throw (private mode, blocked cookies), so always wrap it.
const readSavedLanguage = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};
const saveLanguage = (lang) => {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Not saving is fine; the page still works.
  }
};

// Order: ?lang=hi in the URL, then the saved choice, then the browser language, then English.
const getInitialLanguage = () => {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (fromUrl && isSupported(fromUrl)) return fromUrl;
  const saved = readSavedLanguage();
  if (saved && isSupported(saved)) return saved;
  const browserLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return browserLangs.some((l) => l?.toLowerCase().startsWith('hi')) ? 'hi' : 'en';
};

// Look up a key in the current language; fall back to English, then to the key itself.
// "{name}" placeholders are replaced from `vars`; {year} is always the current year.
const t = (key, vars = {}) => {
  const text = translations[currentLang][key] ?? translations.en[key] ?? key;
  const values = { year: new Date().getFullYear(), ...vars };
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
};

const applyLanguage = (lang) => {
  currentLang = lang;
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  // data-i18n-attr="alt:key;placeholder:key2"
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });

  document.title = t('meta.title');

  document.querySelectorAll('.lang-toggle [data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });

  languageListeners.forEach((listener) => listener());
};

const setLanguage = (lang) => {
  saveLanguage(lang);
  // Drop ?lang= from the address, or it would undo this choice on the next reload.
  const url = new URL(window.location.href);
  url.searchParams.delete('lang');
  window.history.replaceState(null, '', url);
  applyLanguage(lang);
};

document.querySelectorAll('.lang-toggle [data-lang]').forEach((button) => {
  button.addEventListener('click', () => setLanguage(button.dataset.lang));
});

/* ---------- Mobile navigation ---------- */

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');

const setMenuOpen = (open) => {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', t(open ? 'menu.close' : 'menu.open'));
  nav.classList.toggle('open', open);
};
const isMenuOpen = () => menuToggle?.getAttribute('aria-expanded') === 'true';

if (menuToggle) {
  menuToggle.addEventListener('click', () => setMenuOpen(!isMenuOpen()));
  document.querySelectorAll('.nav-links a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });
  // Esc closes the menu and puts focus back on the button that opened it.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isMenuOpen()) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  languageListeners.push(() => setMenuOpen(isMenuOpen())); // refresh the label's language
}

/* ---------- App preview tabs ---------- */
// Each tab shows its screenshot from assets/app/ (or the placeholder if that file is missing).

const previewTabs = [...document.querySelectorAll('.preview-tab')];
const previewPanel = document.querySelector('#previewPanel');
const placeholderTitle = document.querySelector('#previewPlaceholderTitle');
const mediaPlaceholder = document.querySelector('#mediaPlaceholder');
const appShot = document.querySelector('#appShot');

// Screenshots are picked up automatically: put assets/app/screen-1.png (or .jpg/.webp), screen-2, screen-3
// in the project and they appear on tabs 1, 2 and 3. A Hindi version is named screen-1-hi.png and so on;
// it is shown when the page is in Hindi (otherwise the English one is used). Missing files keep the placeholder.
const screenshotFiles = import.meta.glob('/assets/app/screen-*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const screenshotUrls = { en: {}, hi: {} }; // { en: { 1: url, ... }, hi: { 1: url, ... } }
Object.entries(screenshotFiles).forEach(([path, url]) => {
  const match = path.match(/screen-(\d+)(-hi)?\./);
  if (match) screenshotUrls[match[2] ? 'hi' : 'en'][Number(match[1])] = url;
});
const screenshotFor = (index) => screenshotUrls[currentLang]?.[index] ?? screenshotUrls.en[index];
let activeTab = previewTabs[0];

// Show the active tab's screenshot if there is one, otherwise the placeholder text.
const showScreen = () => {
  const index = previewTabs.indexOf(activeTab) + 1;
  const url = screenshotFor(index);
  const key = activeTab.querySelector('b').dataset.i18n;
  appShot.hidden = !url;
  mediaPlaceholder.hidden = Boolean(url);
  previewPanel.classList.toggle('has-shot', Boolean(url));
  if (url) {
    if (appShot.getAttribute('src') !== url) appShot.src = url;
    // Each screenshot has its own description (preview.shot1.alt ...); a new screen without one gets a generic alt.
    const altKey = `preview.shot${index}.alt`;
    appShot.alt = translations.en[altKey] ? t(altKey) : t('preview.shot.alt', { title: t(key) });
  }
};
// Tabs whose screenshot exists no longer say "coming soon".
previewTabs.forEach((tab, i) => {
  tab.querySelector('small').hidden = Boolean(screenshotUrls.en[i + 1] || screenshotUrls.hi[i + 1]);
});

const selectTab = (tab) => {
  previewTabs.forEach((item) => {
    const selected = item === tab;
    item.classList.toggle('active', selected);
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  });
  previewPanel?.setAttribute('aria-labelledby', tab.id);
  // Reuse the tab's own title key so the placeholder names the selected screen in the current language.
  const key = tab.querySelector('b').dataset.i18n;
  placeholderTitle.dataset.i18n = key;
  placeholderTitle.textContent = t(key);
  activeTab = tab;
  showScreen();
};

languageListeners.push(showScreen); // swap to the Hindi or English screenshot and its alt text

previewTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  // Arrow keys move between tabs, as screen-reader users expect from a tablist.
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = previewTabs[(index + step + previewTabs.length) % previewTabs.length];
    selectTab(next);
    next.focus();
  });
});

/* ---------- Testimonial carousel ---------- */

const feedbackSection = document.querySelector('.feedback-section');
const feedbackQuote = feedbackSection?.querySelector('.feedback-quote');
const feedbackText = feedbackQuote?.querySelector('blockquote');
const feedbackAvatar = feedbackQuote?.querySelector('.person-avatar');
const feedbackName = feedbackQuote?.querySelector('.quote-person b');
const feedbackCounter = feedbackQuote?.querySelector('.quote-controls span');
const feedbackControls = feedbackQuote?.querySelectorAll('.quote-controls button');

if (feedbackQuote && feedbackText && feedbackAvatar && feedbackName && feedbackCounter && feedbackControls?.length >= 2) {
  // Quotes are shown in their ORIGINAL English in both languages (the blockquote has lang="en"),
  // because translating real people's words is an open owner decision. In Hindi mode a short Hindi
  // lead-in (testimonial.leadin) says the quote is in English. The first quote must match the static
  // text in index.html. The role line ("KalyanSarathi user") is translated by data-i18n in the HTML.
  const testimonials = [
    {
      quote: 'The bilingual guidance helped me understand which government support was right for my family.',
      initials: 'R',
      name: 'Ranjitha',
    },
    {
      quote: 'The information was easier to understand and helped me know what to do next.',
      initials: 'S',
      name: 'Suhasini',
    },
    {
      quote: 'KalyanSarathi helped me understand a government loan I did not know I could apply for. The steps finally felt possible.',
      initials: 'R',
      name: 'Ramesh',
    },
  ];

  const previousButton = feedbackControls[0];
  const nextButton = feedbackControls[1];
  const status = document.createElement('span');
  let activeTestimonial = 0;

  feedbackQuote.setAttribute('role', 'region');
  feedbackQuote.setAttribute('aria-roledescription', 'carousel');
  feedbackText.setAttribute('aria-live', 'polite');
  feedbackCounter.setAttribute('aria-live', 'polite');
  status.className = 'sr-only';
  status.setAttribute('aria-live', 'polite');
  feedbackQuote.append(status);

  [previousButton, nextButton].forEach((button) => {
    button.type = 'button';
  });
  if (!feedbackText.id) feedbackText.id = 'feedback-quote';
  previousButton.setAttribute('aria-controls', feedbackText.id);
  nextButton.setAttribute('aria-controls', feedbackText.id);

  const renderTestimonial = () => {
    const testimonial = testimonials[activeTestimonial];
    feedbackQuote.setAttribute('aria-label', t('testimonial.region'));
    feedbackText.textContent = testimonial.quote;
    feedbackAvatar.textContent = testimonial.initials;
    feedbackName.textContent = testimonial.name;
    feedbackCounter.textContent = `${String(activeTestimonial + 1).padStart(2, '0')} / ${String(testimonials.length).padStart(2, '0')}`;
    // aria-disabled, not disabled: a disabled button would lose keyboard focus.
    previousButton.setAttribute('aria-disabled', String(activeTestimonial === 0));
    nextButton.setAttribute('aria-disabled', String(activeTestimonial === testimonials.length - 1));
    status.textContent = t('testimonial.status', {
      n: activeTestimonial + 1,
      total: testimonials.length,
      name: testimonial.name,
    });
  };

  previousButton.addEventListener('click', () => {
    if (activeTestimonial > 0) {
      activeTestimonial -= 1;
      renderTestimonial();
    }
  });

  nextButton.addEventListener('click', () => {
    if (activeTestimonial < testimonials.length - 1) {
      activeTestimonial += 1;
      renderTestimonial();
    }
  });

  languageListeners.push(renderTestimonial);
}

/* ---------- Hero phone screenshot ---------- */
// Same lookup as the preview tabs: screen-1-hi.png in Hindi, screen-1.png otherwise.

const heroShot = document.querySelector('#heroShot');
if (heroShot) {
  languageListeners.push(() => {
    const url = screenshotFor(1);
    if (url && heroShot.getAttribute('src') !== url) heroShot.src = url;
  });
}

/* ---------- Start ---------- */
applyLanguage(getInitialLanguage());

/* ---------- Privacy policy (footer) ---------- */
// A link to #privacy (footer nav, or a shared URL) opens the collapsed section before scrolling to it.
const privacy = document.querySelector('#privacy');
const openPrivacy = () => {
  if (privacy && location.hash === '#privacy') {
    privacy.open = true;
    privacy.scrollIntoView();
  }
};
window.addEventListener('hashchange', openPrivacy);
// If the address already ends in #privacy, a second click fires no hashchange, so open it on click too.
document.querySelectorAll('a[href="#privacy"]').forEach((link) => {
  link.addEventListener('click', () => { if (privacy) privacy.open = true; });
});
openPrivacy();

