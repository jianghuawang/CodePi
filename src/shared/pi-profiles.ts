import type { AppSettings, PiAgentProfile } from './contracts'

export const DEFAULT_PI_PROFILE_ID = 'default'
export const MAX_PI_PROFILES = 24
export const MAX_PI_PROFILE_NAME = 80
export const MAX_PI_PROFILE_PATH = 4096

export function defaultPiProfiles(piPath = 'pi'): PiAgentProfile[] {
  const path = piPath.trim().length > 0 ? piPath.trim() : 'pi'
  return [{ id: DEFAULT_PI_PROFILE_ID, name: 'Default', path }]
}

/** Resolve a thread assignment, falling back to the active profile. */
export function resolvePiAgentProfile(
  settings: Pick<AppSettings, 'piPath' | 'activePiProfileId' | 'piProfiles'>,
  profileId?: string,
): PiAgentProfile {
  return settings.piProfiles.find((profile) => profile.id === profileId)
    ?? settings.piProfiles.find((profile) => profile.id === settings.activePiProfileId)
    ?? settings.piProfiles[0]
    ?? defaultPiProfiles(settings.piPath)[0]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cleanName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const name = value.replace(/\s+/g, ' ').trim().slice(0, MAX_PI_PROFILE_NAME)
  return name.length > 0 ? name : fallback
}

function cleanPath(value: unknown, fallback = 'pi'): string {
  if (typeof value !== 'string' || value.includes('\0')) return fallback
  const path = value.trim().slice(0, MAX_PI_PROFILE_PATH)
  return path.length > 0 ? path : fallback
}

function cleanId(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const id = value.trim().slice(0, 160)
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) return fallback
  return id
}

/** Normalize profiles + active selection and keep `piPath` in lockstep with the active profile. */
export function normalizePiAgentSelection(input: {
  piPath?: unknown
  activePiProfileId?: unknown
  piProfiles?: unknown
}): { piPath: string; activePiProfileId: string; piProfiles: PiAgentProfile[] } {
  const fallbackPath = cleanPath(input.piPath, 'pi')
  const seen = new Set<string>()
  const profiles: PiAgentProfile[] = []

  if (Array.isArray(input.piProfiles)) {
    for (const [index, item] of input.piProfiles.entries()) {
      if (!isRecord(item)) continue
      const id = cleanId(item.id, `profile-${index + 1}`)
      if (seen.has(id)) continue
      seen.add(id)
      profiles.push({
        id,
        name: cleanName(item.name, index === 0 ? 'Default' : `Agent ${index + 1}`),
        path: cleanPath(item.path, fallbackPath)
      })
      if (profiles.length >= MAX_PI_PROFILES) break
    }
  }

  if (profiles.length === 0) {
    profiles.push(...defaultPiProfiles(fallbackPath))
  }

  const requested = typeof input.activePiProfileId === 'string' ? input.activePiProfileId.trim() : ''
  const active = profiles.find((profile) => profile.id === requested) ?? profiles[0]

  return {
    piProfiles: profiles,
    activePiProfileId: active.id,
    piPath: active.path
  }
}
