<script setup lang="ts">
defineProps<{ name: string }>()
const paths: Record<string, string> = {
  flower: 'M12 12C4 10 4 3 8 4c3 0 4 5 4 8Zm0 0c-2-8 3-12 5-8 2 3-2 7-5 8Zm0 0c7-6 12-2 9 1-2 3-7 0-9-1Zm0 0c8 2 8 8 4 8-3 0-4-5-4-8Zm0 0c1 8-5 11-7 7-1-3 4-6 7-7Zm0 0c-8 3-12-2-8-4 3-2 7 2 8 4ZM12 20v3',
  spark: 'm12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3ZM20 2v4m-2-2h4',
  grid: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z',
  pen: 'm15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-4L4 15v5ZM4 20l4-4',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6-3-2 4-4 2 2-4 4-2Z',
  paper: 'M14 3H6a2 2 0 0 0-2 2v15h16V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5',
  people: 'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3-3a4 4 0 0 1 0 8m3 3a4 4 0 0 1 3 4v3',
  calendar: 'M4 5h16v16H4V5Zm3-3v6m10-6v6M4 11h16m-12 4h2m4 0h2m-8 3h2',
  book: 'M12 6C8 3 4 4 2 5v15c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v15M5 9h3m-3 4h3m8-4h3m-3 4h3',
  bell: 'M5 17h14l-2-4V8a5 5 0 0 0-10 0v5l-2 4Zm5 4h4M12 1v2',
  arrow: 'M5 19 19 5M5 5h14v14',
  close: 'm6 6 12 12M6 18 18 6',
}
</script>
<template><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.spark" /></svg></template>
