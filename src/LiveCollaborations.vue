<script setup lang="ts">
import {ref,watch} from 'vue'
import CommunityPanel from './CommunityPanel.vue'
import {api,type Campaign} from './platform'
defineProps<{campaigns:Campaign[]}>()
const emit=defineEmits<{dirty:[boolean]}>()
const mode=ref('applications'),dirty=ref(false)
watch(dirty,value=>emit('dirty',value))
function choose(value:string){if(dirty.value&&!confirm('有未保存内容，确定离开吗？'))return;mode.value=value}
</script>
<template><section class="content-panel live-business"><nav class="business-tabs"><button :class="{active:mode==='applications'}" @click="choose('applications')">我的报名</button><button :class="{active:mode==='participations'}" @click="choose('participations')">参与项目</button></nav><CommunityPanel :key="mode" :request="api" :mode="mode" :campaigns="campaigns" @dirty="dirty=$event"/></section></template>
