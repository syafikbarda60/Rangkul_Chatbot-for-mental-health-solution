// Loads everything further down the landing while the splash plays, so a fast scroll finds it ready:
// every image on the page (lazy ones switched to eager, then decoded), the 3D models and the 3D code,
// then each 3D view on the page is built (its WebGL scene and shaders), so none is built mid-scroll.
// The browser's own cache keeps them (next.config sets the headers), so a second visit is instant.
// ponytail: keep MODELS in step with the M("...") objects in app/page.tsx and the two in Scene.
const MODELS = ["rangkul-slime", "paper-plane", "lantern", "heart", "sticky-notes", "desk-calendar", "book", "plant-growth", "laptop", "shield", "campus-bench"];

export function preloadLanding(onProgress?: (share: number) => void): Promise<void> {
  const images = [...document.images];
  images.forEach((img) => { img.loading = "eager"; });
  const jobs: Promise<unknown>[] = [
    ...images.map((img) => img.decode()),
    ...MODELS.map((m) => fetch(`/models/${m}.glb`).then((r) => r.arrayBuffer())),
    import("../ModelView"),
  ];
  let done = 0;
  // Files are 80% of the bar, building the 3D views the rest. A file that fails still counts: the page shows
  // it (or its fallback) the usual way later.
  return Promise.all(jobs.map((job) => job.catch(() => {}).then(() => onProgress?.((++done / jobs.length) * 0.8))))
    .then(() => import("../ModelView"))
    .then((m) => m.buildAllViews())
    .then(() => onProgress?.(1), () => onProgress?.(1));
}
