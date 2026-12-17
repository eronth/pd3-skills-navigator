# PAYDAY 3 skill navigator

A filterable browser for the PAYDAY 3 Skills and Roles skills. The official simulator has few filters, so this one adds them.

```sh
npm install
npm run dev     # local dev server
npm test        # filter logic tests
npm run build   # typecheck + production build
```

## Data

The skills and roles come from the official simulator at https://www.paydaythegame.com/payday3/skills/. Both scrapers are pasted into the DevTools console on that page. Each first reads the simulator's own data file (`skillinfo.json`); if that fails, it falls back to hovering the cards and reading the page. Neither equips anything.

1. **Scrape roles.** Paste [scripts/1. scrape-pd3-roles.js](<scripts/1. scrape-pd3-roles.js>). It downloads `pd3-roles.json`.
2. **Scrape skills.** Paste [scripts/2. scrape-pd3-skills.js](<scripts/2. scrape-pd3-skills.js>). It downloads `pd3-skills.json`.
3. **Normalize.** Put both files in `scripts/scrape-results/` and run `npm run data`. That runs `data:skills` then `data:roles`. Run either one alone to pass your own file, e.g. `npm run data:roles -- path/to/pd3-roles.json`.
   - `data:skills` writes [src/data/skills.json](src/data/skills.json).
   - `data:roles` writes [src/data/roles.json](src/data/roles.json). It adds `novice`, the app's no-role default, which isn't on the site. It also warns about any role without a perk or 1 to 3 `freeSkills`, and any free skill id missing from `skills.json`. That's why skills go first.

Each normalizer lists anything that looks wrong under "Check these". `npm test` checks every role's free skill ids too.

Where the simulator's data doesn't match the game, add a fix to [scripts/corrections.json](scripts/corrections.json). Fixes are applied to the scrape before it's normalized, so write fields and values exactly as they appear in `scripts/scrape-results/`, and copy the wrong text straight from there. The file has a `skills` section and a `roles` section, each keyed by id. In each entry, every field except `why` is one of:

- `"name": { "from": "Stockpile: Tool", "to": "Stockpile: Tools" }` changes the value only while the scrape still says `from`. Use this form by default. If the site changes to something else (say both rename it "Stockpile: Gadgets"), nothing is reverted and the normalizer tells you to update or remove the fix.
- `"name": "Stockpile: Tools"` always uses this value.

The app reads a skill's description from `descriptionHtml`, so correct that field, keeping the scrape's `<b class=\"pd3value\">` markup around numbers. To fix one value inside a nested object, use a dotted path such as `"perk.description"` on a role.

The normalizer also flags fixes to remove: ones the site already matches, ones for ids that are gone, and misspelled fields.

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
