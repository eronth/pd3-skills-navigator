// PAYDAY 3 Skills & Roles Simulator scraper
// Paste into the DevTools console on https://www.paydaythegame.com/payday3/skills/
// (pick a Role first so the Skills section is showing).
// It hovers every skill card in the "All" tab, reads the detail <aside>,
// and downloads pd3-skills.json. The result is also copied to your clipboard.

(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const txt = el => (el ? el.textContent.trim().replace(/\s+/g, ' ') : null);

  const panel = document.querySelector('#skilltabs-all') || document;
  const cards = [...panel.querySelectorAll('.pd3card.pd3skill[data-skillid]')];
  const detailSel = '.pd3skillsidebar .pd3skilldetail';
  const nameOf = () => txt(document.querySelector(`${detailSel} h2`));

  const hover = el => {
    el.scrollIntoView({ block: 'center' });
    const opts = { bubbles: true, cancelable: true, view: window };
    for (const type of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) {
      const Ev = type.startsWith('pointer') ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ev(type, opts));
    }
    el.focus({ preventScroll: true });
  };

  const results = [];
  const misses = [];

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

  const json = JSON.stringify(results, null, 2);
  window.pd3skills = results; // still there if the download is blocked

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'pd3-skills.json';
  document.body.appendChild(a);
  a.click();
  a.remove();

  try { copy(json); } catch { /* copy() only exists in the DevTools console */ }

  console.log(`[pd3] Done: ${results.length} skills, ${misses.length} without a description.`, misses);
})();