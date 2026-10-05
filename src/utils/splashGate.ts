import { createGate } from '@rific/splash-gate'

export const { markReady, useReady, pendingGates, Gate } = createGate(['theme', 'settings', 'profiles'])
