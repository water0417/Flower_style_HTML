export const floralThemes = [
  { id: 'blue', name: '蓝 · 百合', period: '夜间', image: '/preview/lily-editorial-complete.png', canvas: '#e8f2f9', ink: '#29475d', accent: '#7297af', soft: '#dce8f0', secondInk: '#446d71', secondSoft: '#e0ebe8', tint: '#4e8fc42b', position: 'calc(50% + 18vw) center' },
  { id: 'yellow', name: '黄 · 小雏菊', period: '清晨', image: '/preview/themes/yellow-daisy.png', canvas: '#faf4d8', ink: '#655a30', accent: '#a99b56', soft: '#f1e8bc', secondInk: '#6d7750', secondSoft: '#e9ecd9', tint: '#e9d96b20', position: 'center center' },
  { id: 'green', name: '绿 · 报春花', period: '上午', image: '/preview/themes/green-primrose.png', canvas: '#eaf1e8', ink: '#3c5949', accent: '#7d9b83', soft: '#dce8dc', secondInk: '#668077', secondSoft: '#e1ece6', tint: '#79a58624', position: 'center center' },
  { id: 'pink', name: '粉 · 郁金香', period: '午后', image: '/preview/themes/pink-tulip.png', canvas: '#f6ebef', ink: '#704c5c', accent: '#ac8195', soft: '#eedde4', secondInk: '#776a7c', secondSoft: '#e8e0ea', tint: '#c98ba024', position: 'center center' },
  { id: 'purple', name: '紫 · 铃兰', period: '傍晚', image: '/preview/themes/purple-lily-of-valley.png', canvas: '#efebf6', ink: '#54466f', accent: '#9788b4', soft: '#e4ddef', secondInk: '#687388', secondSoft: '#e1e6ef', tint: '#9b88bd24', position: 'center center' },
] as const

export type FloralThemeId = typeof floralThemes[number]['id']
export type ThemeChoice = 'auto' | FloralThemeId

export function shanghaiHour(date = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', hourCycle: 'h23' }).format(date))
}

export function themeForHour(hour: number): FloralThemeId {
  if (hour >= 5 && hour < 9) return 'yellow'
  if (hour >= 9 && hour < 12) return 'green'
  if (hour >= 12 && hour < 17) return 'pink'
  if (hour >= 17 && hour < 21) return 'purple'
  return 'blue'
}

export function validThemeChoice(value: string | null): ThemeChoice {
  return floralThemes.some(theme => theme.id === value) ? value as FloralThemeId : 'auto'
}

