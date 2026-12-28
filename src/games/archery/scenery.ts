// The two skies, by the app's own light or dark: a clear morning, and dusk with a low moon.
export const SCENERY = {
  light: { sky: ['#6FB7DE', '#BFE3EE', '#FCE8BE'], orb: '#FFF6D8', far: '#A9C7BE', near: '#7FA58C', ground: '#4C6B43', soil: '#33482F', edge: '#8DB36E', wall: '#7C7468', wallLine: '#5C564D', shaft: '#4A3524', outline: 'rgba(255, 255, 255, 0.75)', ink: '#16231B', leaf: 'rgba(255, 255, 255, 0.8)' },
  dark: { sky: ['#12142F', '#43305E', '#C4614B'], orb: '#FFE3B8', far: '#4B3358', near: '#3A2B50', ground: '#2B2344', soil: '#151024', edge: '#5A4470', wall: '#5D5470', wallLine: '#3C3550', shaft: '#E8D3B0', outline: 'rgba(12, 9, 24, 0.7)', ink: '#FFFFFF', leaf: 'rgba(255, 222, 190, 0.6)' }
} as const

export type Scenery = (typeof SCENERY)[keyof typeof SCENERY]
export const sceneryFor = (dark: boolean): Scenery => (dark ? SCENERY.dark : SCENERY.light)
