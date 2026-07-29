import { describe, expect, it } from 'vitest'
import {
  parseCreateThreadInput,
  parseSettings,
  parseThreadUpdate,
  requireRepoPath,
} from '../src/main/validation'
import { ipcChannels } from '../src/shared/ipc-channels'

describe('IPC validation', () => {
  it('requires an explicit worktree choice and accepts a Pi profile when creating a thread', () => {
    expect(parseCreateThreadInput({ projectId: 'project-1', piProfileId: 'ecommerce', isolated: false })).toEqual({
      projectId: 'project-1',
      piProfileId: 'ecommerce',
      isolated: false,
    })
    expect(() => parseCreateThreadInput({ projectId: 'project-1' })).toThrow(/isolated/)
    expect(() => parseCreateThreadInput({ projectId: 'project-1', piProfileId: '../bad', isolated: false })).toThrow(/profile/i)
  })

  it('normalizes tags and rejects invalid tag payloads', () => {
    expect(parseThreadUpdate({ tags: [' review ', 'Review', 'needs   tests'] })).toEqual({
      tags: ['review', 'needs tests'],
    })
    expect(() => parseThreadUpdate({ tags: 'review' })).toThrow(/Tags are invalid/)
  })

  it('accepts only normalized repository-relative paths', () => {
    expect(requireRepoPath('src/main/index.ts')).toBe('src/main/index.ts')
    expect(requireRepoPath('src\\main\\index.ts')).toBe('src/main/index.ts')
    expect(() => requireRepoPath('../state.json')).toThrow(/invalid/)
    expect(() => requireRepoPath('/tmp/state.json')).toThrow(/relative/)
  })
})

describe('Settings validation', () => {
  it('accepts named Pi agent profiles and syncs piPath to the active profile', () => {
    const settings = parseSettings({
      piPath: 'ignored-when-profiles-present',
      activePiProfileId: 'ecom',
      piProfiles: [
        { id: 'default', name: 'Default', path: 'pi' },
        { id: 'ecom', name: 'Ecommerce', path: '/Users/me/.local/bin/ecommerce-pi' },
      ],
      defaultModel: '',
      theme: 'system',
      env: {},
    })
    expect(settings.activePiProfileId).toBe('ecom')
    expect(settings.piPath).toBe('/Users/me/.local/bin/ecommerce-pi')
    expect(settings.piProfiles).toHaveLength(2)
  })

  it('upgrades legacy settings that only carry piPath', () => {
    const settings = parseSettings({
      piPath: '/opt/pi',
      defaultModel: '',
      theme: 'dark',
      env: { OPENAI_API_KEY: 'x' },
    })
    expect(settings).toMatchObject({
      piPath: '/opt/pi',
      activePiProfileId: 'default',
      piProfiles: [{ id: 'default', name: 'Default', path: '/opt/pi' }],
      theme: 'dark',
    })
  })

  it('rejects an empty Pi agent profile list', () => {
    expect(() =>
      parseSettings({
        piPath: 'pi',
        activePiProfileId: 'default',
        piProfiles: [],
        defaultModel: '',
        theme: 'system',
        env: {},
      })
    ).toThrow(/at least one/i)
  })
})

describe('IPC channel allowlist', () => {
  it('uses unique, namespaced channel names', () => {
    const values = Object.values(ipcChannels)
    expect(new Set(values).size).toBe(values.length)
    expect(values.every((channel) => channel.startsWith('codepi:'))).toBe(true)
  })
})
