// A slow device: html[data-lite], set before the first paint by the head script in app/layout when the
// device has 4 cores or fewer, 4 GB or less, or data saver on. Nothing is switched off there: the 3D
// views draw at 1x and 30fps (components/ModelView) so they stay smooth.
export const isLite = () => typeof document !== "undefined" && "lite" in document.documentElement.dataset;
