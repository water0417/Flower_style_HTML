<script setup lang="ts">
defineProps<{ kind: number }>()
</script>
<template>
  <svg class="stamp-art" viewBox="0 0 200 205" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="sky-wash" x1="20" y1="0" x2="180" y2="205" gradientUnits="userSpaceOnUse"><stop stop-color="#c7dfef"/><stop offset="1" stop-color="#f0f6f9"/></linearGradient>
      <linearGradient id="sun-wash" x1="40" y1="20" x2="150" y2="180"><stop stop-color="#f0dfb5"/><stop offset="1" stop-color="#faf3e2"/></linearGradient>
    </defs>
    <template v-if="kind === 0">
      <path d="M25 165V83a75 75 0 0 1 150 0v82Z" fill="url(#sky-wash)" opacity=".7"/>
      <circle cx="103" cy="76" r="39" fill="url(#sun-wash)" opacity=".8"/>
      <g stroke="#5d7f96" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
        <path d="M81 100c-9-8-15-16-15-28a35 35 0 0 1 70 0c0 13-7 21-16 30-5 6-5 11-5 16H87c0-7-1-12-6-18Z" fill="#ffffff80"/>
        <path d="M88 124h26m-25 6h24m-21 6h18m-14 5h10M101 117V80m0 18C80 96 80 78 83 75c15 1 19 10 18 23Zm0-9c0-17 11-22 19-22 0 15-9 24-19 22Z"/>
        <path d="M101 22v-8M60 35l-6-6m91 7 6-6M51 72h-8m108 0h8M58 108l-6 5m94-5 6 5"/>
        <path d="M46 166c15-13 34-16 55-15 22-1 40 3 53 15M62 171c13-6 25-9 39-8 14-1 28 2 40 8" opacity=".45"/>
        <path d="M37 141c-4-17 0-26 8-33m-8 25c-9-1-12-7-11-13 8 1 11 6 11 13Zm1-7c0-9 5-13 12-13-1 8-5 12-12 13ZM159 151c-1-18 5-28 14-33m-11 21c-9-2-12-8-10-14 8 3 10 8 10 14Zm2-6c3-8 8-11 14-10-2 7-7 11-14 10Z" opacity=".65"/>
        <path d="m40 48 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm116 45 2-4 1 4 4 1-4 2-1 4-2-4-4-2 4-1Z" fill="#e3cf9c" stroke="#b9a978"/>
      </g>
      <text x="100" y="192" text-anchor="middle" fill="#7c98ab" font-size="8" letter-spacing="3">LET IDEAS BLOOM</text>
    </template>
    <template v-else>
      <path d="M25 165V83a75 75 0 0 1 150 0v82Z" fill="url(#sky-wash)" opacity=".65"/>
      <circle cx="142" cy="45" r="19" fill="#eadab6" opacity=".75"/>
      <g stroke="#67879a" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
        <path d="m45 69 90-33-34 68-15-23-41-12Z" fill="#ffffffd9"/>
        <path d="m86 81 49-45-61 37m12 8-2 18 17-12"/>
        <path d="M82 99c-25 29-49 10-37-2 10-11 24 3 12 14-12 12-29 8-38 20" stroke-dasharray="3 5" opacity=".55"/>
        <path d="M48 165v-37a14 14 0 0 1 28 0v37m7 0v-37a14 14 0 0 1 28 0v37m7 0v-37a14 14 0 0 1 28 0v37" fill="#ffffff60"/>
        <path d="M39 165h117M44 111h107M49 106h97M59 102v-8m76 8v-8M66 165v-33m26 33v-33m36 33v-33" opacity=".6"/>
        <path d="M30 172c43 9 89 10 136-1m-114 12c30 5 62 4 92-1" opacity=".35"/>
        <path d="M144 82q5-7 10 0 5-7 10 0m-14 15q4-5 8 0 4-5 8 0M39 37q5-7 10 0 5-7 10 0"/>
        <path d="M163 162v-22m0 11c-9 0-13-5-12-11 8 0 12 4 12 11Zm0-7c0-9 5-14 12-15 1 8-4 14-12 15Z" stroke="#8c9e88"/>
      </g>
      <text x="100" y="199" text-anchor="middle" fill="#7c98ab" font-size="8" letter-spacing="2.6">FREE TO WANDER</text>
    </template>
  </svg>
</template>
