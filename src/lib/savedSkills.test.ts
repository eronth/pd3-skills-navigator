import { describe, expect, it } from 'vitest'
import { moveSkill, saveSkill, unsaveSkill } from './savedSkills'

describe('saved skills', () => {
  it('saves at the end by default', () => {
    expect(saveSkill(['a', 'b'], 'c')).toEqual(['a', 'b', 'c'])
  })

  it('saves before a given skill (dropped onto it)', () => {
    expect(saveSkill(['a', 'b'], 'c', 'b')).toEqual(['a', 'c', 'b'])
  })

  it('saving an already-saved skill moves it rather than duplicating it', () => {
    expect(saveSkill(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
  })

  it('falls back to the end when the target is not saved', () => {
    expect(saveSkill(['a'], 'b', 'zzz')).toEqual(['a', 'b'])
  })

  it('unsaves', () => {
    expect(unsaveSkill(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('moves forward and backward like a sortable list', () => {
    expect(moveSkill(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    expect(moveSkill(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(moveSkill(['a', 'b'], 'a', 'missing')).toEqual(['a', 'b'])
  })
})
