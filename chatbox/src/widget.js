/* Adds the chatbox to any page. The helper folder is a copy of dist/.

   A Help button in the corner:
     <script src="helper/widget.js" defer></script>

   In the help book, under the table of contents (and a Help button where there is no room for it):
     <script src="helper/widget.js" data-under="#quarto-margin-sidebar" defer></script> */
(function () {
  "use strict";
  const script = document.currentScript, base = new URL(".", script.src).href;
  const column = script.dataset.under ? document.querySelector(script.dataset.under) : null;
  const ROOM = 220; // the narrowest column, in pixels, that the chatbox fits in
  const WIDE = 400, TEXT = 600; // the width it grows to, and the least that is left for the text

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
<style>
  :host { all: initial; }
  button { position: fixed; right: max(16px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 2147483000;
    min-height: 48px; padding: 0 22px; font: 600 16px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1e2535;
    background: #8bc118; border: 0; border-radius: 24px; box-shadow: 0 2px 10px rgb(30 37 53 / .3); cursor: pointer; }
  button:hover { background: #9bd022; }
  button:focus-visible { outline: 3px solid #f68d00; outline-offset: 2px; }
  iframe { position: fixed; right: 16px; bottom: 76px; z-index: 2147483000; width: 410px; height: min(640px, calc(100dvh - 92px));
    background: #f5f7f2; border: 1px solid #b9c0cc; border-radius: 12px; box-shadow: 0 8px 32px rgb(30 37 53 / .28); }
  [hidden] { display: none; }
  @media (max-width: 520px), (max-height: 480px) { iframe { inset: 0; width: 100%; height: 100%; border: 0; border-radius: 0; } }
</style>
<button type="button" aria-expanded="false">Help</button>`;
  const button = root.querySelector("button");

  function chatbox(mode) {
    const f = document.createElement("iframe");
    f.title = "Mathegramming Helper";
    f.src = base + "index.html?embed=" + mode + "&page=" + encodeURIComponent(location.pathname.split("/").pop() || "index.html");
    return f;
  }

  // The Help button and its pop-up
  let frame = null;
  function toggle(open, keepFocus) {
    if (open && !frame) root.append(frame = chatbox("popup")); // loaded only when it is first needed
    if (frame) frame.hidden = !open;
    button.textContent = open ? "Close help" : "Help";
    button.setAttribute("aria-expanded", String(open));
    if (!keepFocus) (open ? frame : button).focus();
  }
  const isOpen = () => !!frame && !frame.hidden;
  button.onclick = () => toggle(!isOpen());
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) toggle(false); });
  document.body.append(host);

  // The chatbox under the table of contents
  let inline = null;
  // Widen the column into the empty space on its right, then a little into the text on its left.
  function widen(fits) {
    const main = column.parentElement.querySelector("main"), c = column.style, m = main && main.style;
    c.width = c.maxWidth = c.marginLeft = c.marginRight = "";
    if (m) m.paddingRight = "";
    if (!fits) return;
    const box = column.getBoundingClientRect();
    const free = document.documentElement.clientWidth - 20 - box.left;
    const borrow = main ? Math.max(0, Math.min(WIDE - free, main.getBoundingClientRect().width - TEXT)) : 0;
    const width = Math.min(WIDE, free + borrow);
    if (width <= box.width) return;
    c.maxWidth = "none";
    c.width = width + "px";
    c.marginLeft = -borrow + "px";
    c.marginRight = -(width - borrow - box.width) + "px";
    if (m) m.paddingRight = borrow + "px";
  }
  function arrange() {
    widen(false);
    const fits = column.getBoundingClientRect().width >= ROOM;
    if (fits && !inline) {
      const style = document.createElement("style");
      style.textContent = `
        .mg-help-column { display: flex !important; flex-direction: column; }
        .mg-help-column > nav { flex: 0 1 auto; min-height: 120px; overflow-y: auto; }
        .mg-help-column > .mg-help { flex: 1 0 min(400px, 60vh); width: 100%; margin: 16px 0 12px; border: 1px solid #cfd5de; border-radius: 10px; background: #fff; }
        .mg-help[hidden] { display: none; }`;
      document.head.append(style);
      inline = chatbox("column");
      inline.className = "mg-help";
      column.append(inline);
    }
    if (inline) inline.hidden = !fits;
    column.classList.toggle("mg-help-column", fits);
    widen(fits);
    if (fits && isOpen()) toggle(false, true);
    host.hidden = fits;
    host.style.display = fits ? "none" : "";
  }
  if (column) {
    arrange();
    addEventListener("resize", arrange);
  }

  addEventListener("message", (e) => {
    if (frame && e.source === frame.contentWindow && e.data === "mathegramming-helper:close") toggle(false);
    if (inline && e.source === inline.contentWindow && e.data && typeof e.data.mathegrammingPage === "string") {
      const page = e.data.mathegrammingPage; // open that page of the book itself
      if (/^[\w-]+\.html(#[^\s<>"]*)?$/.test(page)) location.href = page;
    }
  });
})();
