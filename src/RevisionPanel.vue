<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
const props=defineProps<{topicId:string;request:(path:string,method?:string,data?:unknown)=>Promise<any>;csrf:string;author:boolean;reviewer:boolean}>()
const emit=defineEmits<{dirty:[boolean];changed:[]}>()
const formal=ref<any>(null),rows=ref<any[]>([]),history=ref<any[]>([]),current=ref<any>(null),busy=ref(false),message=ref(''),feedback=ref('')
const form=ref({title:'',description:'',reference_url:'',willing:false,attachment_ids:[] as string[]}),baseline=ref('')
const dirty=computed(()=>!!current.value&&JSON.stringify(form.value)!==baseline.value)
watch(dirty,v=>emit('dirty',v));onBeforeUnmount(()=>{emit('dirty',false);window.removeEventListener('beforeunload',unload)})
function unload(e:BeforeUnloadEvent){if(dirty.value||busy.value){e.preventDefault();e.returnValue=''}}
const editable=computed(()=>props.author&&current.value?.status==='draft'&&formal.value?.status==='selected')
const labels:Record<string,string>={draft:'修改草稿',pending:'修改待审核',approved:'修改已通过',rejected:'修改未通过',withdrawn:'修改草稿已取消'}
const fields=[['title','标题'],['description','正文'],['reference_url','参考链接'],['willing','参与意愿']] as const
const base='/topics/'+props.topicId
function choose(r:any){if(dirty.value&&!confirm('有未保存修改，仍要切换吗？'))return;current.value=r;form.value={title:r.content.title,description:r.content.description,reference_url:r.content.reference_url||'',willing:r.content.willing,attachment_ids:[...(r.content.attachment_ids||[])]};baseline.value=JSON.stringify(form.value)}
async function load(){const [t,r,h]=await Promise.all([props.request(base),props.request(base+'/revisions'),props.request(base+'/history')]);formal.value=t;rows.value=r.items;history.value=h.items;if(current.value){const fresh=rows.value.find(r=>r.id===current.value.id);if(fresh)choose(fresh)}}
async function act(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;message.value='';try{await fn()}catch(e){message.value=e instanceof Error?e.message:'操作失败'}finally{busy.value=false}}
async function start(){await act(async()=>{const r=await props.request(base+'/revisions','POST',{version:formal.value.version,request_id:crypto.randomUUID()});choose(r);await load()})}
async function save(){const r=await props.request(base+'/revisions/'+current.value.id,'PUT',{...form.value,reference_url:form.value.reference_url||null,version:current.value.version});baseline.value=JSON.stringify(form.value);choose(r)}
async function saveClick(){await act(async()=>{await save();await load();message.value='修改草稿已保存，公开版保持不变'})}
async function command(action:string){await act(async()=>{if(action==='submit'&&dirty.value)await save();const r=await props.request(base+'/revisions/'+current.value.id+'/actions/'+action,'POST',{version:current.value.version,request_id:crypto.randomUUID()});baseline.value=JSON.stringify(form.value);choose(r);await load();message.value='修改申请状态已更新'})}
async function decide(outcome:string){await act(async()=>{await props.request(base+'/revisions/'+current.value.id+'/decision','POST',{version:current.value.version,request_id:crypto.randomUUID(),outcome,feedback:feedback.value,internal_note:''});await load();feedback.value='';emit('changed');message.value='审核已保存'})}
async function upload(e:Event){const input=e.target as HTMLInputElement,files=Array.from(input.files||[]);input.value='';if(!files.length)return;await act(async()=>{if(form.value.attachment_ids.length+files.length>5)throw new Error('最多5个附件，请先移除并保存');await save();for(const file of files){if(!file.size||file.size>10*1024*1024)throw new Error('每个附件须大于0且不超过10MiB');const response=await fetch('/api'+base+'/attachments?revision_id='+current.value.id,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-CSRF-Token':props.csrf,'X-File-Name':encodeURIComponent(file.name),'X-Upload-ID':crypto.randomUUID(),'X-Topic-Version':String(formal.value.version),'X-Revision-Version':String(current.value.version)},body:file,signal:AbortSignal.timeout(90000)});const result=await response.json();if(!response.ok)throw new Error(result.detail||'上传失败');await load()}message.value='候选附件已上传，尚未公开'})}
async function refresh(){if(dirty.value&&!confirm('放弃未保存修改并刷新？'))return;baseline.value=JSON.stringify(form.value);await act(load)}
onMounted(()=>{window.addEventListener('beforeunload',unload);void act(load)})
</script>
<template><section class="editorial-panel" data-works-panel>
 <h3>修改申请与版本记录</h3><p>正式版保持可用，只有修改申请通过后才会同步到广场。待审核附件不向其他成员开放。</p>
 <button type="button" :disabled="busy" @click="refresh">刷新版本</button>
 <button v-if="author&&formal?.status==='selected'&&!rows.some(r=>['draft','pending'].includes(r.status))" type="button" :disabled="busy" @click="start">新建修改申请</button>
 <p v-if="message" role="status">{{message}}</p>
 <div class="revision-list"><button v-for="r in rows" :key="r.id" type="button" :disabled="busy" @click="choose(r)">{{labels[r.status]}} · {{new Date(r.created_at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}}</button></div>
 <section v-if="current"><h4>{{labels[current.status]}}</h4><p v-if="current.feedback">审核反馈：{{current.feedback}}</p>
  <template v-if="editable"><label>标题<input v-model="form.title" maxlength="160" :disabled="busy"/></label><label>正文<textarea v-model="form.description" maxlength="20000" rows="7" :disabled="busy"/></label><label>参考链接<input v-model="form.reference_url" maxlength="2048" :disabled="busy"/></label><label><input v-model="form.willing" type="checkbox" :disabled="busy"/>愿意参与</label>
   <div v-for="a in current.content.attachments" :key="a.id"><template v-if="form.attachment_ids.includes(a.id)"><a :href="a.download_url">{{a.name}}</a><button type="button" :disabled="busy" @click="form.attachment_ids=form.attachment_ids.filter(id=>id!==a.id)">从修改稿移除</button></template></div>
   <label>添加或替换附件（先移除旧附件，再上传新文件）<input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.md" :disabled="busy" @change="upload"/></label>
   <button type="button" :disabled="busy" @click="saveClick">保存修改草稿</button><button type="button" :disabled="busy" @click="command('submit')">提交修改审核</button><button type="button" :disabled="busy" @click="command('discard')">取消此修改草稿</button>
  </template>
  <div class="revision-comparison"><h4>正式版 / 候选版对照</h4><article v-for="[field,label] in fields" :key="field"><strong>{{label}}</strong><div class="compare-columns"><pre>{{formal?.[field]}}</pre><pre>{{current.content[field]}}</pre></div></article><strong>正式附件</strong><ul><li v-for="a in formal?.attachments" :key="a.id"><a :href="a.download_url">{{a.name}}</a></li></ul><strong>候选附件</strong><ul><li v-for="a in current.content.attachments" :key="a.id"><a :href="a.download_url">{{a.name}}</a></li></ul></div>
  <button v-if="author&&current.status==='pending'" type="button" :disabled="busy" @click="command('withdraw')">撤回修改申请后编辑</button>
  <template v-if="reviewer&&current.status==='pending'"><label>修改审核反馈<textarea v-model="feedback" maxlength="4000" :disabled="busy"/></label><button type="button" :disabled="busy" @click="decide('selected')">通过修改并同步广场</button><button type="button" :disabled="busy" @click="decide('rejected')">拒绝修改，保留正式版</button></template>
 </section>
 <details><summary>正式内容修改历史（{{history.length}}）</summary><article v-for="h in history" :key="h.id"><h4>{{h.kind==='migration_baseline'?'迁移基线（非作者修改）':h.kind}} · {{new Date(h.created_at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}}</h4><strong>{{h.content.title}}</strong><pre>{{h.content.description}}</pre><p>{{h.content.reference_url}}</p><a v-for="a in h.content.attachments" :key="a.id" :href="a.download_url">{{a.name}} </a></article></details>
</section></template>
<style scoped>
.editorial-panel{margin:24px 0;padding:18px;border:1px solid #d1dfe3;border-radius:14px;background:#ffffffa8}.editorial-panel button{margin:5px;font:inherit;padding:8px;border:1px solid #b9cdd7;border-radius:8px;background:#eff5fa;color:#203c50;cursor:pointer}.editorial-panel button:disabled{opacity:.5;cursor:wait}.editorial-panel label{display:block;margin:12px 0}.editorial-panel input:not([type=checkbox]),textarea{display:block;width:100%;font:inherit;box-sizing:border-box;padding:10px;border:1px solid #c3d1d8;border-radius:8px}.compare-columns{display:grid;grid-template-columns:1fr 1fr;gap:12px}.editorial-panel pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#f3f6f8;padding:12px}.revision-list{display:flex;flex-wrap:wrap}article{border-bottom:1px solid #dce4e8;padding:10px 0}@media(max-width:600px){.compare-columns{grid-template-columns:1fr}}
</style>
