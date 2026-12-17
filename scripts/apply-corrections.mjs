// Applies scripts/corrections.json: hand-kept fixes for where the simulator's data doesn't match the game.
// Each entry is keyed by id; every field except "why" replaces that field in the normalized output.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const file = resolve('scripts/corrections.json')

/** Corrects items in place. Anything stale or misspelled goes into problems. Returns how many fields changed. */
export function applyCorrections(kind, items, problems) {
  const fixes = JSON.parse(readFileSync(file, 'utf8'))[kind] ?? {};
  const byId = new Map(items.map((it) => [it.id, it]));

  let applied = 0;
  for (const [id, fix] of Object.entries(fixes)) {
    const item = byId.get(id);
    if (!item) {
      problems.push(`corrections.json: no ${kind} with id ${id}, remove it`);
      continue;
    }
    
    for (const [field, value] of Object.entries(fix)) {
      if (field === 'why') { continue; }
      if (!(field in item)) { problems.push(`corrections.json: ${id} has no field "${field}"`); }
      else if (JSON.stringify(item[field]) === JSON.stringify(value)) {
        problems.push(`corrections.json: ${id} "${field}" is already ${JSON.stringify(value)} on the site, remove it`);
      } else {
        item[field] = value;
        applied++;
      }
    }
  }
  return applied;
}
