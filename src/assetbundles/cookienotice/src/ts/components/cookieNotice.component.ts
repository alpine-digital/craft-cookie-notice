import { A11yUtils } from '../utils/a11y.utils';
import 'wicg-inert';

declare global {
  interface Window {
    dataLayer: any;
    _mtm: any;
    cookieNoticeConsentChange: any;
  }
}

export class CookieNoticeComponent {
  private consentCookie = '__cookie_consent';
  private blockedCookie = '__cookie_blocked';
  private siteContainer: HTMLElement;
  private cookieModal: HTMLElement;
  private modalTrigger: HTMLElement | null = null;
  private onConsentChange: Function;

  constructor() {
    let shouldRun: boolean;

    if (
      /bot|google|baidu|bing|msn|duckduckbot|teoma|slurp|yandex/i.test(
        navigator.userAgent
      )
    ) {
      shouldRun = false;
    } else {
      shouldRun = !this.getCookie(this.consentCookie);
    }

    window.cookieNoticeConsentChange = (callback: Function) => {
      this.onConsentChange = callback;
    };

    this.siteContainer = document.getElementById('site-container');

    const cookieBanner = document.getElementById('cookienotice-banner');

    if (shouldRun && cookieBanner) {
      cookieBanner.classList.remove('hidden');
      A11yUtils.keepFocus(cookieBanner);
      cookieBanner.focus();

      const cookieOverlay = document.getElementById('cookienotice-overlay');
      cookieOverlay.classList.remove('hidden');

      this.setSiteContainerInert();

      this.triggerEvent('cookienotice-banner-opened');

      setTimeout(() => {
        if (cookieBanner.classList.contains('hidden')) {
          return;
        }
        if (
          window.getComputedStyle(cookieOverlay).display === 'none' ||
          window.getComputedStyle(cookieBanner).display === 'none'
        ) {
          console.info(
            'The cookie notice cannot be shown because it is blocked by a browser plugin.'
          );
          this.setSiteContainerInert(false);
          this.setCookie(
            this.consentCookie,
            '182',
            JSON.stringify({ analytics_storage: false, ad_storage: false })
          );
          this.setCookie(this.blockedCookie, '182', true);
          this.triggerEvent('cookienotice-banner-blocked');
          this.triggerEvent('cookienotice-closed');
        }
      }, 500);
    }
    document.body.addEventListener('click', this.clickListener.bind(this));
  }

  private clickListener(event: Event) {
    const element = event.target as HTMLElement;
    if (!element) {
      return;
    }

    if (element.classList) {
      if (element.hasAttribute('data-cookie-settings')) {
        event.preventDefault();
        this.modalTrigger = element;
        const cookieBanner = document.getElementById('cookienotice-banner');

        if (cookieBanner) {
          cookieBanner.classList.add('hidden');
        }

        this.renderCookieModal();

        setTimeout(() => {
          if (this.cookieModal.classList.contains('hidden')) {
            return;
          }
          if (window.getComputedStyle(this.cookieModal).display == 'none') {
            alert('Cookienotice settings modal is blocked by a browser plugin');
          } else {
            this.setSiteContainerInert();
          }
        }, 500);
      } else if (element.closest('[data-cookienotice-dismiss]')) {
        event.preventDefault();
        this.closeCookieModalWithoutSave();
      } else if (element.hasAttribute('data-cookie-essentials')) {
        event.preventDefault();
        this.setCookie(
          this.consentCookie,
          '182',
          JSON.stringify({ analytics_storage: false, ad_storage: false })
        );
        this.closeCookieNotice(this.cookieModal);
      } else if (element.hasAttribute('data-cookie-accept')) {
        event.preventDefault();
        this.setCookie(
          this.consentCookie,
          '182',
          JSON.stringify({ analytics_storage: true, ad_storage: true })
        );
        this.closeCookieNotice(this.cookieModal);
      } else if (element.hasAttribute('data-cookienotice-close')) {
        this.setUserCookiePreferences(event);
      } else if (element.hasAttribute('data-cookie-performance')) {
        this.updateCheckbox('performance');
      } else if (element.hasAttribute('data-cookie-marketing')) {
        this.updateCheckbox('marketing');
      }
    }
  }

  private closeCookieNotice(cookieModal: HTMLElement | null = null) {
    const cookieBanner = document.getElementById('cookienotice-banner');
    const cookieOverlay = document.getElementById('cookienotice-overlay');

    if (cookieBanner) {
      cookieBanner.classList.add('hidden');
    }
    if (cookieOverlay) {
      cookieOverlay.classList.add('hidden');
    }

    if (cookieModal) {
      this.cookieModal.classList.add('hidden');
    }

    this.setSiteContainerInert(false);
    this.triggerEvent('cookienotice-closed');
    location.reload();
  }

  private closeCookieModalWithoutSave() {
    this.cookieModal.classList.add('hidden');

    const cookieOverlay = document.getElementById('cookienotice-overlay');
    if (cookieOverlay) {
      cookieOverlay.classList.add('hidden');
    }

    this.setSiteContainerInert(false);

    if (this.modalTrigger) {
      this.modalTrigger.focus();
    }
  }

  private setUserCookiePreferences(event: Event) {
    event.preventDefault();
    this.setCookie(
      this.consentCookie,
      '182',
      JSON.stringify({
        analytics_storage: this.isCheckboxChecked('performance'),
        ad_storage: this.isCheckboxChecked('marketing'),
      })
    );
    this.cookieModal = document.getElementById('cookienotice-modal');
    this.closeCookieNotice(this.cookieModal);
  }

  private updateCheckbox(label, init = false) {
    const checkboxvar = document.getElementById(label) as HTMLInputElement;

    if (
      (checkboxvar.defaultChecked && !checkboxvar.checked) ||
      !checkboxvar.checked
    ) {
      checkboxvar.checked = false;
      checkboxvar.defaultChecked = false;
      if (!init) {
        this.triggerEvent(`cookie-prop-${label}-disabled`);
      }
    } else {
      checkboxvar.checked = true;
      if (!init) {
        this.triggerEvent(`cookie-prop-${label}-enabled`);
      }
    }
  }

  private getCookie(key) {
    if (!key) {
      return null;
    }
    return (
      decodeURIComponent(
        document.cookie.replace(
          new RegExp(
            '(?:(?:^|.*;)\\s*' +
              encodeURIComponent(key).replace(/[\-\.\+\*]/g, '\\$&') +
              '\\s*\\=\\s*([^;]*).*$)|^.*$'
          ),
          '$1'
        )
      ) || null
    );
  }

  private setCookie(key, expireDays, value) {
    const date = new Date();
    if (expireDays) {
      date.setTime(date.getTime() + expireDays * 24 * 60 * 60 * 1000);
    }
    let expires = date.toUTCString();
    document.cookie =
      encodeURIComponent(key) +
      '=' +
      encodeURIComponent(value) +
      (expires ? '; expires=' + expires : '') +
      '; path=/; Secure; SameSite=Lax';

    if (key !== this.consentCookie) {
      return;
    }

    if (this.onConsentChange) {
      this.onConsentChange(value);
    }

    if (window.dataLayer) {
      window.dataLayer.push({ event: 'cookie_refresh' });
    }

    if (window._mtm) {
      window._mtm.push({ event: 'cookie_refresh' });
    }
  }

  private renderCookieModal() {
    //check if the cookienotice was already opened before
    const cookieBanner = document.getElementById('cookienotice-banner');
    if (cookieBanner) {
      cookieBanner.classList.add('hidden');
    }
    this.cookieModal = document.getElementById('cookienotice-modal');
    if (this.cookieModal) {
      this.cookieModal.classList.remove('hidden');
      this.triggerEvent('cookienotice-modal-opened');
    }

    const cookieOverlay = document.getElementById('cookienotice-overlay');
    cookieOverlay.classList.remove('hidden');

    const dismissButton = this.cookieModal.querySelector('[data-cookienotice-dismiss]') as HTMLButtonElement | null;
    if (dismissButton) {
      const hasChoice = Boolean(this.getCookie(this.consentCookie));
      dismissButton.classList.toggle('hidden', !hasChoice);
      dismissButton.disabled = !hasChoice;
    }

    A11yUtils.keepFocus(this.cookieModal);
    this.cookieModal.focus();

    const cookieGdpr = this.getCookie(this.consentCookie);

    if (!cookieGdpr) return;

    let cookieData: { analytics_storage?: unknown; ad_storage?: unknown } = {};
    try {
      cookieData = JSON.parse(cookieGdpr) ?? {};
    } catch (e) {
      cookieData = {};
    }

    (document.getElementById('performance') as HTMLInputElement).checked =
      cookieData.analytics_storage === true;
    this.updateCheckbox('performance', true);
    (document.getElementById('marketing') as HTMLInputElement).checked =
      cookieData.ad_storage === true;
    this.updateCheckbox('marketing', true);
  }

  private isCheckboxChecked(checkboxId) {
    let checkbox = document.getElementById(checkboxId) as HTMLInputElement;
    if (checkbox.checked === true || checkbox.defaultChecked) {
      return true;
    }
    return false;
  }

  private setSiteContainerInert(set = true) {
    if (this.siteContainer && set) {
      this.siteContainer.setAttribute('inert', '');
      document.documentElement.classList.add('overflow-hidden');
    }
    if (this.siteContainer && !set) {
      this.siteContainer.removeAttribute('inert');
      document.documentElement.classList.remove('overflow-hidden');
    }
  }

  private triggerEvent(eventName: string) {
    const event = new Event(eventName);
    window.dispatchEvent(event);
  }
}
