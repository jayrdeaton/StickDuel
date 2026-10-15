import AsyncStorage from '@react-native-async-storage/async-storage'
import { isSharedProfileStoreAvailable, Profile, readSharedProfiles, saveSharedProfiles } from '@tastic/profile'
import { createContext, ReactNode, useContext, useEffect, useState } from 'react'

import { PlayerId } from '@/types'
import { markReady } from '@/utils/splashGate'

// Shared with every other @tastic-family game on this device (LightCycles, BoxHockey, ...) via an
// iOS App Group - a profile created here shows up there too, and vice versa.
const SHARED_GROUP_ID = 'group.com.infinitetoken.tastic'
const PROFILES_STORAGE_KEY = 'archeryduel.profiles'
// Per-seat "last used profile" is a local, this-device-only convenience (not identity data), so it
// stays out of the shared cross-app store and lives in its own key instead of the profiles roster.
const LAST_SELECTED_STORAGE_KEY = 'archeryduel.lastSelectedProfiles'

const DEFAULT_LAST_SELECTED: Record<PlayerId, string | null> = { p1: null, p2: null }

export type ProfileEditPatch = Pick<Profile, 'name' | 'color' | 'tag'>

interface ProfilesContextValue {
  profiles: Profile[]
  lastSelected: Record<PlayerId, string | null>
  loaded: boolean
  createProfile: (input: ProfileEditPatch) => Profile
  updateProfile: (id: string, patch: ProfileEditPatch) => void
  deleteProfile: (id: string) => void
  selectProfile: (seat: PlayerId, profileId: string | null) => void
}

const ProfilesContext = createContext<ProfilesContextValue | null>(null)

// True once this launch's shared-roster read failed (readSharedProfiles returned null). The roster
// then starts empty and nothing is written to the shared store: saving this app's empty or partial
// roster over it would delete every Tastic game's profiles. The next launch reads it again.
let sharedRosterUnreadable = false

async function loadProfiles(): Promise<Profile[]> {
  if (isSharedProfileStoreAvailable) {
    const shared = await readSharedProfiles(SHARED_GROUP_ID)
    sharedRosterUnreadable = shared === null
    return shared ?? []
  }
  const raw = await AsyncStorage.getItem(PROFILES_STORAGE_KEY)
  return raw ? JSON.parse(raw) : []
}

async function persistProfiles(profiles: Profile[]): Promise<void> {
  if (isSharedProfileStoreAvailable) {
    if (!sharedRosterUnreadable) await saveSharedProfiles(SHARED_GROUP_ID, profiles)
  } else {
    await AsyncStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles))
  }
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [lastSelected, setLastSelected] = useState<Record<PlayerId, string | null>>(DEFAULT_LAST_SELECTED)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([loadProfiles(), AsyncStorage.getItem(LAST_SELECTED_STORAGE_KEY)])
      .then(([loadedProfiles, rawLastSelected]) => {
        setProfiles(loadedProfiles)
        if (rawLastSelected) setLastSelected((prev) => ({ ...prev, ...JSON.parse(rawLastSelected) }))
      })
      .finally(() => {
        setLoaded(true)
        markReady('profiles')
      })
  }, [])

  function createProfile(input: ProfileEditPatch): Profile {
    const now = Date.now()
    const profile: Profile = { id: `profile_${now}_${Math.random().toString(36).slice(2, 8)}`, ...input, createdAt: now, updatedAt: now }
    setProfiles((prev) => {
      const next = [...prev, profile]
      persistProfiles(next)
      return next
    })
    return profile
  }

  function updateProfile(id: string, patch: ProfileEditPatch) {
    setProfiles((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p))
      persistProfiles(next)
      return next
    })
  }

  function deleteProfile(id: string) {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id)
      persistProfiles(next)
      return next
    })
    setLastSelected((prev) => {
      const next = { ...prev }
      let changed = false
      for (const seat of Object.keys(next) as PlayerId[]) {
        if (next[seat] === id) {
          next[seat] = null
          changed = true
        }
      }
      if (changed) AsyncStorage.setItem(LAST_SELECTED_STORAGE_KEY, JSON.stringify(next))
      return changed ? next : prev
    })
  }

  function selectProfile(seat: PlayerId, profileId: string | null) {
    setLastSelected((prev) => {
      const next = { ...prev, [seat]: profileId }
      AsyncStorage.setItem(LAST_SELECTED_STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  return <ProfilesContext.Provider value={{ profiles, lastSelected, loaded, createProfile, updateProfile, deleteProfile, selectProfile }}>{children}</ProfilesContext.Provider>
}

export function useProfiles() {
  const ctx = useContext(ProfilesContext)
  if (!ctx) throw new Error('useProfiles must be used within ProfilesProvider')
  return ctx
}
