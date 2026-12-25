/* A guide's page: the look chosen on the desktop, and the same sky behind the window. */
{
  const root = document.documentElement, LOOKS = { gtk: "GTK", classic: "Classic", terminal: "Terminal" };
  const night = matchMedia("(prefers-color-scheme: dark)");
  const keep = { get: k => { try { return localStorage.getItem("aj-" + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem("aj-" + k, v); } catch { /* fine without */ } } };
  let look = LOOKS[keep.get("look")] ? keep.get("look") : "gtk", up = keep.get("up") !== "no";
  const mode = keep.get("mode");
  const dress = () => {
    root.dataset.look = look;
    root.dataset.scheme = mode === "dark" || (mode === "sky" ? !up : mode !== "light" && night.matches) ? "dark" : "light";
  };
  dress();
  root.classList.add("js", "ready");
  night.addEventListener("change", dress);
  if (matchMedia("(max-width: 1000px)").matches) document.addEventListener("DOMContentLoaded", () => document.querySelector(".toc")?.removeAttribute("open"));
  window.dressGuide = () => {
    const button = document.getElementById("bar-look"), name = () => { button.textContent = "Look: " + LOOKS[look]; };
    name();
    const shut = document.querySelector(".page .shut"); shut.hash = shut.dataset.place; // the same page in its window there
    button.addEventListener("click", () => { const k = Object.keys(LOOKS); look = k[(k.indexOf(look) + 1) % k.length]; keep.set("look", look); dress(); name(); });
    // On a small screen the window covers the sky, so nothing is drawn there.
    if (matchMedia("(min-width: 761px)").matches) Sky.start();
    if (mode === "sky") Sky.onchange(s => { if (up !== s.alt > 0) { up = s.alt > 0; keep.set("up", up ? "yes" : "no"); dress(); } });
  };
}
