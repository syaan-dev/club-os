import * as WebBrowser from "expo-web-browser";

// Public, hosted policy pages. These same URLs must also be set in the Apple
// App Store and Google Play store listings. Replace the placeholders once the
// pages are published (see docs/legal/*_DRAFT.md for the source content).
export const TERMS_URL = "https://eiwrxzlrusrligsvidee.supabase.co/storage/v1/object/public/public-docs/terms.html";
export const PRIVACY_URL = "https://eiwrxzlrusrligsvidee.supabase.co/storage/v1/object/public/public-docs/privacy.html";

// Version strings recorded against each consent in `policy_acceptances`. Bump
// these (and re-host the page) whenever the corresponding policy changes.
export const TERMS_VERSION = "2026-07-21";
export const PRIVACY_VERSION = "2026-07-21";
export const AGE_GATE_VERSION = "2026-07-21";

export async function openTerms(): Promise<void> {
  await WebBrowser.openBrowserAsync(TERMS_URL);
}

export async function openPrivacy(): Promise<void> {
  await WebBrowser.openBrowserAsync(PRIVACY_URL);
}
