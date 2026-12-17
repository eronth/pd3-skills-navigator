// PAYDAY 3 Skills & Roles Simulator skill scraper
// Paste into the DevTools console on https://www.paydaythegame.com/payday3/skills/
// Reads the simulator's own data file (skillinfo.json). If that fails, it falls back
// to the page: it hovers every skill card in the "All" tab and reads the detail <aside>.
// Downloads pd3-skills.json. The result is also copied to your clipboard.

(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el ? el.textContent.trim().replace(/\s+/g, ' ') : null);
  const misses = [];

  // The data file's folder has a build hash in it, so find the URL the page actually used.
  const jsonUrl = () => {
    const loaded = performance.getEntriesByType('resource').map(e => e.name).find(n => /\/json\/skillinfo\.json(\?|$)/.test(n));
    if (loaded) return loaded;
    const img = document.querySelector('img[src*="/img/skillimages/"]');
    if (img) return img.src.replace(/img\/skillimages\/.*$/, 'json/skillinfo.json');
    return '/ovk-media/redux/pd3-skillsroles-v3-fjahy2rja/json/skillinfo.json';
  };

  // How the simulator turns a raw desc into the detail HTML (numbers wrapped in <b class=pd3value>).
  // Prefer the page's own function; the copy is for if it ever stops being public.
  const descHTML = window.pd3SkillsBuilder?.descHTML ?? (desc => (desc
    ? String(desc).split(/(<[^>]*>)/).map(part => (part.charAt(0) === '<' ? part : part
      .replace(/(^|[^\w.{])(\d+(?:\.\d+)?%?)(?![\w.]\w)/g, '$1<b class=pd3value>$2</b>')
      .replace(/\{(\w+)\}/g, '<span class=pd3var>{$1}</span>'))).join('')
    : null));

  const fromJson = async () => {
    const url = jsonUrl();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    const data = await res.json();
    const results = (data.skillGroups ?? []).flatMap(group => (group.skills ?? []).map(skill => {
      const html = descHTML(skill.desc, null);
      // Parse and re-serialize so the markup matches what the hover scrape reads from the DOM.
      const body = html ? new DOMParser().parseFromString(html, 'text/html').body : null;
      if (!body) misses.push(skill.name);
      return {
        id: skill.id,
        name: skill.name,
        group: group.name,
        cost: Number(skill.cost ?? NaN),
        tags: skill.tags ?? [],
        description: txt(body),
        descriptionHtml: body ? body.innerHTML.trim() : null,
        unlock: skill.unlock ? [String(skill.unlock).trim().replace(/\s+/g, ' ')] : [],
      };
    }));
    if (!results.length) throw new Error(`no skills in ${url}`);
    return results;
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
    const panel = document.querySelector('#skilltabs-all') || document;
    const cards = [...panel.querySelectorAll('.pd3card.pd3skill[data-skillid]')];
    if (!cards.length) throw new Error('no skill cards on the page');
    const detailSel = '.pd3skillsidebar .pd3skilldetail';
    const nameOf = () => txt(document.querySelector(`${detailSel} h2`));
    const results = [];

    for (const [i, card] of cards.entries()) {
      const name = txt(card.querySelector('.pd3skillname'));
      hover(card);

      // wait up to ~1.5s for the aside to show this skill
      let ok = false;
      for (let t = 0; t < 30; t++) {
        if (nameOf() === name) { ok = true; break; }
        await sleep(50);
      }

      const d = document.querySelector(detailSel);
      const descEl = d?.querySelector('.pd3detaildesc');
      results.push({
        id: card.dataset.skillid,
        name,
        group: txt(card.querySelector('.pd3skillgroupname')),
        cost: Number(card.querySelector('.pd3skillcost')?.dataset.cost ?? NaN),
        tags: [...card.querySelectorAll('.pd3skilltag')].map(txt),
        description: ok ? txt(descEl) : null,
        descriptionHtml: ok ? descEl?.innerHTML.trim() ?? null : null,
        unlock: ok
          ? [...d.querySelectorAll('.pd3reqlist li')].map(txt)
          : [card.querySelector('.pd3reqflag')?.title].filter(Boolean),
      });
      if (!ok) misses.push(name);

      // move the mouse "off" the card so the next hover registers as new
      card.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      card.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
      card.blur();

      if (i % 20 === 0) console.log(`[pd3] ${i + 1}/${cards.length} ${name}`);
    }
    return results;
  };

  let results;
  let source;
  try {
    results = await fromJson();
    source = 'skillinfo.json';
  } catch (e) {
    console.warn('[pd3] Could not use skillinfo.json, hovering the skill cards instead.', e);
    misses.length = 0;
    results = await fromHtml();
    source = 'page HTML';
  }

  const json = JSON.stringify(results, null, 2);
  window.pd3skills = results; // still there if the download is blocked

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'pd3-skills.json';
  document.body.appendChild(a);
  a.click();
  a.remove();

  try { copy(json); } catch { /* copy() only exists in the DevTools console */ }

  console.log(`[pd3] Done: ${results.length} skills from ${source}, ${misses.length} without a description.`, misses);
})();
