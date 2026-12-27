import { manualText, resolveField } from '@src/domain/resolveField'
import { describe, expect, it } from 'vitest'

describe('resolveField', () => {
  it.each([
    ['detected', null, 'detected', false],
    ['detected', 'manual', 'manual', true],
    ['same', 'same', 'same', false],
    [null, 'manual', 'manual', false],
    [null, null, null, false],
  ])('with detected %j and manual %j, shows %j', (detected, manual, value, isCorrected) => {
    expect(resolveField(detected, manual)).toEqual({ value, detected, isCorrected })
  })
})

describe('manualText', () => {
  it.each([
    ['detected', ' manual ', 'manual'],
    ['detected', 'detected', null],
    ['detected', ' ', null],
    [null, 'manual', 'manual'],
    ['detected', undefined, 'previous'],
    [null, '', null],
  ])('with detected %j and submitted %j, keeps %j', (detected, submitted, manual) => {
    expect(manualText({ detected, manual: 'previous' }, submitted)).toBe(manual)
  })
})
