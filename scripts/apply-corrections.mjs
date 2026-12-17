// Applies scripts/corrections.json to a raw scrape (pd3-skills.json / pd3-roles.json) before it's normalized:
// hand-kept fixes for where the simulator's data doesn't match the game. Values are written exactly as
// they appear in the scrape, so you can copy the wrong text straight from it.
// Each entry is keyed by id. Every field except "why" is either
//   "field": value                     always use this value, or
//   "field": { "from": a, "to": b }    use b only while the scrape still says a.
// A field can be a dotted path into a nested object, e.g. "perk.description".
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve('scripts/corrections.json');

const isFromTo = (rule) => (
  rule !== null && typeof rule === 'object'
  && !Array.isArray(rule) && Object.keys(rule).sort().join() === 'from,to'
);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (o) => o !== null && typeof o === 'object';

/** Finds the object holding a (possibly dotted) field, or null if it doesn't exist. */
function locate(item, path) {
  const keys = path.split('.');
  const key = keys.pop();
  const parent = keys.reduce((o, k) => (isObject(o) ? o[k] : undefined), item);
  return (isObject(parent) && key in parent ? { parent, key } : null);
}

/** Corrects items in place. Anything stale or unexpected goes into problems. Returns how many fields changed. */
export function applyCorrections(kind, items, problems) {
  const fixes = JSON.parse(readFileSync(file, 'utf8'))[kind] ?? {}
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
      const at = locate(item, field);
      if (!at) {
        problems.push(`corrections.json: ${id} has no field "${field}"`);
        continue;
      }
      const current = at.parent[at.key] ;
      const conditional = isFromTo(rule);
      const to = conditional ? rule.to : rule;

      if (same(current, to)) {
        problems.push(`corrections.json: ${id} "${field}" is already ${JSON.stringify(to)} on the site, remove it`);
      } else if (conditional && !same(current, rule.from)) {
        problems.push(
          `corrections.json: ${id} "${field}" not changed: the site now says ${JSON.stringify(current)}, not ${JSON.stringify(rule.from)}. Update or remove it`,
        );
      } else {
        at.parent[at.key] = to;
        applied++;
      }
    }
  }
  return applied;
}
