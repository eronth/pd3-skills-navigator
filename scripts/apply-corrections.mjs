// Applies scripts/corrections.json: hand-kept fixes for where the simulator's data doesn't match the game.
// Each entry is keyed by id. Every field except "why" is either
//   "field": value                     always use this value, or
//   "field": { "from": a, "to": b }    use b only while the site still says a.
// textForms lets a field be written as plain text (e.g. a description) instead of its stored shape.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve('scripts/corrections.json');

const isFromTo = (rule) => (
  rule !== null && typeof rule === 'object' 
  && !Array.isArray(rule) 
  && Object.keys(rule).sort().join() === 'from,to'
);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Corrects items in place. Anything stale or unexpected goes into problems. Returns how many fields changed. */
export function applyCorrections(kind, items, problems, textForms = {}) {
  const fixes = JSON.parse(readFileSync(file, 'utf8'))[kind] ?? {};
  const byId = new Map(items.map((it) => [it.id, it]));
  let applied = 0;
  for (const [id, fix] of Object.entries(fixes)) {
    const item = byId.get(id);
    if (!item) {
      problems.push(`corrections.json: no ${kind} with id ${id}, remove it`);
      continue;
    }

    for (const [field, rule] of Object.entries(fix)) {
      if (field === 'why') { continue; }
      if (!(field in item)) {
        problems.push(`corrections.json: ${id} has no field "${field}"`);
        continue;
      }

      const form = textForms[field];
      const stored = (v) => (form && typeof v === 'string' ? form.fromText(v) : v);
      const shown = (v) => JSON.stringify(form ? form.toText(v) : v);
      const conditional = isFromTo(rule);
      const to = stored(conditional ? rule.to : rule);

      if (same(item[field], to)) {
        problems.push(`corrections.json: ${id} "${field}" is already ${shown(to)} on the site, remove it`);
      } else if (conditional && !same(item[field], stored(rule.from))) {
        problems.push(
          `corrections.json: ${id} "${field}" not changed: the site now says ${shown(item[field])}, not ${shown(stored(rule.from))}. Update or remove it`,
        );
      } else {
        item[field] = to;
        applied++;
      }
    }
  }
  return applied;
}
