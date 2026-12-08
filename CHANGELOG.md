# Release Notes for Cookie Notice

## 5.0.2 - 2026-12-08

### Fixed
- Plugin styling (`style: true`): the buttons get their own top margin (`.cookienotice-actions`, 1rem, 1.5rem from 51.25em) and the settings options are spaced (`.cookienotice-option + .cookienotice-option`, 1rem), so the spacing no longer depends on the site's paragraph margins.

## 5.0.1 - 2026-12-08

### Changed
- The banner's "Cookies instellen" button uses `button--outline-primary` instead of `button--primary`, so accepting and refusing stay the two equal main choices. A site that styles the notice itself needs a `.button--outline-primary` style.

## 5.0.0 - 2026-12-08

> **Check Google Consent Mode first:** the plugin no longer calls `gtag('consent', 'default' | 'update', …)`. It writes `__cookie_consent`, pushes `cookie_refresh` to the dataLayer and reloads; the site must set the consent default on every page from `__cookie_consent`: a GTM tag on the Consent Initialization trigger, or the SEOmatic gtag/GTM script template (see the README). The removed calls never gave a working signal: the default came after SEOmatic's `gtag('config')` and only on a visitor's first pageview, and every later pageview got no signal at all.
>
> **Check the styling, translations and GTM:** the settings checkboxes use new markup, and `__cookie_consent` now only holds `analytics_storage` and `ad_storage`. The checkbox `<label>` now wraps the input and uses the site's global `.checkbox` / `.checkbox-label` classes instead of `.cookienotice-check` / `.cookienotice-label`, so a site that styles the notice itself (`render({ style: false })`) must drop or retarget its `.cookienotice-check` / `.cookienotice-label` rules (e.g. to `.cookienotice-option .checkbox`). A site or GTM container that reads any other key from `__cookie_consent` (`ad_user_data`, `ad_personlization`, `personalization_storage`, `security_storage`, `functionality_storage`) must derive it from these two instead. The titles are now `<h1>`: a site with global `h1` styles should give `.cookienotice-headline` its own `line-height` (not only `font-size`). The banner text, the settings intro ("drie soorten cookies") and the analytics explanation have new translation keys: a site that overrides them in its own `translations/*/cookie-notice.php` must update those keys.

### Changed
- Removed the optional personalisation category (the `personalization` render setting, its checkbox and translations). No site used it, and since 3.1.0 a template bug showed it on every site. The settings intro says "drie soorten cookies" instead of "vier" (new translation key).
- Removed the plugin's Google Consent Mode calls (`initializeGoogleConsentMode`, `updateGoogleConsentMode`) and the `console.log` on a first visit. Consent Mode belongs in GTM or the SEOmatic script template.
- Requires Craft 5 (`craftcms/cms: ^5.0`, was `>=4.0.0`). Craft 4 sites stay on 4.0.1.
- Each settings checkbox is a `<label class="checkbox">` around the input, a `.checkbox-indicator` and a `<span class="checkbox-label">`, and is described by its explanation (`aria-describedby` on `.cookienotice-description`).
- The banner text now also says what the optional cookies are for, how to refuse them ("Enkel minimale cookies aanvaarden") and that the choice can be changed later via the cookie settings (Belgian GBA requirements for the first layer). It no longer suggests that all cookies are needed for a working website. New translation key: a site that overrides the banner text must update its key.
- The analytics explanation no longer says the website is analysed "anoniem" (anonymously): analytics tools like GA4 and Clarity use pseudonymous IDs. New text: "laten ons toe om het gebruik van de website te meten en te analyseren, zodat we de website kunnen verbeteren." New translation key: a site that overrides it in its own `translations/*/cookie-notice.php` must update the key.
- The banner and settings titles are `<h1>` instead of `<h2>`, like the other dialogs (styling uses `.cookienotice-headline`, not the element).
- The consent cookie (`__cookie_consent`) and `__cookie_blocked` now last 182 days (6 months) instead of 365, the period the Belgian GBA considers reasonable before asking for consent again. Existing cookies keep their old expiry date; visitors with a choice from before see the banner again when that runs out.
- The plugin's own templates are renamed from `_cookienotice-banner.twig`, `_cookienotice-modal.twig` and `_cookienotice-overlay.twig` to `_banner.twig`, `_modal.twig` and `_overlay.twig`. Sites that pass their own templates (`render({ banner: …, modal: … })`) are not affected.
- `__cookie_consent` only holds the two choices: `{"analytics_storage":…,"ad_storage":…}`. The other keys of the 3.2.2–4.0.1 cookie (`security_storage`, `functionality_storage`, `ad_user_data`, `personalization_storage` and the misspelt `ad_personlization`) are gone: a GTM container, SEOmatic template or Twig check that read them must derive them from `ad_storage`. Existing cookies keep the old keys until the visitor saves their choice again.

### Added
- The settings have an "Enkel minimale cookies aanvaarden" button next to "Alle cookies aanvaarden", with the same styling, so refusing is as easy as accepting on every layer (Belgian GBA). It uses the existing translation key.
- The settings have a close button (✕, "Venster sluiten" in nl/fr/en/de) when a choice was already made, for visitors who reopen the settings later (for example via a `data-cookie-settings` link in the footer). It closes without saving and returns focus to the link. On a first visit the button is hidden and disabled, so the notice can't be dismissed without a choice.

### Fixed
- The consent cookie is now written with `SameSite=Lax`. A stray quote made the attribute invalid, so browsers ignored it.
- `cookienotice-closed` fired twice after "essentials" and "accept"; it now fires once.
- The banner text and the settings intro were never translated: their translation keys didn't match the template (different quotes, missing link markup). fr, en and de now get their translation, and fr has the missing "Noodzakelijke cookies".
- With `render({ showCookieBanner: false })`, saving a choice in the settings no longer throws: the notice closes and the page reloads.
- Choosing within half a second of the banner opening no longer counts as "blocked by a browser plugin", which saved "essentials only" (also over an "accept all") and set `__cookie_blocked`.
- Closing the settings within half a second of opening them no longer leaves the page inert and unscrollable.
- A consent cookie that isn't valid JSON (or an older format) no longer breaks the settings: they open with both boxes unticked.
- The settings checkboxes always show the saved choice. Before, a box ticked without saving stayed ticked after closing (✕) and reopening.
- When a browser plugin blocks the notice, the `cookieNoticeConsentChange` callback and `cookie_refresh` run once with the consent value, instead of a second time for `__cookie_blocked`.
- Bots no longer get the notice: the bot check in `render()` didn't stop rendering. A site with full-page caching (Blitz, a CDN, `{% cache %}` around the layout) must not let a bot fill the cache, or every visitor gets a page without the notice.
- The `cookiePolicy` setting (an entry or a URL) now reaches the banner, settings and overlay templates; before, the templates read other variable names and always fell back to the first `cookiePolicy` section entry.
- A site without a `cookiePolicy` section no longer gets a PHP type error from `render()`.
- The banner and settings buttons have `type="button"`.
- The bundled `wicg-inert` polyfill is updated from 3.1.1 to 3.1.3. The old version missed native `inert` (it checked `Element.prototype` instead of `HTMLElement.prototype`), so it ran in every modern browser: it added `aria-hidden="true"` to every element with `inert` on the whole page (not only the cookie notice) and watched the whole page with a MutationObserver.
