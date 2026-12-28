(function () {
  "use strict";
  const data = globalThis.HELP_DATA, finder = HelpSearch.create(data);
  const $ = (id) => document.getElementById(id);
  const chat = $("chat"), reader = $("reader"), body = $("reader-body");
  const EXAMPLES = ["How do I multiply two fractions?", "My script is gone", "How do I save my project?", "Show long division", "How do I find the LCM?", "How do I use it on a phone?"];
  let lastPage = "";
  // How this page is shown: "" on its own, "popup" from a Help button, "column" beside the help book.
  const mode = parent !== window ? new URLSearchParams(location.search).get("embed") || "" : "";
  const narrow = mode === "column";
  if (narrow) {
    document.body.classList.add("column");
    document.querySelector(".top h1").textContent = "Ask for help";
    document.getElementById("q").placeholder = "Ask a question";
  }

  // The page of the help book that the chatbox is on, and what to suggest there.
  const here = mode && data.chapters.find((c) => c.page === new URLSearchParams(location.search).get("page") && c.page !== "index.html");
  const ideas = !here ? [] : (globalThis.HELP_SUGGESTIONS || {})[here.page] ||
    data.units.slice(here.first, here.first + here.count).map((u) => u.title).filter((t) => t !== "Messages").slice(0, 3);
  const asks = (list) => list.map((e) => [e, "", () => ask(e)]);

  let replaying = false, past = [];
  if (mode) try { past = JSON.parse(sessionStorage.getItem("mathegramming-helper")) || []; } catch { past = []; }
  const saved = past.slice();
  function remember(x) {
    if (!mode || replaying) return;
    saved.push(x);
    try { sessionStorage.setItem("mathegramming-helper", JSON.stringify(saved.slice(-8))); } catch { /* storage is off */ }
  }

  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  }

  // The text comes from the book, cleaned by build.py. What the user types is never put in as HTML.
  function book(unit) {
    const box = el("div", { className: "book", innerHTML: unit.html });
    for (const t of box.querySelectorAll("table")) {
      const wrap = el("div", { className: "scroll" });
      t.replaceWith(wrap);
      wrap.append(t);
    }
    return box;
  }

  function choices(list) {
    return el("div", { className: "choices" }, ...list.map(([label, note, go]) => {
      const b = el("button", { type: "button", onclick: go }, label);
      if (note) b.append(el("small", {}, note));
      return b;
    }));
  }
  function pick(u) { remember({ u: u.id }); mine(u.title); answer(u); }
  const topic = (u) => [u.title, u.title === u.chapter ? "" : u.chapter, () => pick(u)];

  function mine(text) {
    const n = el("div", { className: "mine" }, el("p", {}, text));
    chat.append(n);
    return n;
  }
  function say(...kids) {
    const n = el("div", { className: "reply" }, ...kids);
    chat.append(n);
    return n;
  }
  function settle() {
    const all = chat.querySelectorAll(".mine");
    // Not scrollIntoView: that would also scroll the page around the chatbox.
    if (all.length) chat.scrollTop = all[all.length - 1].offsetTop - 12;
  }

  function answer(unit, terms, others) {
    lastPage = unit.page;
    const content = book(unit), actions = el("div", { className: "actions" });
    const card = say();
    if (unit.title !== unit.chapter) card.append(el("p", { className: "from" }, unit.chapter));
    card.append(el("h2", {}, unit.title), content);

    let hit = null;
    if (terms) {
      const rows = [...content.querySelectorAll("tbody tr")].map((r) => {
        const alts = [...r.querySelectorAll("img")].map((i) => i.alt).join(" ");
        return [finder.match(terms, r.textContent + " " + alts), r];
      }).sort((a, b) => b[0] - a[0]);
      if (rows.length > 1 && rows[0][0] >= 0.6 && rows[0][0] > rows[1][0]) (hit = rows[0][1]).classList.add("hit");
    }
    actions.append(el("button", { type: "button", className: "more", onclick: () => read(unit) }, narrow ? "Open in the book" : "Read the whole chapter"));
    card.append(actions);
    // Shorten a long answer, unless the row that answers the question would be hidden.
    const low = hit && hit.getBoundingClientRect().bottom - content.getBoundingClientRect().top > (narrow ? 230 : 360);
    if (!low && content.scrollHeight > (narrow ? 400 : 620)) {
      content.classList.add("clip");
      const all = el("button", { type: "button", className: "more" }, "Show all of it");
      all.onclick = () => { content.classList.remove("clip"); all.remove(); };
      actions.prepend(all);
    }
    if (others && others.length) card.append(el("p", { className: "others" }, "Not what you meant? Try one of these."), choices(others.map(topic)));
    settle();
  }

  function reply(question) {
    const s = question.toLowerCase().replace(/[^a-z ]/g, "").trim();
    if (/^(hi|hello|hey|vanakkam|namaste|good (morning|afternoon|evening))( there)?$/.test(s)) {
      say(el("p", {}, "Hello! What would you like to make or find out?"), choices(EXAMPLES.slice(0, 3).map((e) => [e, "", () => ask(e)])));
      return settle();
    }
    if (/^(thanks|thank you|ok|okay|great|nice|cool)( .*)?$/.test(s) && s.split(" ").length < 5) {
      say(el("p", {}, "You're welcome. Ask me anything else about the app."));
      return settle();
    }
    const { hits, sure, terms } = finder.search(question, lastPage, here && here.page);
    if (sure) {
      const best = hits[0], others = hits.slice(1).filter((h) => h.score > best.score * 0.45).slice(0, 3).map((h) => h.unit);
      return answer(best.unit, terms, others);
    }
    const near = hits.slice(0, 3).map((h) => h.unit);
    say(el("p", {}, "I couldn't find that in the help book. I only know about the Mathegramming App. Try naming the block or the maths topic, such as “fractions” or “show dienes”."),
      ...(near.length ? [el("p", { className: "others" }, "These are the closest topics."), choices(near.map(topic))] : []));
    settle();
  }
  function ask(question) {
    question = question.trim();
    if (!question) return;
    remember({ q: question });
    mine(question);
    reply(question);
  }

  function open(title) {
    $("reader-title").textContent = title;
    body.replaceChildren();
    if (!reader.open) reader.showModal();
    body.scrollTop = 0;
  }
  function read(unit) {
    if (narrow) return parent.postMessage({ mathegrammingPage: unit.id }, "*");
    const c = data.chapters.find((x) => x.page === unit.page);
    open(c.title);
    let target = null;
    for (const u of data.units.slice(c.first, c.first + c.count)) {
      const h = el("h3", {}, u.title);
      if (u.title !== c.title) body.append(h);
      const b = book(u);
      body.append(b);
      if (u === unit) target = u.title !== c.title ? h : b;
    }
    body.append(el("p", {}, el("a", { href: data.site + c.page, target: "_blank", rel: "noopener" }, "Open this chapter in the online book")));
    if (target && unit !== data.units[c.first]) body.scrollTop = target.offsetTop - body.offsetTop - 8;
  }
  function contents() {
    open("All topics");
    body.append(el("ul", { className: "topics" }, ...data.chapters.map((c) =>
      el("li", {}, el("button", { type: "button", onclick: () => read(data.units[c.first]) }, c.title)))));
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-ref]");
    if (!a) return;
    e.preventDefault();
    const unit = data.units[data.alias[a.dataset.ref]];
    if (unit) read(unit);
  });
  reader.addEventListener("click", (e) => { if (e.target === reader) reader.close(); });
  $("close").onclick = () => reader.close();
  $("contents").onclick = contents;
  $("ask").addEventListener("submit", (e) => { e.preventDefault(); ask($("q").value); $("q").value = ""; });

  say(el("p", {}, "Ask me how to do something in the Mathegramming App. I look up the answer in the help book, and your questions stay on this device."),
    ...(here ? [] : [choices(asks(EXAMPLES.slice(0, narrow ? 3 : 6)))]));
  const suggest = () => {
    if (here) say(el("p", { className: "others" }, `About this page: ${here.title}`), choices(asks(ideas)));
  };
  if (!past.length) suggest();
  if (mode === "popup") {
    const hide = () => parent.postMessage("mathegramming-helper:close", "*");
    $("hide").hidden = false;
    $("hide").onclick = hide;
    document.querySelector(".top h1").textContent = "Helper"; // little room beside two buttons
    addEventListener("keydown", (e) => { if (e.key === "Escape" && !reader.open) hide(); });
  }
  // On another page, take up the conversation where it was. It is forgotten when the tab is closed.
  replaying = true;
  for (const x of past) {
    if (x.q) ask(x.q);
    else { const u = data.units.find((v) => v.id === x.u); if (u) pick(u); }
  }
  replaying = false;
  if (past.length && here) { // a page further on: its own suggestions, below the conversation so far
    suggest();
    chat.scrollTop = chat.scrollHeight;
  }
  const first = new URLSearchParams(location.search).get("q"); // a Help button can open index.html?q=draw+fraction
  if (first) ask(first.slice(0, 300));

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready)
      .then(() => { $("offline").hidden = narrow; setTimeout(() => { $("offline").hidden = true; }, 8000); }).catch(() => {});
  }
})();
