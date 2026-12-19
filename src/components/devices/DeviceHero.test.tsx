import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentMarkup } from '@/lib/classes.test-utils'
import { inventory } from '@/data/deviceInventory'
import { DeviceHero } from './DeviceHero'

const iphone = inventory.find((d) => d.platform === 'iOS' && !d.lostMode)!
const macNoAgent = inventory.find((d) => d.platform === 'macOS' && !d.agentVersion)!
const lost = inventory.find((d) => d.lostMode)!
const html = (d: typeof iphone) => renderToStaticMarkup(<DeviceHero d={d} />)

describe('Device page head — Current look is pinned', () => {
  it('has the three devices it needs', () => expect([iphone, macNoAgent, lost].every(Boolean)).toBe(true))
  it('iPhone', () => expect(currentMarkup(html(iphone))).toMatchSnapshot())
  it('Mac without the agent', () => expect(currentMarkup(html(macNoAgent))).toMatchSnapshot())
  it('device in Lost Mode', () => expect(currentMarkup(html(lost))).toMatchSnapshot())
})
