# Help chatbox

Answers questions from the help book, under the table of contents of each page. Where the window is
too narrow for that, a Help button opens it. It looks answers up in the book: it is not an AI,
and questions never leave the device.

Quarto runs `build.py` after each render (`post-render` in `_quarto.yml`). It cuts the finished pages
into sections and writes the chatbox to `_book/chatbox/`, so the answers always match the book.
It needs only Python 3.8 or later.

| File | Purpose |
|---|---|
| `build.py` | Builds the chatbox from the rendered pages |
| `src/suggestions.js` | The questions suggested on each page: change them here |
| `src/search.js` | Finds the section. Words with the same meaning are listed at the top |
| `src/widget.js` | Puts the chatbox on the page |
| `src/app.js`, `src/style.css`, `src/index.html` | The chatbox itself |
| `src/sw.js` | Saves the chatbox on the device, so that it opens faster and works offline |
| `tests/` | Questions and the sections that should answer them |

After `quarto render --to html`, run the tests with Node.js:

```bash
node chatbox/tests/test-suggestions.js
node chatbox/tests/test.js
```

A section name in `tests/questions*.json` has to be changed when that section is renamed in the book.
The version history and the references are left out of the answers.
