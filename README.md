# Word Ladder

A small wordplay ladder game. Choose a puzzle, solve its clues in order, and optionally keep the elapsed timer visible while you play.

## Run locally

Use Node 24 (the required major version is recorded in `.nvmrc`), then install dependencies and start Vite:

```sh
npm ci
npm run dev
```

To type-check and build the static site:

```sh
npm run build
npm run preview
```

Vite writes production files to `dist/`.

## Puzzle catalog

Edit `src/data/puzzles.json` to add or change puzzles. The file is a top-level array. Each puzzle has this shape:

```json
{
  "id": "example-ladder",
  "title": "Example Ladder",
  "startWord": "START",
  "steps": [
    { "clue": "A clue relating START to the next word.", "answer": "NEXT" }
  ]
}
```

Each puzzle needs a unique lowercase kebab-case `id`, a title, a start word, and at least one ordered clue-and-answer pair. Text fields should be non-empty and have no leading or trailing whitespace. The app trusts this creator-supplied data and does not validate its shape or judge clue quality. Each clue has one intended answer. Answers are displayed in uppercase; matching ignores case and outer whitespace but treats internal spaces and punctuation as significant.

The bundled catalog is public to every browser that loads the site, including its answers. This is suitable for casual play, but not hidden-answer competitive scoring.

## Publish on GitHub Pages

Push this repository to GitHub with `main` as its publishing branch. In **Settings → Pages**, choose **GitHub Actions** as the source. The workflow builds pull requests without deploying them, and publishes pushes to `main` or manual runs on `main`.

The Vite base path is set from the repository name for project sites. After the first successful deployment, the site will be available at:

```text
https://<owner>.github.io/<repository>/
```

Replace that pattern with the actual site URL once the repository is published. The site is static; it has no runtime server or database.
