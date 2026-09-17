/* AstroHand — "Get the app" install bar.
 *
 * Added 2026-09-08. The site had ZERO links to the Play Store (verified with
 * grep) even though the Android app went live on 6 Sept, so every visitor —
 * including everyone who lands here from a shared reading — left without ever
 * learning the app exists. This bar is the cheapest fix: it converts traffic
 * the site already has.
 *
 * Deliberately self-contained and defensive: one <script defer> tag on every
 * page, no dependencies, its own colours (page themes differ), and the whole
 * thing wrapped in try/catch so a failure here can never take a page down.
 *
 * The Play URL carries a `referrer` so Play Console → Acquisition reports can
 * attribute installs to the website instead of lumping them into "organic".
 */
(function () {
  'use strict';

  var PLAY_URL =
    'https://play.google.com/store/apps/details?id=in.astrohand.astrohand_app' +
    '&referrer=utm_source%3Dastrohand.in%26utm_medium%3Dinstall_bar%26utm_campaign%3Dsite';

  var KEY = 'ah_appbar_dismissed_until';
  var HIDE_DAYS = 30;

  function dismissedRecently() {
    try {
      var until = window.localStorage.getItem(KEY);
      return !!until && Date.now() < parseInt(until, 10);
    } catch (e) {
      return false; // private mode / blocked storage — just show it
    }
  }

  function remember() {
    try {
      window.localStorage.setItem(KEY, String(Date.now() + HIDE_DAYS * 864e5));
    } catch (e) {
      /* nothing we can do; the bar simply reappears next visit */
    }
  }

  // Already inside the installed PWA, or the native app's webview? Then the
  // person plainly has AstroHand already — do not nag.
  function alreadyHasIt() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.navigator.standalone) return true;
      if (/AstroHand|; wv\)/i.test(navigator.userAgent)) return true;
    } catch (e) {}
    return false;
  }

  function build() {
    var bar = document.createElement('div');
    bar.id = 'ah-app-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Get the AstroHand Android app');

    bar.innerHTML =
      '<img src="/icon-192.png" alt="" width="44" height="44" class="ah-ab-icon">' +
      '<div class="ah-ab-txt">' +
        '<strong>AstroHand for Android</strong>' +
        '<span>Free Kundli, daily horoscope, matchmaking &amp; AI astrologers — offline-ready.</span>' +
      '</div>' +
      '<a class="ah-ab-cta" href="' + PLAY_URL + '" target="_blank" rel="noopener">Install</a>' +
      '<button class="ah-ab-x" type="button" aria-label="Dismiss">&times;</button>';

    var css = document.createElement('style');
    css.textContent = [
      '#ah-app-bar{position:fixed;left:0;right:0;bottom:0;z-index:99999;',
      'display:flex;align-items:center;gap:12px;padding:10px 14px;',
      'background:rgba(13,11,39,.97);border-top:1px solid rgba(200,150,60,.35);',
      'box-shadow:0 -6px 24px rgba(0,0,0,.45);',
      "font-family:'Inter',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;",
      'transform:translateY(110%);transition:transform .35s ease}',
      '#ah-app-bar.ah-in{transform:translateY(0)}',
      '.ah-ab-icon{border-radius:11px;flex:0 0 auto;background:#0d0b27}',
      '.ah-ab-txt{flex:1 1 auto;min-width:0;line-height:1.3}',
      '.ah-ab-txt strong{display:block;color:#f5dfa0;font-size:14px;font-weight:700}',
      '.ah-ab-txt span{display:block;color:#b9b2d6;font-size:11.5px;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ah-ab-cta{flex:0 0 auto;background:linear-gradient(135deg,#e8c46a,#c8963c);',
      'color:#1a1206;font-weight:800;font-size:13.5px;text-decoration:none;',
      'padding:9px 18px;border-radius:22px;white-space:nowrap}',
      '.ah-ab-cta:hover{filter:brightness(1.07)}',
      '.ah-ab-x{flex:0 0 auto;background:none;border:0;color:#8e86ad;',
      'font-size:22px;line-height:1;padding:4px 6px;cursor:pointer}',
      '.ah-ab-x:hover{color:#ede8ff}',
      '@media(max-width:420px){.ah-ab-txt span{display:none}',
      '.ah-ab-cta{padding:9px 15px}}',
      '@media(prefers-reduced-motion:reduce){#ah-app-bar{transition:none}}'
    ].join('');

    document.head.appendChild(css);
    document.body.appendChild(bar);

    // Keep the bar from sitting on top of the last line of the page.
    var pad = document.body.style.paddingBottom;
    document.body.style.paddingBottom =
      'calc(' + (pad && pad !== '0px' ? pad : '0px') + ' + 74px)';

    requestAnimationFrame(function () { bar.classList.add('ah-in'); });

    bar.querySelector('.ah-ab-x').addEventListener('click', function () {
      remember();
      bar.classList.remove('ah-in');
      document.body.style.paddingBottom = pad;
      setTimeout(function () { bar.remove(); }, 350);
    });
  }

  /* Every click on a Play Store link for this app — the bar, /app.html's
   * buttons, anything added later — sends one GA4 event, `play_store_click`.
   * Added 2026-09-17: Google Ads imports that event as the "Outbound click"
   * conversion, and the ₹14,000 Performance Max credit optimises towards it.
   * Without it, Google could only see page views and would buy cheap traffic
   * that never goes near the Play Store.
   * One capturing listener on document, so it fires once per click no matter
   * which page or element the link lives in. */
  function trackPlayClicks() {
    document.addEventListener('click', function (e) {
      try {
        var a = e.target && e.target.closest && e.target.closest('a[href*="play.google.com/store/apps/details?id=in.astrohand"]');
        if (!a || typeof window.gtag !== 'function') return;
        window.gtag('event', 'play_store_click', {
          placement: a.getAttribute('data-play') || (a.classList.contains('ah-ab-cta') ? 'install_bar' : 'link'),
          page_path: location.pathname,
          transport_type: 'beacon'
        });
      } catch (err) {
        /* tracking must never block the click */
      }
    }, true);
  }

  function start() {
    try {
      trackPlayClicks();
      if (document.getElementById('ah-app-bar')) return; // never double-inject
      // /app.html is the install page itself — its own buttons do the job.
      if (/^\/app(\.html)?\/?$/.test(location.pathname)) return;
      if (alreadyHasIt() || dismissedRecently()) return;
      // Let the page settle first so the bar is never the first thing painted.
      setTimeout(build, 1200);
    } catch (e) {
      /* swallow — an install bar must never break the site */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
