/**
 * Build-time SEO for a single-page app whose index.html is otherwise an empty <div id="root">.
 *
 * - Puts a plain HTML list of every skill and role inside #root, so crawlers and link
 *   previews that don't run JavaScript still see what the page is about. React's createRoot
 *   replaces it as soon as the app starts, so users only see the real app.
 *   The content is the same data the app shows: nothing hidden, nothing extra.
 * - Writes sitemap.xml with the build date.
 *
 * Runs on `vite build` only; the dev server keeps the empty root.
 */
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import type { RawSkill } from '../src/data/types.ts'

export const SITE_URL = 'https://pd3skillnavigator.com/'

interface RawRole {
  id: string
  name: string
  perk: { name: string; description: string } | null
  freeSkills: string[]
}

const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const descriptionText = (skill: RawSkill) =>
  skill.description.map((part) => (typeof part === 'string' ? part : part.v)).join('')

function renderStaticContent(): string {
  const skills = readJson<RawSkill[]>('../src/data/skills.json')
  const roles = readJson<RawRole[]>('../src/data/roles.json')
  const nameById = new Map(skills.map((s) => [s.id, s.name]))

  const byCategory = new Map<string, RawSkill[]>()
  for (const skill of [...skills].sort((a, b) => a.name.localeCompare(b.name))) {
    byCategory.set(skill.category, [...(byCategory.get(skill.category) ?? []), skill])
  }

  const skillSections = [...byCategory]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([category, list]) => `
<section>
<h2>${escape(category)} skills</h2>
<ul>
${list
  .map((s) => {
    const tags = s.tags.length ? ` <small>(${escape(s.tags.join(', '))})</small>` : ''
    return `<li><strong>${escape(s.name)}</strong>, ${s.cost} point${s.cost === 1 ? '' : 's'}${tags}: ${escape(descriptionText(s))}</li>`
  })
  .join('\n')}
</ul>
</section>`,
    )
    .join('')

  const roleItems = roles
    .filter((r) => r.perk)
    .map((r) => {
      const free = r.freeSkills.map((id) => nameById.get(id) ?? id).join(', ')
      return `<li><strong>${escape(r.name)}</strong>: perk ${escape(r.perk!.name)}, ${escape(r.perk!.description)}${free ? ` Free skills: ${escape(free)}.` : ''}</li>`
    })
    .join('\n')

  return `
<div class="prerender">
<h1>PAYDAY 3 Skill Navigator</h1>
<p>Filter and compare all ${skills.length} PAYDAY 3 skills by weapon type, trait, gadget and hidden effects like Dodge or Runtime. Loading the interactive navigator…</p>
<noscript><p>The filters need JavaScript. The full skill list is below.</p></noscript>
<section>
<h2>Roles</h2>
<ul>
${roleItems}
</ul>
</section>${skillSections}
</div>
`
}

export function seo(): Plugin {
  return {
    name: 'pd3-seo',
    apply: 'build',
    transformIndexHtml(html) {
      const root = '<div id="root"></div>'
      if (!html.includes(root)) throw new Error(`vite-seo: index.html has no empty ${root} to fill`)
      return html.replace(root, `<div id="root">${renderStaticContent()}</div>`)
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${today}</lastmod>
  </url>
</urlset>
`,
      })
    },
  }
}
