# Cookie Notice

A Craft CMS 5 plugin by Alpine Digital: a cookie banner and settings dialog with three categories (necessary, analytics, marketing). It stores the visitor's choice in a cookie and reloads the page. It does **not** load or block tracking itself: the site does that, based on the cookie.

> **Important:** the plugin sends no Google Consent Mode signal. Every site with tracking must set the consent default itself from the cookie (see [Google Consent Mode](#google-consent-mode)). Without it, Google tags get no consent signal at all.

## Requirements

- Craft CMS 5 (`craftcms/cms ^5.0`). Craft 4 sites stay on 4.0.1.

## Usage

Render the notice once in the layout, after the site content:

```twig
<div id="site-container">
    {# … site … #}
</div>

{{ craft.cookieNotice.render({ style: false }) }}
```

While the notice is open, `#site-container` gets `inert`, so keep the notice outside that element.

Link to the settings from anywhere (for example the footer):

```twig
<button type="button" data-cookie-settings>{{ 'Cookie-instellingen'|t }}</button>
```

### Render settings

| Setting | Default | |
|---|---|---|
| `style` | `true` | `false` loads the JS without the plugin CSS (the site styles the notice) |
| `cookiePolicy` | first entry of the `cookiePolicy` section | an Entry (with a URL) or a URL string; used for the "cookiebeleid" link |
| `showCookieBanner` | `true` | `false` renders only the settings dialog (opened with `data-cookie-settings`) |
| `banner` / `modal` | plugin templates | path to a site template to render instead |
| `overlay` | plugin template | a Twig string to render instead |

Templates get `cookiePolicy` as passed in.

Bots get no notice. On a site with full-page caching (Blitz, a CDN, `{% cache %}` around the layout), make sure a bot can't fill the cache, or visitors get a page without the notice.

## The consent cookie

`__cookie_consent`, 182 days, `path=/; Secure; SameSite=Lax`, URI-encoded JSON:

```json
{"analytics_storage":true,"ad_storage":false}
```

| Key | Checkbox | Meaning |
|---|---|---|
| `analytics_storage` | Analytische cookies | analytics (GA4, Clarity, …) |
| `ad_storage` | Marketingcookies | marketing (Ads, Meta, embeds that track, …) |

Cookies saved with 3.2.2–4.0.1 have more keys (`ad_user_data`, `personalization_storage`, …) but also `analytics_storage` and `ad_storage`, so read only those two. When the banner is blocked by a browser plugin, the plugin saves "necessary only" and sets `__cookie_blocked`.

After every choice the plugin pushes `{event: 'cookie_refresh'}` to `dataLayer` (and `_mtm`), then reloads the page. Tags and templates read the new choice on that next page load.

## Google Consent Mode

Set the consent default on **every page**, before any Google tag, from the cookie. Use one of:

**GTM** (preferred): a tag "Consent – default" with the *Consent Mode (Google + Microsoft tags)* template on the **Consent Initialization – All Pages** trigger. Variables:

- `Cookie – consent`: 1st Party Cookie `__cookie_consent`, *URI-decode cookie* on.
- `Consent – analytics`: RegEx Table on `{{Cookie – consent}}`, pattern `"analytics_storage":true` → `granted`, default `denied`.
- `Consent – marketing`: RegEx Table on `{{Cookie – consent}}`, pattern `"ad_storage":true` → `granted`, default `denied`.

Tag values: `analytics_storage` = `{{Consent – analytics}}`; `ad_storage`, `ad_user_data`, `ad_personalization`, `personalization_storage` = `{{Consent – marketing}}`; `functionality_storage` and `security_storage` = `granted`. Then give every tag a consent requirement (*Require additional consent*: `analytics_storage` or `ad_storage`).

**SEOmatic without GTM**: in the gtag Script Template, read the cookie and call `gtag('consent', 'default', …)` before `gtag('config', …)`, and only call `config` after consent.

The full step-by-step setup (including SEOmatic templates and testing) is in the Alpine Digital GTM consent mode guide.

## Checking consent in Twig

For embeds or scripts rendered by the site:

```twig
{% set cookie = craft.cookieNotice.getCookie %}

{% if cookie and (cookie|json_decode).ad_storage ?? false %}
    {# YouTube / Spotify / … embed #}
{% else %}
    {# message + <button type="button" data-cookie-settings> #}
{% endif %}
```

Use `analytics_storage` for analytics scripts (for example Clarity) and `ad_storage` for marketing. `?? false` keeps devMode (`strict_variables`) from erroring on older cookies without the key.

## JavaScript

Events on `window`:

| Event | When |
|---|---|
| `cookienotice-banner-opened` | the banner opens on a first visit |
| `cookienotice-banner-blocked` | a browser plugin hid the banner |
| `cookienotice-modal-opened` | the settings dialog opens |
| `cookie-prop-performance-enabled` / `-disabled` | the analytics checkbox changes |
| `cookie-prop-marketing-enabled` / `-disabled` | the marketing checkbox changes |
| `cookienotice-closed` | a choice was saved (right before the reload) |

Callback with the saved cookie value (a JSON string). Register it after the plugin's script has loaded (it's added at the end of the body):

```js
window.cookieNoticeConsentChange((value) => {
    const consent = JSON.parse(value);
});
```

## Translations

nl (source), fr, en and de are included. Override strings in the site's `translations/<lang>/cookie-notice.php` with the exact source string as key.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
