import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, type Filters } from './filter'
import { filtersToParams, paramsToFilters } from './urlState'

describe('urlState', () => {
  it('writes nothing for default filters', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
    expect(paramsToFilters(new URLSearchParams(''))).toBeNull()
  })

  it('round-trips every field', () => {
    const f: Filters = {
      tags: ['Assault Rifle', 'Grants Dodge'],
      role: 'professional',
      weapons: [
        { type: 'SMG', trait: 'Close Quarters' },
        { type: '', trait: 'Versatile' },
      ],
      mode: 'all',
      includeUntagged: true,
      categories: ['Cunning', 'Survival'],
      costs: [2, 5],
      unlockTypes: ['Crimebond'],
      query: 'medic bag',
      sort: 'costDesc',
    }
    expect(paramsToFilters(filtersToParams(f))).toEqual(f)
  })

  it('drops unknown values from hand-edited links', () => {
    const f = paramsToFilters(new URLSearchParams('tags=SMG,Bogus&cost=3,99&mode=weird&sort=nope&category=Nope&w1=Laser,Tactical'))
    expect(f).toEqual({
      ...DEFAULT_FILTERS,
      tags: ['SMG'],
      costs: [3],
      weapons: [{ type: '', trait: 'Tactical' }, DEFAULT_FILTERS.weapons[1]],
    })
  })
})
