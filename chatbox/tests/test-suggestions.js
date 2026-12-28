// node tests/test-suggestions.js   Every suggested question must be answered from its own page.
const path = require("path"), dist = ["../dist", "../../_book/chatbox"].map((d) => path.join(__dirname, d)).find((d) => require("fs").existsSync(d));
for (const f of ["data.js", "suggestions.js"]) require(path.join(dist, f));
const data = globalThis.HELP_DATA, { search } = require(path.join(dist, "search.js")).create(data);
let bad = 0, n = 0;
for (const c of data.chapters) {
  const list = globalThis.HELP_SUGGESTIONS[c.page];
  if (!list) console.log("no list for", c.page);
  const seen = new Set();
  for (const q of list || []) {
    n++;
    const { hits, sure } = search(q, "", c.page), top = sure && hits[0] && hits[0].unit;
    if (!top || top.page !== c.page || seen.has(top.id)) { bad++; console.log(`${c.page}  "${q}" -> ${top ? top.id : "no answer"}`); }
    if (top) seen.add(top.id);
  }
}
for (const p of Object.keys(globalThis.HELP_SUGGESTIONS)) if (!data.chapters.some((c) => c.page === p)) { bad++; console.log("no such page:", p); }
console.log(`${n - bad} of ${n} suggestions answered from their own page`);
process.exitCode = bad ? 1 : 0;
