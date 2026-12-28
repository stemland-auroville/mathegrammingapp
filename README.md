# Mathegramming App: help

Help for the Mathegramming App (<https://mathegramming.web.app/>): how to use
the app, and what each of its 40 maths blocks does (library `numbers_v40.xml`).

This repository holds the source of the help book, written with
[Quarto](https://quarto.org/docs/books). It is published at
<https://stemland-auroville.github.io/mathegrammingapp/>.

## Install

1. Install Git.
2. Install Quarto from <https://quarto.org/docs/get-started/>.
3. Get the book:

   ```bash
   git clone https://github.com/stemland-auroville/mathegrammingapp.git
   cd mathegrammingapp
   ```

4. Only for PDF output, install TinyTeX:

   ```bash
   quarto install tinytex
   ```

Check the setup with `quarto check`.

## Run

Run these from the book folder.

| Command | What it does |
|---|---|
| `quarto preview` | Preview in the browser, reloading as you edit (`Ctrl+C` to stop) |
| `quarto render --to html` | Build the web version into `_book/` |
| `quarto render --to pdf` | Build the PDF (needs TinyTeX) |

## Files

| File | Purpose |
|---|---|
| `_quarto.yml` | Title, author, date, parts, chapter order and output formats |
| `index.qmd` | Welcome: where to start, how each block is explained |
| `first-script.qmd`, `screen.qmd`, `projects.qmd`, `sprites.qmd`, `own-blocks.qmd`, `trouble.qmd` | Using the app |
| `blocks.qmd` | All maths blocks at a glance, inputs they share, the list of examples |
| `write-math.qmd`, `dienes.qmd`, `number-grid.qmd`, `integers.qmd`, `ap.qmd` | Numbers |
| `factors.qmd`, `divisibility.qmd`, `hcf-lcm.qmd` | Factors |
| `fractions.qmd`, `fraction-tools.qmd` | Fractions |
| `decimals.qmd`, `fill-bar.qmd` | Decimals and percent |
| `plot.qmd`, `drawing-tools.qmd`, `pythagoras.qmd` | Graphs and surds |
| `operators.qmd`, `sensing.qmd` | Blocks in Snap!'s own Operators and Sensing groups |
| `version-history.qmd` | Appendix: changes between library versions, newest first |
| `references.qmd`, `references.bib` | Sources cited with `@key` |
| `images/app/` | Pictures of the app |
| `images/blocks/` | Pictures of the blocks (`…-script.png`) and what they draw, made in the app with library v40. `block-….png` are the blocks shown inside a sentence or a table (`-full`: with all inputs), and `write-….png` are the results in the tables of `write-math.qmd` |
| `images/logo/` | The Mathegramming logo: long (front page), square (menu), `favicon.png` (browser tab) and `link-preview.png` (the picture that messaging apps show with a link) |
| `styles.css` | Lines up the block pictures with the text, and sets the size of the logo in the menu |
| `chatbox/` | The help chatbox under the table of contents, built from the book at each render (needs Python 3) |
| `_book/` | Built output, not committed |

## Add or edit a chapter

1. Create a `.qmd` file starting with one `#` heading for the chapter
   title. Add `{#sec-name}` after the heading so other chapters can link
   to it with `@sec-name`.
2. Add it under `chapters:` in `_quarto.yml`, in the part where it
   belongs.
3. Run `quarto preview` to check it.

Show a block as a picture, with its name as the text for screen readers:
`![show dienes](images/blocks/block-show-dienes.png){.block-name width="89px"}`.
Write the names of inputs, and what is typed into them, as code in backticks.

## Save your changes

```bash
git add .
git commit -m "Describe your change"
git push origin main
```

This repository is public, so keep out anything you do not want to
share.

## Publish

Every push to `main` runs `.github/workflows/publish.yml`, which builds
the web book and publishes it to the `gh-pages` branch. Watch progress in
the repository's **Actions** tab, where you can also start it by hand
with **Run workflow**.

- If you see a 404, wait a few minutes. Then check **Settings → Pages**:
  the source should be the `gh-pages` branch, root folder.
- If the workflow fails with a permission error, check **Settings →
  Actions → General → Workflow permissions**.
