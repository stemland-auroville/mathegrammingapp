# Mathegramming App: help

Help for the Snap! maths library `numbers_v40.xml`: visual blocks for
numbers, factors, fractions, decimals and percent, graphs and surds.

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
| `index.qmd` | Introduction: loading the library, its sections, the examples |
| `write-math.qmd`, `dienes.qmd`, `number-grid.qmd`, `integers.qmd`, `ap.qmd` | Numbers |
| `factors.qmd`, `divisibility.qmd`, `hcf-lcm.qmd` | Factors |
| `fractions.qmd`, `fraction-tools.qmd` | Fractions |
| `decimals.qmd`, `fill-bar.qmd` | Decimals and percent |
| `plot.qmd`, `drawing-tools.qmd`, `pythagoras.qmd` | Graphs and surds |
| `operators.qmd`, `sensing.qmd`, `angles.qmd` | Blocks in Snap!'s own Operators, Sensing and Pen sections |
| `version-history.qmd` | Appendix: changes between library versions, newest first |
| `references.qmd`, `references.bib` | Sources cited with `@key` |
| `images/v40/` | Pictures, taken from the Word guide `SnapLibDocumentation_v40.docx` |
| `_book/` | Built output, not committed |

## Add or edit a chapter

1. Create a `.qmd` file starting with one `#` heading for the chapter
   title. Add `{#sec-name}` after the heading so other chapters can link
   to it with `@sec-name`.
2. Add it under `chapters:` in `_quarto.yml`, in the part where it
   belongs.
3. Run `quarto preview` to check it.

Write block names and what is typed into them as code, in backticks:
`` `show dienes [444] step [auto]` ``.

## Pictures from a new Word guide

To pull the pictures out of a newer version of the Word guide:

```bash
quarto pandoc SnapLibDocumentation_v41.docx -t markdown --extract-media=new -o new.md
```

The pictures are saved in `new/media/`. Copy the ones you need into a new
folder such as `images/v41/`, so pictures with the same name do not
overwrite each other. Word files are ignored by Git (`.gitignore`), so
they are not published by accident.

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
