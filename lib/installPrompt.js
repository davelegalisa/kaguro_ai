// Keeps the browser's "install this app" offer so the Download App button can use it later.
// Chrome, Edge, and Samsung Internet send the offer (beforeinstallprompt) soon after the page loads.
// Safari on iPhone never sends it, so the button shows Add to Home Screen steps there instead.

let offer = null;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined" && !window.__kaguroInstallListening) {
  window.__kaguroInstallListening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we show our own button instead of the browser's banner
    offer = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    notify();
  });
}

export function subscribeToOffer(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getOffer = () => offer;

// An offer can only be used once.
export function forgetOffer() {
  offer = null;
  notify();
}

// True when KaGuro is already open as an installed app.
export function subscribeToDisplayMode(listener) {
  const query = window.matchMedia("(display-mode: standalone)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export function isInstalledApp() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

// Which install steps to show when the browser gives no install offer.
export function detectPlatform() {
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (/FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly/i.test(ua)) return isIOS ? "inapp-ios" : "inapp";
  if (isIOS) return "ios";
  if (/Android/i.test(ua)) return /SamsungBrowser/i.test(ua) ? "samsung" : "android";
  return "desktop";
}
