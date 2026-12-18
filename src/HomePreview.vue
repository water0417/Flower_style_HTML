<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from './PreviewIcon.vue'
import AuthDialog from './AuthDialog.vue'
import {user,ensureSignedIn} from './platform'
import './home-preview.css'
import './floral-themes.css'
import { floralThemes, shanghaiHour, themeForHour, validThemeChoice, type ThemeChoice } from './floral-themes'

const themeChoice = ref<ThemeChoice>(validThemeChoice(new URLSearchParams(window.location.search).get('theme')))
const currentHour = ref(shanghaiHour())
const currentTheme = computed(() => floralThemes.find(theme => theme.id === (themeChoice.value === 'auto' ? themeForHour(currentHour.value) : themeChoice.value)) || floralThemes[0])
const themeStyles = computed(() => ({
  '--floral-image': `url("${currentTheme.value.image}")`,
  '--floral-position': currentTheme.value.position,
  '--floral-canvas': currentTheme.value.canvas,
  '--floral-ink': currentTheme.value.ink,
  '--floral-accent': currentTheme.value.accent,
  '--floral-soft': currentTheme.value.soft,
  '--floral-secondary-ink': currentTheme.value.secondInk,
  '--floral-secondary-soft': currentTheme.value.secondSoft,
  '--floral-tint': currentTheme.value.tint,
}))
const themePicker = ref<HTMLDetailsElement | null>(null)
let clockTimer: ReturnType<typeof setInterval> | undefined
function refreshThemeTime() { currentHour.value = shanghaiHour() }
function chooseTheme(choice: ThemeChoice) {
  finishOpening()
  themeChoice.value = choice
  refreshThemeTime()
  themePicker.value?.removeAttribute('open')
  themePicker.value?.querySelector('summary')?.focus()
}
function closeThemePicker(event: Event) {
  if (event.type === 'keydown' && (event as KeyboardEvent).key !== 'Escape') return
  if (event.type === 'pointerdown' && themePicker.value?.contains(event.target as Node)) return
  themePicker.value?.removeAttribute('open')
  if (event.type === 'keydown') themePicker.value?.querySelector('summary')?.focus()
}

const entries = [
  { title: 'IDEA征集', caption: '让一个好点子，成为新故事。', icon: 'spark', tone: 'blue', description: '好的故事，从一个小小的念头开始。看看正在进行的征集，找到你的创作方向。', items: ['校园秋日观察计划', '寻找校园里的小小幸福', '属于我们的校园人物故事'] },
  { title: '灵感广场', caption: '与同频的人，遇见更多可能。', icon: 'compass', tone: 'pink', description: '在这里遇见不同的视角，也让你的灵感遇见同频的人。', items: ['光影里的校园一角', '如果校园也有一张歌单', '食堂窗口背后的故事'] },
]
type Entry = typeof entries[number]
const profile: Entry = {
  title: '个人中心', caption: '创作成员', icon: 'people', tone: 'blue',
  description: '你好，林同学。这里收藏你的创作足迹，也记录每一次灵感的生长。',
  items: ['我的作品', '我的项目', '账号设置'],
}
const selected = ref<Entry | null>(null)
const active = ref('')
const quiet = ref(false)
const introPhase = ref<'waiting' | 'revealing' | 'ready'>('waiting')
const themeGroup = ref<HTMLElement | null>(null)
const openingPositioned = ref(false)
let openingResize: ResizeObserver | undefined
function positionOpening() {
  const group = themeGroup.value
  if (!group || introPhase.value !== 'waiting') return
  const parent = group.offsetParent as HTMLElement | null
  const parentBox = parent?.getBoundingClientRect()
  const left = (parentBox?.left ?? 0) + group.offsetLeft
  const top = (parentBox?.top ?? 0) + group.offsetTop
  group.style.setProperty('--opening-dx', `${window.innerWidth / 2 - left - group.offsetWidth / 2}px`)
  group.style.setProperty('--opening-dy', `${window.innerHeight / 2 - top - group.offsetHeight / 2}px`)
  group.style.setProperty('--theme-width', `${group.offsetWidth}px`)
  openingPositioned.value = true
}
let finishTimer: ReturnType<typeof setTimeout> | undefined
let motionPreference: MediaQueryList | undefined
function finishOpening() {
  clearTimeout(finishTimer)
  introPhase.value = 'ready'
}
function beginOpening(event?: Event) {
  if (event?.type === 'keydown' && ['Shift','Control','Alt','Meta'].includes((event as KeyboardEvent).key)) return
  if (introPhase.value !== 'waiting') return
  positionOpening()
  introPhase.value = 'revealing'
  finishTimer = setTimeout(() => { introPhase.value = 'ready' }, 1850)
}
const openingEvents = ['pointerdown','wheel','touchmove','keydown','scroll'] as const
function onMotionPreferenceChange(event: MediaQueryListEvent) { if (event.matches) finishOpening() }
onMounted(() => {
  clockTimer = setInterval(refreshThemeTime, 60000)
  document.addEventListener('visibilitychange', refreshThemeTime)
  document.addEventListener('pointerdown', closeThemePicker)
  document.addEventListener('keydown', closeThemePicker)
  positionOpening()
  openingResize = new ResizeObserver(positionOpening)
  if (themeGroup.value) openingResize.observe(themeGroup.value)
  window.addEventListener('resize', positionOpening)
  void document.fonts.ready.then(positionOpening)
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', onMotionPreferenceChange)
  if (motionPreference.matches) { finishOpening(); return }
  openingEvents.forEach(type => window.addEventListener(type, beginOpening, { passive: true }))
})
const showAbout = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const panelTitle = computed(() => showAbout.value ? '让灵感，自由生长。' : selected.value?.title || '')
let returnFocus: HTMLElement | null = null
async function open(entry?: Entry) {
  if (entry===entries[0]||entry===entries[1]||entry===profile) { finishOpening();if(!await ensureSignedIn())return;if(entry===profile){window.location.href='./idea.html?view=profile&theme='+currentTheme.value.id;return} }
  if (entry === entries[1]) { window.location.href = './idea.html?view=square&theme=' + currentTheme.value.id; return }
  if (entry === entries[0]) { window.location.href = './idea.html?theme=' + currentTheme.value.id; return }
  finishOpening()
  returnFocus = document.activeElement as HTMLElement
  selected.value = entry || null
  showAbout.value = !entry
  if (entry) active.value = entry.title
  await nextTick()
  dialog.value?.showModal()
}
function close() { dialog.value?.close() }
function onClosed() { showAbout.value = false; selected.value = null; returnFocus?.focus() }
onBeforeUnmount(() => {
  clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', refreshThemeTime)
  document.removeEventListener('pointerdown', closeThemePicker)
  document.removeEventListener('keydown', closeThemePicker)
  clearTimeout(finishTimer)
  openingEvents.forEach(type => window.removeEventListener(type, beginOpening))
  motionPreference?.removeEventListener('change', onMotionPreferenceChange)
  openingResize?.disconnect()
  window.removeEventListener('resize', positionOpening)
  dialog.value?.close()
})
</script>

<template>
  <AuthDialog/>
  <div class="lily-home" :data-theme="currentTheme.id" :style="themeStyles" :class="[{ 'quiet-mode': quiet, 'opening-positioned': openingPositioned }, `intro-${introPhase}`]">
    <div class="hero-art" aria-hidden="true"></div>
    <div class="art-wash" aria-hidden="true"></div>
    <div class="opening-tint" aria-hidden="true"></div>
    <header class="site-header shell">
      <a href="./preview.html" class="wordmark" aria-label="新媒体中心首页">New Media<span>新媒体中心</span></a>
      <nav class="header-tools" aria-label="页面工具">
        <button class="round-button" aria-label="关于新媒体中心" @click="open()"><Icon name="flower" /></button>
        <button class="round-button" :aria-pressed="quiet" aria-label="切换纯净背景" @click="quiet = !quiet"><Icon name="spark" /></button>
        <button class="profile-button" :aria-label="user ? `个人中心：${user.display_name}` : '登录'" @click="open(profile)">
          <span class="profile-avatar"><Icon name="people" /></span>
          <span class="profile-copy"><span class="profile-name">{{user?.display_name || '登录'}}</span><span class="profile-label">{{user ? '个人中心' : '开启创作之旅'}}</span></span>
          <span class="profile-chevron" aria-hidden="true">⌄</span>
        </button>
      </nav>
    </header>

    <main class="hero shell">
      <section class="introduction" aria-labelledby="hero-title">
        <span class="eyebrow" :aria-hidden="introPhase === 'waiting' ? true : undefined"><span class="tiny-dot"></span>华东师范大学校学生会 · 新媒体中心</span>
        <div ref="themeGroup" class="theme-group">
        <h1 id="hero-title"><span class="title-line">让灵感</span><span class="title-line">自由生长<i>。</i></span></h1>
        <p class="english-line">A little spark. A beautiful story.</p>
        </div>
        <p class="intro-copy" :aria-hidden="introPhase === 'waiting' ? true : undefined">把好奇、热爱和奇思妙想都带上。<br class="desktop-break" />这里记录我们的校园，也让每一个想法，被看见。</p>
        <div class="hero-actions" :inert="introPhase === 'waiting'" :aria-hidden="introPhase === 'waiting' ? true : undefined">
          <button class="button editorial-card" @click="open(entries[0])"><span class="card-flower"><Icon name="flower" /></span><span class="card-copy"><span class="card-kicker" aria-hidden="true">01 / OPEN CALL</span><span class="card-title">IDEA征集</span></span><Icon name="arrow" /></button>
          <button class="button editorial-card" @click="open(entries[1])"><span class="card-flower"><Icon name="flower" /></span><span class="card-copy"><span class="card-kicker" aria-hidden="true">02 / THE SQUARE</span><span class="card-title">灵感广场</span></span><Icon name="arrow" /></button>
        </div>
        <div class="little-note" :aria-hidden="introPhase === 'waiting' ? true : undefined"><span class="note-line"></span>每一个小小的念头，都有盛开的可能。</div>
      </section>

      <section id="entries" class="entry-section" aria-labelledby="entry-heading" :inert="introPhase === 'waiting'" :aria-hidden="introPhase === 'waiting' ? true : undefined">
        <div class="section-heading"><h2 id="entry-heading">在这里，开始</h2><Icon name="flower" /></div>
        <div class="entry-grid">
          <button v-for="(entry, index) in entries" :key="entry.title" class="entry-card" :class="[entry.tone, { chosen: active === entry.title }]" @click="open(entry)">
            <span class="stamp-paper"><span class="stamp-inner">
            <span class="stamp-top"><span class="stamp-value">0{{ index + 1 }}</span><span class="postage-label">NEW MEDIA · POSTAGE</span><Icon :name="entry.icon" /></span>
            <span class="stamp-illustration"><img :src="`/preview/engraved-${index === 0 ? 'idea' : 'square'}.png`" alt="" class="engraved-art" /></span>
            <span class="stamp-title-band"><span class="entry-title">{{ entry.title }}</span></span>
            <span class="entry-caption">{{ index === 0 ? 'LET IDEAS TAKE FLIGHT' : 'A SQUARE FOR EVERY MIND' }}</span>
            <svg class="stamp-ornaments" viewBox="0 0 240 320" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M6 30V6h25M209 6h25v24M6 290v24h25m178 0h25v-24M10 25c18 0 14-13 4-11-8 2 2 14 11-4m190 0c9 18 19 6 11 4-10-2-14 11 4 11M10 295c18 0 14 13 4 11-8-2 2-14 11 4m190 0c9-18 19-6 11-4-10 2-14-11 4-11" stroke="currentColor" stroke-width=".8"/></svg>
            </span></span>
          </button>
        </div>
      </section>
    </main>

    <footer class="page-footer">
      <nav class="shell footer-inner" aria-label="快捷入口">
        <div class="tag-list"><button v-for="entry in entries" :key="entry.title" class="entry-tag" :class="[entry.tone, { active: active === entry.title }]" @click="open(entry)">{{ entry.title }}</button></div>
        <details ref="themePicker" class="theme-picker">
          <summary aria-label="选择花卉主题"><span class="theme-dot" aria-hidden="true"></span><span>{{ currentTheme.name }}</span><span class="theme-auto-label">{{ themeChoice === 'auto' ? '随时光' : '手选' }}</span></summary>
          <div class="theme-menu" role="group" aria-label="花卉主题">
            <p>花间时刻<span>选一种今天的心情</span></p>
            <button class="theme-option" aria-label="随时光变换" :aria-pressed="themeChoice === 'auto'" @click="chooseTheme('auto')"><Icon name="spark" /><span>随时光变换<small>按上海时间选择花色</small></span><span v-if="themeChoice === 'auto'">✓</span></button>
            <button v-for="theme in floralThemes" :key="theme.id" class="theme-option" :aria-label="theme.name" :aria-pressed="themeChoice === theme.id" @click="chooseTheme(theme.id)"><span class="theme-swatch" :style="{ background: theme.soft, borderColor: theme.accent }"></span><span>{{ theme.name }}<small>{{ theme.period }}</small></span><span v-if="themeChoice === theme.id">✓</span></button>
          </div>
        </details>
        <span class="footer-note">Grow ideas, together.<Icon name="flower" /></span>
      </nav>
    </footer>
    <div class="page-signature shell"><span>ECNU · NEW MEDIA CENTER</span><span>以热爱为笔，让故事发生。</span></div>

    <dialog ref="dialog" class="detail-dialog" aria-labelledby="dialog-title" @close="onClosed" @click="(event: MouseEvent) => { if (event.target === dialog) close() }">
      <div class="dialog-body">
        <button class="round-button dialog-close" aria-label="关闭" @click="close"><Icon name="close" /></button>
        <span class="dialog-kicker">NEW MEDIA CENTER</span>
        <Icon :name="selected?.icon || 'flower'" class="dialog-flower" />
        <h2 id="dialog-title">{{ panelTitle }}</h2>
        <p>{{ selected?.description || '这里是华东师范大学校学生会新媒体中心的创作空间。让好奇相遇，让创意落地，一起记录值得被看见的校园故事。' }}</p>
        <template v-if="selected">
          <div class="preview-label">内容示例</div>
          <ul class="example-list"><li v-for="(item, i) in selected.items" :key="item"><span>0{{ i + 1 }}</span>{{ item }}<Icon name="spark" /></li></ul>
        </template>
        <div class="dialog-footnote">设计效果预览 · 示例内容</div>
        <button class="button primary" @click="close">{{ selected ? '返回首页' : '一起发现灵感' }}<Icon name="arrow" /></button>
      </div>
    </dialog>
  </div>
</template>


