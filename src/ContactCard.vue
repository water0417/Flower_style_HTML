<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref} from 'vue'
export type Contact={user_id:string;name:string;wechat:string;avatar_url:string|null}
defineProps<{contact?:Contact|null}>()
const open=ref(false),hover=ref(false),copied=ref(''),root=ref<HTMLElement|null>(null)
const expanded=computed(()=>open.value||hover.value)
function shut(){open.value=false;hover.value=false}
function outside(e:PointerEvent){if(!root.value?.contains(e.target as Node))shut()}
async function copy(value:string){try{await navigator.clipboard.writeText(value);copied.value='已复制'}catch{copied.value='无法自动复制，请手动选择微信号'}}
onMounted(()=>document.addEventListener('pointerdown',outside))
onBeforeUnmount(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
 <div ref="root" class="contact-card" @pointerenter="e=>{if(e.pointerType==='mouse')hover=true}" @pointerleave="hover=false" @keydown.esc.stop.prevent="shut" @focusout="e=>{if(!root?.contains(e.relatedTarget as Node))shut()}">
  <template v-if="contact"><button type="button" class="contact-trigger" :aria-expanded="expanded" :aria-label="'查看'+contact.name+'的微信联系方式'" @click="open=!open" @keydown.down.prevent="open=true"><img v-if="contact.avatar_url" :src="contact.avatar_url" alt=""/><span v-else aria-hidden="true">{{contact.name.slice(0,1)}}</span></button><span>{{contact.name}}</span>
   <div v-if="expanded" class="contact-popup"><strong>{{contact.name}}</strong><p>{{contact.wechat||'联系方式待完善'}}</p><button v-if="contact.wechat" type="button" @click="copy(contact.wechat)">复制微信号</button><button type="button" @click="shut">关闭</button><small role="status">{{copied}}</small></div>
  </template><span v-else>联系负责人待配置或已停用</span>
 </div>
</template>
<style scoped>
.contact-card{position:relative;display:flex;gap:10px;align-items:center;margin:14px 0;max-width:100%}.contact-trigger{border:1px solid #c5d4d7;background:#edf5f6;color:#254e54;width:44px;height:44px;border-radius:50%;padding:0;flex-shrink:0;cursor:pointer}.contact-trigger img{width:100%;height:100%;object-fit:cover;border-radius:50%}.contact-popup{position:absolute;z-index:8;top:0;left:52px;background:#fff;border:1px solid #cbd8dc;border-radius:14px;box-shadow:0 8px 28px #193c5020;padding:16px;width:220px;max-width:calc(100vw - 110px);overflow-wrap:anywhere}.contact-popup p{user-select:text}.contact-popup button{font:inherit;margin:3px;border:1px solid #ccd8df;background:#f3f7fb;border-radius:8px;padding:6px;cursor:pointer}.contact-popup small{display:block}.contact-trigger:focus-visible{outline:3px solid #547e9c;outline-offset:3px}@media(max-width:480px){.contact-popup{top:50px;left:0;max-width:calc(100vw - 70px)}}
</style>
