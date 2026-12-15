# PAYDAY 3 skill navigator

A filterable browser for the PAYDAY 3 Skills and Roles skills. The official simulator has few filters, so this one adds them.

```sh
npm install
npm run dev     # local dev server
npm test        # filter logic tests
npm run build   # typecheck + production build
```

## Data

The skills come from the official simulator at https://www.paydaythegame.com/payday3/skills/.

1. **Scrape.** Paste [scripts/scrape-pd3-skills.js](scripts/scrape-pd3-skills.js) into the DevTools console on that page. It downloads `pd3-skills.json`.
2. **Normalize.** Run `npm run data -- path/to/pd3-skills.json` (by default it reads `artifacts/pd3-skills.json`). This writes [src/data/skills.json](src/data/skills.json), which the app imports.

Roles are entered by hand in [src/data/roles.json](src/data/roles.json). `novice` is the no-role default; every other role has a `perk` and 1 to 3 `freeSkills`, listed by skill id (the `id` field in `skills.json`, e.g. `pd3_skill_perk_locksmith`). `npm test` checks every id.

Hidden tags (for example "Grants Runtime") aren't in the scrape: they're inferred from descriptions by the rules in `DERIVED_TAGS` in [src/data/skills.ts](src/data/skills.ts). The same file maps tags to filter groups.

`artifacts/` holds the files from the earlier exploratory sessions: the raw scrape, a CSV export, and the original single-file HTML finder this app grew from.

## Sharing and hosting

Saved (starred) skills are kept in the browser only ([src/lib/savedSkills.ts](src/lib/savedSkills.ts)), not in links, so opening a shared link never replaces someone's saved list.

All filter state lives in the query string ([src/lib/urlState.ts](src/lib/urlState.ts)), so any view can be shared as a link. It's also saved locally, so a plain visit picks up where you left off.

Pushing to `main` deploys to GitHub Pages via [.github/workflows/deploy.yml](.github/workflows/deploy.yml). One-time setup: repo Settings > Pages > Source: "GitHub Actions".

## Icons

Each folder in `icons/` is a complete icon set built from its `favicon.svg`. Compare them all in `icons/preview.html`.

```sh
npm run icons              # rebuild every set's PNGs and .ico after editing an SVG
npm run icon:use -- e      # make a set the site's icon (copies it into public/)
```

## Layout

- `src/data/`: skill data, types, tag groups, derived tags
- `src/lib/filter.ts`: pure filtering and sorting, covered by `filter.test.ts`
- `src/components/`: filter panel, skill card, tag breakdown bars, each with its own nested-CSS file
- `src/index.css`: design tokens (colors, fonts, radii) and base element styles
