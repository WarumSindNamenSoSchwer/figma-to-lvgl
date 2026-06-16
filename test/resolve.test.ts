import { describe, it, expect } from 'vitest'
import { resolveKind, isDynamic } from '../src/generator/resolve'

const base = {
  visible: true,
  fills: [] as Array<{ type: string; visible?: boolean }>,
  children: [],
  lvglWidget: undefined as string | undefined,
}

describe('resolveKind priority', () => {
  it('pluginData overrides everything', () => {
    expect(resolveKind({ ...base, type: 'TEXT', name: 'btn/foo', lvglWidget: 'image' })).toBe('image')
  })

  it('name prefix overrides auto-infer', () => {
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'btn/submit' })).toBe('button')
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'label/title' })).toBe('label')
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'img/logo' })).toBe('image')
    expect(resolveKind({ ...base, type: 'TEXT', name: 'obj/background' })).toBe('obj')
    expect(resolveKind({ ...base, type: 'TEXT', name: 'line/separator' })).toBe('line')
  })

  it('auto-infer TEXT → label', () => {
    expect(resolveKind({ ...base, type: 'TEXT', name: 'myText' })).toBe('label')
  })

  it('auto-infer LINE/VECTOR → line', () => {
    expect(resolveKind({ ...base, type: 'LINE', name: 'divider' })).toBe('line')
    expect(resolveKind({ ...base, type: 'VECTOR', name: 'divider' })).toBe('line')
  })

  it('auto-infer ELLIPSE → obj', () => {
    expect(resolveKind({ ...base, type: 'ELLIPSE', name: 'dot' })).toBe('obj')
  })

  it('RECTANGLE with image fill → image', () => {
    const imgFill = [{ type: 'IMAGE', visible: true }]
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'bg', fills: imgFill })).toBe('image')
  })

  it('RECTANGLE without image fill → obj', () => {
    const solidFill = [{ type: 'SOLID', visible: true }]
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'bg', fills: solidFill })).toBe('obj')
  })

  it('FRAME with children → container', () => {
    expect(resolveKind({ ...base, type: 'FRAME', name: 'panel', children: [{}] })).toBe('container')
  })

  it('FRAME without children → obj', () => {
    expect(resolveKind({ ...base, type: 'FRAME', name: 'empty', children: [] })).toBe('obj')
  })

  it('invisible node → skip', () => {
    expect(resolveKind({ ...base, visible: false, type: 'TEXT', name: 'hidden' })).toBe('skip')
  })

  it('data/ prefix → label', () => {
    expect(resolveKind({ ...base, type: 'RECTANGLE', name: 'data/speed' })).toBe('label')
  })
})

describe('isDynamic', () => {
  it('data/ prefix → true', () => {
    expect(isDynamic('data/speed')).toBe(true)
    expect(isDynamic('DATA/speed')).toBe(true)
  })
  it('other prefix → false', () => {
    expect(isDynamic('label/speed')).toBe(false)
    expect(isDynamic('speedLabel')).toBe(false)
  })
})
