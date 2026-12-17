// PAYDAY 3 Skills & Roles Simulator role scraper
// Paste into the DevTools console on https://www.paydaythegame.com/payday3/skills/
// Reads the simulator's own data file (skillinfo.json). If that fails, it falls back
// to the page: it hovers every Role card (without equipping it) and reads the detail <aside>.
// Downloads pd3-roles.json. The result is also copied to your clipboard.

(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el ? el.textContent.trim().replace(/\s+/g, ' ') : null);
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const plain = html => (html ? txt(new DOMParser().parseFromString(html, 'text/html').body) || null : null);
  const problems = [];

  // The data file's folder has a build hash in it, so find the URL the page actually used.
  const jsonUrl = () => {
    const loaded = performance.getEntriesByType('resource').map(e => e.name).find(n => /\/json\/skillinfo\.json(\?|$)/.test(n));
    if (loaded) return loaded;
    const img = document.querySelector('img[src*="/img/skillimages/"]');
    if (img) return img.src.replace(/img\/skillimages\/.*$/, 'json/skillinfo.json');
    return '/ovk-media/redux/pd3-skillsroles-v3-fjahy2rja/json/skillinfo.json';
  };

  const fromJson = async () => {
    const url = jsonUrl();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    const data = await res.json();
    if (!data.roles?.length) throw new Error(`no roles in ${url}`);
    const skillIds = new Set((data.skillGroups ?? []).flatMap(g => (g.skills ?? []).map(s => s.id)));

    return data.roles.map(role => {
      // The simulator only uses the first 3, and skips ids it doesn't know.
      const freeSkills = (role.skills ?? []).slice(0, 3).filter(id => {
        if (!skillIds.has(id)) problems.push(`${role.name}: unknown skill ${id}`);
        return skillIds.has(id);
      });
      return {
        id: slug(role.name),
        name: role.name,
        description: plain(role.desc),
        perk: role.perk?.name ? { name: role.perk.name, description: plain(role.perk.desc) } : null,
        freeSkills,
        unlock: role.unlock ? String(role.unlock).trim().replace(/\s+/g, ' ') : null,
      };
    });
  };

  const hover = el => {
    el.scrollIntoView({ block: 'center' });
    const opts = { bubbles: true, cancelable: true, view: window };
    for (const type of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) {
      const Ev = type.startsWith('pointer') ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ev(type, opts));
    }
    el.focus({ preventScroll: true });
  };

  const fromHtml = async () => {
    const cards = [...document.querySelectorAll('.pd3card.pd3role[data-roleid]')];
    if (!cards.length) throw new Error('no Role cards on the page');
    const skillIdByName = new Map(
      [...document.querySelectorAll('.pd3card.pd3skill[data-skillid]')].map(c => [txt(c.querySelector('.pd3skillname')), c.dataset.skillid]),
    );
    const detail = () => document.querySelector('.pd3roledetail');
    const results = [];

    for (const card of cards) {
      const name = txt(card.querySelector('.pd3rolename'));
      hover(card);

      // wait up to ~1.5s for the aside to show this role
      let ok = false;
      for (let t = 0; t < 30; t++) {
        if (txt(detail()?.querySelector('h2')) === name) { ok = true; break; }
        await sleep(50);
      }
      if (!ok) problems.push(`${name}: detail never showed, no description or perk`);

      const d = detail();
      const perk = ok ? d.querySelector('.pd3roleperk .pd3buff') : null;
      // The card's free skill icons carry the skill names, so this works even without the aside.
      const freeNames = [...card.querySelectorAll('.pd3rolebuff')].map(b => b.title);
      results.push({
        id: slug(name),
        name,
        description: ok ? txt(d.querySelector('.pd3detaildesc')) : null,
        perk: perk ? { name: txt(perk.querySelector('h4')), description: txt(perk.querySelector('h4 + div')) } : null,
        freeSkills: freeNames.flatMap(n => {
          const id = skillIdByName.get(n);
          if (!id) problems.push(`${name}: no skill card named ${n}`);
          return id ? [id] : [];
        }),
        unlock: ok ? txt(d.querySelector('.pd3reqlist li')) : card.querySelector('.pd3reqflag')?.title ?? null,
      });

      card.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      card.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      card.blur();
    }
    return results;
  };

  let results;
  let source;
  try {
    results = await fromJson();
    source = 'skillinfo.json';
  } catch (e) {
    console.warn('[pd3] Could not use skillinfo.json, reading the page instead.', e);
    problems.length = 0;
    results = await fromHtml();
    source = 'page HTML';
  }

  const json = JSON.stringify(results, null, 2);
  window.pd3roles = results; // still there if the download is blocked

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'pd3-roles.json';
  document.body.appendChild(a);
  a.click();
  a.remove();

  try { copy(json); } catch { /* copy() only exists in the DevTools console */ }

  console.log(`[pd3] Done: ${results.length} roles from ${source}, ${problems.length} problems.`, problems);
})();
