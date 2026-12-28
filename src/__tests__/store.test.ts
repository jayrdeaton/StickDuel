import { DEFAULT_SETTINGS, playerSettings } from '@/games/archery/settings'

type StoreModule = typeof import('@/pack')
type AsyncStorageModule = typeof import('@react-native-async-storage/async-storage')
type AsyncStorage = AsyncStorageModule['default']

// redux-persist keeps each slice as its own JSON string inside the root blob.
const rootBlob = (slices: Record<string, unknown>) => JSON.stringify(Object.fromEntries([...Object.entries(slices), ['_persist', { version: -1, rehydrated: true }]].map(([key, value]) => [key, JSON.stringify(value)])))

// The real pack store (pack.ts), loaded fresh against the in-memory AsyncStorage mock, so this checks
// the key the actual persistConfig reads and writes, not a copy of the config.
async function launch(items: Record<string, string>) {
  let loaded: StoreModule | undefined
  let storage: AsyncStorage | undefined
  jest.isolateModules(() => {
    // The official mock is a plain CommonJS object (module.exports = the mock), with no `default`.
    storage = require('@react-native-async-storage/async-storage') as AsyncStorage
    // Its multiSet writes before its first await, so storage is seeded before the store reads it.
    void storage.multiSet(Object.entries(items))
    loaded = require('@/pack') as StoreModule
  })
  const { persistor, store } = loaded as StoreModule
  await new Promise<void>((resolve) => {
    if (persistor.getState().bootstrapped) resolve()
    else persistor.subscribe(() => persistor.getState().bootstrapped && resolve())
  })
  // Drains redux-persist's write queue, so the root blob is written and no timer outlives the test.
  await persistor.flush()
  return { store, storage: storage as AsyncStorage }
}

// Every key saved in the root entry. Never rename one or change the prefix once the pack ships: every player would start
// over. The shell's own, Archery's and Joust's.
const SAVED_KEYS = ['appSettings', 'archeryAchievements', 'archeryControls', 'archeryGuide', 'archerySettings', 'haptic', 'joustAchievements', 'joustControls', 'joustGuide', 'joustSettings', 'keepAwake', 'opponent', 'profileSelection', 'profiles', 'seatColors', 'sound', 'theme']

describe("the pack store's storage key", () => {
  it('writes its state under its own prefix and nothing else, exactly its keys', async () => {
    const { storage } = await launch({})
    expect(await storage.getAllKeys()).toEqual(['stickduel:root'])
    const saved = Object.keys(JSON.parse((await storage.getItem('stickduel:root')) ?? '{}')).filter((key) => key !== '_persist')
    expect(saved.sort()).toEqual(SAVED_KEYS)
  })

  it('reads its state back on the next launch', async () => {
    const { store } = await launch({ 'stickduel:root': rootBlob({ archerySettings: { 'guest:1': { arena: 'cliff' } } }) })
    expect(playerSettings.select(store.getState())).toEqual({ ...DEFAULT_SETTINGS, arena: 'cliff' })
  })

  it("starts a fresh install on Archery's defaults", async () => {
    const { store } = await launch({})
    expect(playerSettings.select(store.getState())).toEqual(DEFAULT_SETTINGS)
  })
})
