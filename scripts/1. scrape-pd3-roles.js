// One-off: reports how the official simulator lays out roles, so a real role scraper can be written.
// Paste into the DevTools console on https://www.paydaythegame.com/payday3/skills/
// with a role (e.g. Professional) selected. Read-only: clicks nothing. Copies its report to your clipboard.

(() => {
  const clip = (s, n = 2500) => (s.length > n ? s.slice(0, n) + ' …[cut]' : s)
  const report = {}

  // 1. Class names mentioning "role", with how often they appear
  const classes = {}
  for (const el of document.querySelectorAll('[class*="role" i]'))
    for (const c of el.classList) if (/role/i.test(c)) classes[c] = (classes[c] || 0) + 1
  report.roleClasses = classes

  // 2. Elements with data-* attributes mentioning role
  report.roleDataAttrs = [...document.querySelectorAll('*')]
    .flatMap((el) => [...el.attributes].filter((a) => /^data-.*role/i.test(a.name)).map((a) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${a.name}="${a.value}"`))
    .slice(0, 40)

  // 3. Where the example role's name and perk appear, with a bit of surrounding markup
  const find = (text) =>
    [...document.querySelectorAll('body *')]
      .filter((el) => el.children.length === 0 && el.textContent.trim() === text)
      .slice(0, 3)
      .map((el) => {
        let box = el
        for (let i = 0; i < 4 && box.parentElement; i++) box = box.parentElement
        return clip(box.outerHTML)
      })
  report.professional = find('Professional')
  report.swift = find('Swift')

  // 4. How a free skill card differs: the HTML of Locksmith's card
  const lock = [...document.querySelectorAll('.pd3card.pd3skill')].find((c) => /locksmith/i.test(c.textContent))
  report.locksmithCard = lock ? clip(lock.outerHTML) : 'not found'

  const out = JSON.stringify(report, null, 2)
  try { copy(out) } catch { /* copy() only exists in the DevTools console */ }
  console.log(out)
  console.log('[pd3] Role report copied to clipboard. Paste it back to Claude.')
})()
