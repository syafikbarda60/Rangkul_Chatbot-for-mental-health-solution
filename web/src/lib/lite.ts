// Lite mode: html[data-lite], set before the first paint by the head script in app/layout on a slow
// device (4 cores or fewer, 4 GB or less), with data saver on, or by the student's own switch in Profil.
// 3D views become their painted stills (three.js is never downloaded), blur and grain rest, the demo
// video holds one frame and the page scrolls natively.
export const LITE_KEY = "rk-lite"; // "1" forces lite, "0" forces full; unset follows the device

export const isLite = () => typeof document !== "undefined" && "lite" in document.documentElement.dataset;

/** The Profil switch: remembers the choice and reloads, so every view picks it up. */
export function setLite(on: boolean) {
  try { localStorage.setItem(LITE_KEY, on ? "1" : "0"); } catch { /* storage off: this visit only */ }
  location.reload();
}
