# Dev Journal

A Markdown-powered daily learning log to capture wins, questions, and resource links.

## Snapshot
- Stack: React + Vite + Tailwind CSS
- Purpose: lightweight personal notebook you can deploy quickly
- Status: Editor, autosave, and timeline filtering ready for iteration

## Features
- Live Markdown editor with preview pane powered by `react-markdown` and GFM support.
- Autosaves your in-progress draft locally and publishes to a timeline on demand.
- Tag chips and keyword search to filter previous entries without leaving the page.
- Timeline cards with quick edit/preview actions for rapid iteration.

## Development

```bash
npm install
npm run dev
```

The project shares ESLint and Prettier settings from the repo root. Run `npm run lint` before committing to stay consistent.

## TODO
- [ ] Write basic tests for the entry reducer logic
- [ ] Prepare initial deployment to Vercel

## Notes
Document rough ideas, component sketches, or useful resources here before coding.
