// Runs before the page is drawn, so nobody sees the wrong colours first. Without it, the site follows the device.
const root = document.documentElement, device = matchMedia("(prefers-color-scheme: dark)");
const own = () => (device.matches ? "dark" : "light");
const show = () => {
  let chosen;
  try { chosen = localStorage.getItem("theme"); } catch {}
  root.dataset.theme = chosen === "dark" || chosen === "light" ? chosen : own();
};
show();
device.addEventListener("change", show);
addEventListener("storage", show);
addEventListener("pageshow", show);
addEventListener("click", (event) => {
  if (!event.target.closest?.(".theme")) return;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  // Back to what the device says: then there is nothing to remember, and the site follows the device again.
  try { next === own() ? localStorage.removeItem("theme") : localStorage.setItem("theme", next); } catch {}
});
