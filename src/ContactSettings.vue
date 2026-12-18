<script setup lang="ts">
import {onMounted,ref} from 'vue'
import ContactCard from './ContactCard.vue'
const props=defineProps<{request:(path:string,method?:string,data?:unknown)=>Promise<any>;userId:string;csrf:string}>()
const contact=ref<any>(null),wechat=ref(''),busy=ref(false),message=ref('')
async function run(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;message.value='';try{await fn();message.value='联系资料已保存'}catch(e){message.value=e instanceof Error?e.message:'操作失败'}finally{busy.value=false}}
async function save(){await run(async()=>{contact.value=await props.request('/contacts/'+props.userId,'PUT',{wechat:wechat.value})})}
async function avatar(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0];input.value='';if(!file)return;await run(async()=>{if(file.size>2*1024*1024)throw new Error('头像最多2MiB');const r=await fetch('/api/contacts/'+props.userId+'/avatar',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-CSRF-Token':props.csrf},body:file,signal:AbortSignal.timeout(45000)});const d=await r.json();if(!r.ok)throw new Error(d.detail||'上传失败');contact.value=d})}
onMounted(async()=>{try{contact.value=props.userId==='me'?await props.request('/contacts/me'):await props.request('/contacts/'+props.userId);wechat.value=contact.value?.wechat||''}catch(e){message.value=e instanceof Error?e.message:'加载失败'}})
</script>
<template><section class="assignment"><h3>微信联系资料</h3><p>仅向已登录有效成员展示。这里只维护联系资料，不会授予项目管理权限。</p><ContactCard :contact="contact"/><label>微信号<input v-model="wechat" maxlength="80" :disabled="busy"/></label><button type="button" :disabled="busy" @click="save">保存微信号</button><label>头像（JPG / PNG / WebP，最多2MiB、400万像素）<input type="file" accept=".jpg,.jpeg,.png,.webp" :disabled="busy" @change="avatar"/></label><p role="status">{{message}}</p></section></template>
