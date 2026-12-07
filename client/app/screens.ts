export const screenIds = {
  welcome: 0,
  students: 1,
  activities: 2,
  learning: 3,
  completion: 4,
  teacher: 5,
} as const

export type Screen = keyof typeof screenIds
export type AudioScreen = Screen | 'preparing'

export function allowsPlaygroundAudio(screen: AudioScreen) {
  return screen === 'welcome' || screen === 'students' || screen === 'activities'
}
