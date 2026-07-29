import { describe, expect, it } from 'vitest'
import type { AppSettings } from '../src/shared/contracts'
import { resolvePiAgentProfile } from '../src/shared/pi-profiles'

const settings: AppSettings = {
  piPath: '/opt/ecommerce-pi',
  activePiProfileId: 'ecom',
  piProfiles: [
    { id: 'default', name: 'Default', path: 'pi' },
    { id: 'ecom', name: 'Ecommerce', path: '/opt/ecommerce-pi' },
  ],
  defaultModel: '',
  theme: 'system',
  env: {},
}

describe('resolvePiAgentProfile', () => {
  it('resolves the executable assigned to a thread', () => {
    expect(resolvePiAgentProfile(settings, 'default')).toEqual({ id: 'default', name: 'Default', path: 'pi' })
  })

  it('falls back to the active profile for a removed assignment', () => {
    expect(resolvePiAgentProfile(settings, 'removed')).toEqual({
      id: 'ecom',
      name: 'Ecommerce',
      path: '/opt/ecommerce-pi',
    })
  })
})
