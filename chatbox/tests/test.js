// node tests/test.js [questions file]   Checks that questions lead to the right section.
const path = require("path"), dist = ["../dist", "../../_book/chatbox"].map((d) => path.join(__dirname, d)).find((d) => require("fs").existsSync(d));
require(path.join(dist, "data.js"));
const { search } = require(path.join(dist, "search.js")).create(globalThis.HELP_DATA);
const list = require(path.resolve(process.argv[2] || path.join(__dirname, "questions.json")));
const alias = globalThis.HELP_DATA.alias, units = globalThis.HELP_DATA.units;
let first = 0, offered = 0, bad = 0;
for (const [q, ...want] of list) {
  const r = search(q), top = r.hits.slice(0, 4).map((h) => h.index);
  if (want[0] === null) {
    if (!r.sure) { first++; offered++; } else { bad++; console.log(`SHOULD NOT ANSWER  "${q}" -> ${units[top[0]].id}`); }
    continue;
  }
  const ok = want.map((w) => { if (!(w in alias)) throw new Error("No such section: " + w); return alias[w]; });
  if (r.sure && ok.includes(top[0])) { first++; offered++; continue; }
  const later = r.sure && top.some((t) => ok.includes(t));
  if (later) offered++; else bad++;
  console.log(`${later ? "OFFERED LOWER DOWN" : "MISSED            "} "${q}" sure=${r.sure} -> ${top.map((t) => units[t].id).join(", ")}`);
}
console.log(`${first} of ${list.length} right first time, ${offered} counting the suggestions below the answer`);
process.exitCode = bad ? 1 : 0;
