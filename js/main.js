/* ============================================================
   SupportHub — main.js
   Shared behaviour for every page:
     1. Bilingual interface (Arabic / English) with RTL support
     2. Responsive sidebar drawer
     3. Active navigation highlighting
     4. Small shared helpers (toast, date formatting, escaping)

   Frontend only — no backend, no database.
   ============================================================ */

/* Single global namespace so pages do not pollute `window`. */
var SH = (function () {
  'use strict';

  /* ----------------------------------------------------------
     CONSTANTS  (variables & basic data types)
     ---------------------------------------------------------- */
  var LANG_KEY       = 'sh-lang';       // localStorage key for the language
  var DEFAULT_LANG   = 'ar';            // the site opens in Arabic
  var SUPPORTED      = ['ar', 'en'];    // an array of strings
  var TOAST_TIMEOUT  = 3500;            // a number, in milliseconds

  /* ----------------------------------------------------------
     1. LANGUAGE
     ---------------------------------------------------------- */

  /**
   * Reads the saved language, falling back to the default.
   * Uses an if/else decision and the `indexOf` comparison operator.
   * @returns {string} "ar" or "en"
   */
  function getLang() {
    var saved = null;

    try {
      saved = window.localStorage.getItem(LANG_KEY);
    } catch (e) {
      saved = null;             // private browsing can block storage
    }

    if (saved !== null && SUPPORTED.indexOf(saved) !== -1) {
      return saved;
    } else {
      return DEFAULT_LANG;
    }
  }

  /* Which HTML attribute each data-*-suffix drives. */
  var ATTR_MAP = [
    { suffix: 'ph',    attr: 'placeholder' },
    { suffix: 'title', attr: 'title' },
    { suffix: 'aria',  attr: 'aria-label' },
    { suffix: 'alt',   attr: 'alt' }
  ];

  /**
   * Arabic is written straight into the HTML, so the page is readable
   * before JavaScript runs and without JavaScript at all. Only the
   * English version needs a data attribute:
   *
   *   <span data-en="My Tickets">تذاكري</span>
   *   <input placeholder="ابحث..." data-en-ph="Search...">
   *
   * This function copies that inline Arabic into data-ar once, so the
   * language can then be switched back and forth freely.
   */
  function captureBaseline() {
    var i, j;

    var texts = document.querySelectorAll('[data-en]');
    for (i = 0; i < texts.length; i++) {
      if (!texts[i].hasAttribute('data-ar')) {
        texts[i].setAttribute('data-ar', texts[i].textContent.trim());
      }
    }

    for (i = 0; i < ATTR_MAP.length; i++) {
      var pair  = ATTR_MAP[i];
      var nodes = document.querySelectorAll('[data-en-' + pair.suffix + ']');

      for (j = 0; j < nodes.length; j++) {
        if (!nodes[j].hasAttribute('data-ar-' + pair.suffix)) {
          nodes[j].setAttribute(
            'data-ar-' + pair.suffix,
            nodes[j].getAttribute(pair.attr) || ''
          );
        }
      }
    }
  }

  /**
   * Swaps every translatable string on the page.
   * @param {string} lang
   */
  function applyLang(lang) {
    var root = document.documentElement;
    var i;

    /* Direction and language are set on <html> so CSS can react to them. */
    root.lang = lang;
    root.dir  = (lang === 'ar') ? 'rtl' : 'ltr';

    /* --- visible text --- */
    var texts = document.querySelectorAll('[data-en]');
    for (i = 0; i < texts.length; i++) {
      var value = texts[i].getAttribute('data-' + lang);
      if (value !== null) {
        texts[i].textContent = value;
      }
    }

    /* --- attributes: placeholder, title, aria-label --- */
    for (i = 0; i < ATTR_MAP.length; i++) {
      var attrPair = ATTR_MAP[i];
      var attrNodes = document.querySelectorAll('[data-en-' + attrPair.suffix + ']');

      for (var j = 0; j < attrNodes.length; j++) {
        var attrValue = attrNodes[j].getAttribute('data-' + lang + '-' + attrPair.suffix);
        if (attrValue !== null) {
          attrNodes[j].setAttribute(attrPair.attr, attrValue);
        }
      }
    }

    /* --- the switch button shows the language you can move to --- */
    var buttons = document.querySelectorAll('[data-lang-toggle]');
    for (i = 0; i < buttons.length; i++) {
      var label = buttons[i].querySelector('[data-lang-label]');
      if (label) {
        label.textContent = (lang === 'ar') ? 'English' : 'العربية';
      }
      buttons[i].setAttribute(
        'aria-label',
        (lang === 'ar') ? 'Switch to English' : 'التبديل إلى العربية'
      );
    }

    /* Let page scripts re-render their own content in the new language. */
    document.dispatchEvent(new CustomEvent('sh:langchange', { detail: { lang: lang } }));
  }

  /**
   * Saves the chosen language and reloads so the correct
   * Bootstrap stylesheet (LTR or RTL) is applied cleanly.
   * @param {string} lang
   */
  function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) {
      return;
    }

    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch (e) {
      /* If storage is unavailable, switch for this page only. */
      applyLang(lang);
      return;
    }

    window.location.reload();
  }

  /** Wires every [data-lang-toggle] button to flip the language. */
  function initLangToggle() {
    var buttons = document.querySelectorAll('[data-lang-toggle]');

    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        setLang(getLang() === 'ar' ? 'en' : 'ar');
      });
    }
  }

  /* ----------------------------------------------------------
     2. RESPONSIVE SIDEBAR
     ---------------------------------------------------------- */
  function initSidebar() {
    var toggle   = document.getElementById('sidebar-toggle');
    var sidebar  = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');

    if (!toggle || !sidebar) {
      return;                       // public pages have no sidebar
    }

    function openDrawer() {
      sidebar.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      if (backdrop) { backdrop.classList.add('is-visible'); }
    }

    function closeDrawer() {
      sidebar.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (backdrop) { backdrop.classList.remove('is-visible'); }
    }

    toggle.addEventListener('click', function () {
      if (sidebar.classList.contains('is-open')) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    /* Escape closes the drawer — keyboard accessibility. */
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    });
  }

  /* ----------------------------------------------------------
     3. ACTIVE NAVIGATION LINK
     ---------------------------------------------------------- */
  function initActiveNav() {
    var path  = window.location.pathname.split('/').pop() || 'index.html';
    var links = document.querySelectorAll('.sidebar__link, #site-header .nav-link');

    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href');
      if (!href || href.charAt(0) === '#') {
        continue;
      }

      var target = href.split('/').pop().split('#')[0];
      if (target === path) {
        links[i].classList.add('active');
        links[i].setAttribute('aria-current', 'page');
      }
    }
  }

  /* ----------------------------------------------------------
     4. SHARED HELPERS
     ---------------------------------------------------------- */

  /** Escapes user-entered text before it is placed into the page. */
  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = String(text === undefined || text === null ? '' : text);
    return div.innerHTML;
  }

  /**
   * Formats an ISO date (YYYY-MM-DD) for the active language.
   * @param {string} iso
   * @returns {string}
   */
  function formatDate(iso) {
    if (!iso) { return '—'; }

    var parts = String(iso).split('T')[0].split('-');
    if (parts.length < 3) { return iso; }

    var monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    var monthIndex = parseInt(parts[1], 10) - 1;   // operator: subtraction
    var day        = parseInt(parts[2], 10);
    var months     = (getLang() === 'ar') ? monthsAr : monthsEn;

    return day + ' ' + months[monthIndex] + ' ' + parts[0];
  }

  /** Picks the Arabic or English member of a {ar, en} pair. */
  function pick(pair) {
    if (!pair) { return ''; }
    if (typeof pair === 'string') { return pair; }
    return pair[getLang()] || pair.en || pair.ar || '';
  }

  /**
   * Shows a floating confirmation message.
   * @param {string} message
   * @param {string} [tone] "success" | "error" | "info"
   */
  function toast(message, tone) {
    var host = document.getElementById('sh-toast-host');

    if (!host) {
      host = document.createElement('div');
      host.id = 'sh-toast-host';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      host.style.cssText =
        'position:fixed;bottom:1.25rem;inset-inline-end:1.25rem;z-index:3000;' +
        'display:flex;flex-direction:column;gap:.5rem;max-width:22rem;';
      document.body.appendChild(host);
    }

    var colours = {
      success: ['#d1fae5', '#6ee7b7', '#065f46'],
      error:   ['#fee2e2', '#fca5a5', '#991b1b'],
      info:    ['#dbeafe', '#93c5fd', '#1e40af']
    };
    var set = colours[tone] || colours.info;

    var box = document.createElement('div');
    box.textContent = message;
    box.style.cssText =
      'background:' + set[0] + ';border:1.5px solid ' + set[1] + ';color:' + set[2] + ';' +
      'padding:.75rem 1rem;border-radius:10px;font-weight:600;font-size:.92rem;' +
      'box-shadow:0 10px 30px rgba(15,27,61,.18);';

    host.appendChild(box);

    window.setTimeout(function () {
      if (box.parentNode) {
        box.parentNode.removeChild(box);
      }
    }, TOAST_TIMEOUT);
  }

  /** Fills every [data-current-year] element — keeps the footer accurate. */
  function initYear() {
    var nodes = document.querySelectorAll('[data-current-year]');
    var year  = new Date().getFullYear();

    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = year;
    }
  }

  /* ----------------------------------------------------------
     BOOT
     ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    captureBaseline();
    applyLang(getLang());
    initLangToggle();
    initSidebar();
    initActiveNav();
    initYear();
  });

  /* Public API used by the other scripts and the pages. */
  return {
    getLang:    getLang,
    setLang:    setLang,
    applyLang:  applyLang,
    captureBaseline: captureBaseline,
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    pick:       pick,
    toast:      toast
  };
})();
