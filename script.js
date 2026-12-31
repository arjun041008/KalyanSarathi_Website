import { translations } from './i18n.js';

/* ---------- Language ---------- */

const STORAGE_KEY = 'ks-lang';
let currentLang = 'en';
const languageListeners = []; // re-run whenever the language changes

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

// Order: ?lang= in the URL, then the visitor's saved choice, then English.
const getInitialLanguage = () => {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  return [fromUrl, readSavedLanguage()].find((lang) => lang && isSupported(lang)) ?? 'en';
};

// Look up a key, falling back to English, and fill in "{name}" placeholders.
const t = (key, vars = {}) => {
  const text = translations[currentLang][key] ?? translations.en[key] ?? key;
  const values = { year: new Date().getFullYear(), ...vars };
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
};

const langButtons = document.querySelectorAll('.lang-toggle [data-lang]');

const applyLanguage = (lang) => {
  currentLang = lang;
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  // data-i18n-attr="alt:key;aria-label:key2"
  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    });
  });

  langButtons.forEach((button) => {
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

langButtons.forEach((button) => {
  button.addEventListener('click', () => setLanguage(button.dataset.lang));
});

/* ---------- Mobile navigation ---------- */

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');

const isMenuOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';
const setMenuOpen = (open) => {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', t(open ? 'menu.close' : 'menu.open'));
  nav.classList.toggle('open', open);
};

menuToggle.addEventListener('click', () => setMenuOpen(!isMenuOpen()));
nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isMenuOpen()) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
languageListeners.push(() => setMenuOpen(isMenuOpen())); // refresh the label's language

/* ---------- App screenshots ---------- */

// Maps '/assets/app/screen-1.png' to its built URL. Hindi versions end in -hi.png.
const screenshots = import.meta.glob('/assets/app/screen-*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const screenshotFor = (number) =>
  screenshots[`/assets/app/screen-${number}${currentLang === 'hi' ? '-hi' : ''}.png`];

const setImage = (img, url) => {
  if (img.getAttribute('src') !== url) img.src = url;
};

const heroShot = document.querySelector('#heroShot');
const appShot = document.querySelector('#appShot');
const previewPanel = document.querySelector('#previewPanel');
const previewTabs = [...document.querySelectorAll('.preview-tab')];
let activeTab = 0;

const showScreens = () => {
  setImage(heroShot, screenshotFor(1));
  setImage(appShot, screenshotFor(activeTab + 1));
  appShot.alt = t(`preview.shot${activeTab + 1}.alt`);
};
languageListeners.push(showScreens);

const selectTab = (index) => {
  activeTab = index;
  previewTabs.forEach((tab, i) => {
    const selected = i === index;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  previewPanel.setAttribute('aria-labelledby', previewTabs[index].id);
  showScreens();
};

previewTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(index));
  // Arrow keys move between tabs, as screen-reader users expect.
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + previewTabs.length) % previewTabs.length;
    selectTab(next);
    previewTabs[next].focus();
  });
});

/* ---------- Testimonials ---------- */

// Real quotes, kept in English in both languages. The first must match index.html.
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
let activeTestimonial = 0;

const feedbackQuote = document.querySelector('.feedback-quote');
const feedbackText = feedbackQuote.querySelector('blockquote');
const feedbackAvatar = feedbackQuote.querySelector('.person-avatar');
const feedbackName = feedbackQuote.querySelector('.quote-person b');
const feedbackCounter = feedbackQuote.querySelector('.quote-controls span');
const [previousButton, nextButton] = feedbackQuote.querySelectorAll('.quote-controls button');

// Screen-reader setup, including a hidden status line that announces each change.
const status = document.createElement('span');
status.className = 'sr-only';
feedbackQuote.append(status);
feedbackQuote.setAttribute('role', 'region');
feedbackQuote.setAttribute('aria-roledescription', 'carousel');
[feedbackText, feedbackCounter, status].forEach((el) => el.setAttribute('aria-live', 'polite'));
feedbackText.id = 'feedback-quote';
[previousButton, nextButton].forEach((button) => button.setAttribute('aria-controls', feedbackText.id));

const twoDigits = (number) => String(number).padStart(2, '0');

const renderTestimonial = () => {
  const { quote, initials, name } = testimonials[activeTestimonial];
  const n = activeTestimonial + 1;
  const total = testimonials.length;
  feedbackQuote.setAttribute('aria-label', t('testimonial.region'));
  feedbackText.textContent = quote;
  feedbackAvatar.textContent = initials;
  feedbackName.textContent = name;
  feedbackCounter.textContent = `${twoDigits(n)} / ${twoDigits(total)}`;
  // aria-disabled, not disabled: a disabled button would lose keyboard focus.
  previousButton.setAttribute('aria-disabled', String(n === 1));
  nextButton.setAttribute('aria-disabled', String(n === total));
  status.textContent = t('testimonial.status', { n, total, name });
};
languageListeners.push(renderTestimonial);

const moveTestimonial = (step) => {
  const next = activeTestimonial + step;
  if (!testimonials[next]) return;
  activeTestimonial = next;
  renderTestimonial();
};
previousButton.addEventListener('click', () => moveTestimonial(-1));
nextButton.addEventListener('click', () => moveTestimonial(1));

/* ---------- Start ---------- */

applyLanguage(getInitialLanguage());

/* ---------- Privacy policy (footer) ---------- */

// Links to #privacy open the collapsed section before scrolling to it.
const privacy = document.querySelector('#privacy');
const openPrivacy = () => {
  if (location.hash === '#privacy') {
    privacy.open = true;
    privacy.scrollIntoView();
  }
};
window.addEventListener('hashchange', openPrivacy);
// Clicking again when the address already ends in #privacy fires no hashchange, so open it on click too.
document.querySelectorAll('a[href="#privacy"]').forEach((link) => {
  link.addEventListener('click', () => { privacy.open = true; });
});
openPrivacy();
