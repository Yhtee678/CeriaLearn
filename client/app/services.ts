import { AudioController } from '../audio'
import { prepareImage, mediaUrl, retainedImages } from '../media'
import { defaultActivities } from '../learning/content'
import { LearningManager } from '../learning/session'
import { ProgressManager } from '../progress/manager'
import { calculatePoints } from '../reward'

export const cssAsset = (path: string) => 'url("' + (retainedImages.get(path) ?? mediaUrl(path)) + '")'

export const registry = defaultActivities()
export const progress = new ProgressManager()
export const audio = new AudioController()

export const completionImages = ['hero/celebration.png', 'rewards/star.png', 'rewards/ribbon.svg', 'rewards/sparkles.svg',
  'backgrounds/world-background-cloudless.webp', 'backgrounds/cloud-01.png', 'backgrounds/cloud-02.png', 'backgrounds/cloud-03.png']
export const rosterImages = ['icons/total-points.svg', ...Array.from({ length: 5 }, (_, i) => 'avatars/student-0' + (i + 1) + '.png')]
const decorations = ['blue', 'purple', 'yellow'].map(color => 'decorations/block-' + color + '.svg')
export const activityImages = [...registry.list().map(activity => activity.cover), ...decorations]

export const learning = new LearningManager({
  registry,
  calculatePoints,
  loadAudio: paths => audio.preload(paths),
  recordResult: result => progress.recordResult(result),
  activeStudent: async id => (await progress.refreshRoster()).find(profile => profile.studentId === id),
  loadAssets: async paths => { await Promise.all(paths.map(path => prepareImage(path))) },
})
