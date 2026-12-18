<script setup lang="ts">
import {computed,nextTick,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import RevisionPanel from './RevisionPanel.vue'
type Campaign={id:string;title:string;status:string;can_manage:boolean;deadline:string}
type Attachment={id:string;name:string;size:number;download_url:string}
type Topic={id:string;campaign_id:string;campaign_title:string;author_id:string;author_name:string;title:string;description:string;reference_url:string|null;willing:boolean;status:string;published:boolean;reviews:{outcome:string;feedback:string;internal_note?:string;created_at:string}[];project:{id:string}|null;can_review:boolean;can_edit_content:boolean;version:number;can_edit:boolean;can_withdraw:boolean;attachments:Attachment[];created_at:string;submitted_at:string|null}
type Upload={file:File;key:string;progress:number;state:string;error:string}
const props=defineProps<{request:(path:string,method?:string,data?:unknown)=>Promise<any>;csrf:string;campaigns:Campaign[];authorId:string;mode:'mine'|'review';campaignId?:string}>()
const emit=defineEmits<{dirty:[value:boolean];project:[value:string];createProject:[topicId:string]}>()
const detailPanel=ref<HTMLElement|null>(null)
const items=ref<Topic[]>([]),total=ref(0),offset=ref(0),filter=ref(''),shownFilter=ref(''),loading=ref(false),busy=ref(false),error=ref(''),notice=ref('')
const current=ref<Topic|null>(null),creating=ref(false),clientKey=ref(crypto.randomUUID()),createPayload=ref<unknown|null>(null)
const form=ref({title:'',description:'',reference_url:'',willing:false}),baseline=ref(''),campaignId=ref(props.campaignId??'')
const queue=ref<Upload[]>([]),uploading=ref(false),managingContent=ref(false)
watch(()=>current.value?.id,async()=>{await nextTick();if(detailPanel.value)detailPanel.value.scrollTop=0})
const reviewForm=ref({outcome:'',feedback:'',internal_note:''}),reviewBaseline=ref('')
const editingReview=ref(false),reviewOriginal=ref({outcome:'',feedback:'',internal_note:''})
const reviewed=computed(()=>!!current.value&&['selected','rejected','changes_requested'].includes(current.value.status))
function editReview(){const last=current.value?.reviews.filter(r=>r.outcome===current.value?.status).slice(-1)[0];reviewForm.value={outcome:current.value!.status,feedback:last?.feedback||'',internal_note:last?.internal_note||''};reviewOriginal.value={...reviewForm.value};editingReview.value=true}
function cancelReview(){reviewForm.value={...reviewOriginal.value};editingReview.value=false}
const reviewOptions=[{value:'selected',label:'入选'},{value:'changes_requested',label:'退回修改'},{value:'rejected',label:'未入选'}]
const reviewChoice=computed(()=>reviewOptions.find(o=>o.value===reviewForm.value.outcome)?.label||'审核结果')
const reviewCampaignFilter=ref(''),shownCampaignFilter=ref('')
const revisionDirty=ref(false)
const dirty=computed(()=>(creating.value||!!current.value)&&JSON.stringify(form.value)!==baseline.value)
const reviewDirty=computed(()=>!!current.value&&JSON.stringify(reviewForm.value)!==JSON.stringify(reviewOriginal.value))
const unsafeLeave=computed(()=>revisionDirty.value||dirty.value||reviewDirty.value||uploading.value||queue.value.some(u=>u.state==='failed'||u.state==='waiting'))
watch(unsafeLeave,v=>emit('dirty',v),{immediate:true})
const editable=computed(()=>(props.mode==='mine'&&(creating.value||!!current.value?.can_edit))||(props.mode==='review'&&managingContent.value&&!!current.value?.can_edit_content))
const chosenCampaign=computed(()=>props.campaigns.find(c=>c.id===campaignId.value))
const label=(s:string)=>({draft:'草稿（未投稿）',pending:'待审核',changes_requested:'退回修改',selected:'入选',rejected:'未入选'}[s]??s)
const date=(s:string)=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(new Date(s))
function beforeUnload(e:BeforeUnloadEvent){if(unsafeLeave.value){e.preventDefault();e.returnValue=''}}
function leave(){return !unsafeLeave.value||(!uploading.value&&window.confirm('有未保存内容或失败的上传，仍要离开吗？'))}
function reset(t:Topic|null){
 managingContent.value=false;editingReview.value=false;reviewBaseline.value=t&&['selected','rejected'].includes(t.status)?t.status:'';reviewForm.value={outcome:reviewBaseline.value,feedback:'',internal_note:''};reviewOriginal.value={...reviewForm.value};current.value=t;creating.value=!t;form.value=t?{title:t.title,description:t.description,reference_url:t.reference_url??'',willing:t.willing}:{title:'',description:'',reference_url:'',willing:false}
 baseline.value=JSON.stringify(form.value);clientKey.value=crypto.randomUUID();createPayload.value=null;queue.value=[]
}
async function action(fn:()=>Promise<void>){if(busy.value||uploading.value)return;busy.value=true;error.value='';notice.value='';try{await fn()}catch(e){error.value=e instanceof Error?e.message:'操作失败，请重试'}finally{busy.value=false}}
async function list(){
 loading.value=true;items.value=[];total.value=0
 try{
  const path=props.mode==='review'?(props.campaignId?'/campaigns/'+props.campaignId+'/submissions?offset='+offset.value:'/submissions?offset='+offset.value+(reviewCampaignFilter.value?'&campaign_id='+reviewCampaignFilter.value:'')+(filter.value?'&status='+filter.value:'')):'/topics/mine?offset='+offset.value+(filter.value?'&status='+filter.value:'')
  const result=await props.request(path);items.value=result.items;total.value=result.total;shownFilter.value=filter.value;shownCampaignFilter.value=reviewCampaignFilter.value
  if((props.mode==='review'||!props.campaignId)&&!unsafeLeave.value&&(!current.value||!items.value.some(t=>t.id===current.value?.id))){if(items.value[0])reset(await props.request('/topics/'+items.value[0].id));else{current.value=null;creating.value=false}}
 }finally{loading.value=false}
}
async function reloadList(){await action(list)}
async function changeFilter(){if(!leave()){filter.value=shownFilter.value;reviewCampaignFilter.value=shownCampaignFilter.value;return;}offset.value=0;await reloadList()}
async function page(delta:number){if(!leave())return;offset.value+=delta;await reloadList()}
async function open(t:Topic){if(!leave())return;await action(async()=>{const fresh=await props.request('/topics/'+t.id);campaignId.value=fresh.campaign_id;reset(fresh)})}
function newDraft(){if(!leave())return;reset(null)}
async function save(){
 if(!editable.value)throw new Error('当前作品只读，不能编辑')
 const fields={...form.value,reference_url:form.value.reference_url.trim()||null}
 if(current.value){
  current.value=await props.request('/topics/'+current.value.id+(managingContent.value?'/managed-content':''),'PUT',{...fields,version:current.value.version,...(managingContent.value?{request_id:operationKey('content',fields)}:{})})
 }else{
  if(!campaignId.value)throw new Error('请从征集中选择投稿入口')
  // Keep the original creation request on ambiguous network failure; retry cannot duplicate.
  if(!createPayload.value)createPayload.value={...fields,campaign_id:campaignId.value,client_key:clientKey.value}
  const first=await props.request('/topics','POST',createPayload.value)
  current.value=first;creating.value=false;createPayload.value=null
  if(JSON.stringify({title:first.title,description:first.description,reference_url:first.reference_url??'',willing:first.willing})!==JSON.stringify(form.value))
   current.value=await props.request('/topics/'+first.id,'PUT',{...fields,version:first.version})
 }
 creating.value=false;baseline.value=JSON.stringify(form.value)
 await list()
}
async function saveDraft(){await action(async()=>{await save();notice.value=managingContent.value?'负责人内容修改已保存并记录':current.value?.status==='draft'?'草稿已保存，尚未计为投稿':'修改已保存，负责人可查看修改记录'})}
const commandKeys=new Map<string,string>()
function command(action:string,t:Topic){const k=t.id+':'+action+':'+t.version;if(!commandKeys.has(k))commandKeys.set(k,crypto.randomUUID());return {version:t.version,request_id:commandKeys.get(k)}}
async function submit(){await action(async()=>{
 if(!form.value.title.trim()||!form.value.description.trim())throw new Error('提交需要标题和详细描述')
 if(!current.value||dirty.value)await save()
 const t=current.value!;if(['draft','changes_requested'].includes(t.status))current.value=await props.request('/topics/'+t.id+'/submit','POST',command('submit',t))
 baseline.value=JSON.stringify(form.value);notice.value='已提交，状态为待审核';await list()
})}
async function withdraw(){await action(async()=>{
 const t=current.value!;current.value=await props.request('/topics/'+t.id+'/withdraw','POST',command('withdraw',t))
 notice.value='已撤回为草稿，已投稿作品仍可继续修改';await list()
})}
async function refreshDetail(){if(!current.value||!leave())return;await action(async()=>{reset(await props.request('/topics/'+current.value!.id));await list()})}
function operationKey(action:string,fields:unknown){const k=JSON.stringify([current.value?.id,current.value?.version,action,fields]);if(!commandKeys.has(k))commandKeys.set(k,crypto.randomUUID());return commandKeys.get(k)}
async function review(){await action(async()=>{const t=current.value!;const choice=reviewChoice.value;const result=await props.request('/topics/'+t.id+'/review','POST',{...reviewForm.value,version:t.version,request_id:operationKey('review',reviewForm.value)});reset(result);notice.value='已保存审核结果：'+choice;await list()})}
async function publish(value:boolean){await action(async()=>{const t=current.value!;reset(await props.request('/topics/'+t.id+'/publication','POST',{published:value,version:t.version,request_id:operationKey('publication',value)}));notice.value=value?'已向有效登录成员公开':'已取消公开并关闭招募，团队历史保留';await list()})}
const extensions=new Set(['jpg','jpeg','png','webp','pdf','docx','md'])
function chooseFiles(event:Event){
 error.value='';const input=event.target as HTMLInputElement;const files=Array.from(input.files??[]);input.value=''
 if(!current.value?.can_edit||uploading.value)return
 const pending=queue.value.filter(u=>u.state!=='done').length
 if(current.value.attachments.length+pending+files.length>5){error.value='每条作品最多5个附件';return}
 if(files.some(f=>!f.size||f.size>10*1024*1024||!extensions.has(f.name.split('.').pop()?.toLowerCase()??''))){error.value='附件须为允许的文件类型，每个大于0且不超过10MiB';return}
 queue.value.push(...files.map(file=>({file,key:crypto.randomUUID(),progress:0,state:'waiting',error:''})))
 void uploadAll()
}
function send(u:Upload,t:Topic,token=props.csrf):Promise<void>{
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('POST','/api/topics/'+t.id+'/attachments');xhr.timeout=90000;xhr.withCredentials=true
  xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.setRequestHeader('X-CSRF-Token',token)
  xhr.setRequestHeader('X-File-Name',encodeURIComponent(u.file.name));xhr.setRequestHeader('X-Upload-ID',u.key);xhr.setRequestHeader('X-Topic-Version',String(t.version))
  xhr.upload.onprogress=e=>{if(e.lengthComputable)u.progress=Math.round(e.loaded/e.total*100)}
  xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300)resolve();else{let message='上传失败，请刷新核对后重试';try{message=JSON.parse(xhr.responseText).detail||message}catch{}reject(new Error(message))}}
  xhr.onerror=()=>reject(new Error('网络中断，请刷新作品核对上传结果后重试'));xhr.ontimeout=()=>reject(new Error('上传超时，请核对结果后重试'))
  xhr.send(u.file)
 })
}
async function uploadAll(){
 if(uploading.value||busy.value||!current.value)return
 uploading.value=true;error.value=''
 try{
  for(const u of queue.value.filter(u=>u.state!=='done')){
   u.state='uploading';u.error=''
   try{
    try{await send(u,current.value!)}catch(e){if(!(e instanceof Error)||!e.message.startsWith('CSRF 校验失败'))throw e;const renewed=await props.request('/auth/csrf');await send(u,current.value!,renewed.csrf_token)}
    u.state='done';u.progress=100
    current.value=await props.request('/topics/'+current.value!.id)
   }catch(e){u.state='failed';u.error=e instanceof Error?e.message:'上传失败';error.value=u.error;break}
  }
 }finally{uploading.value=false}
}
function discardQueue(){if(!uploading.value)queue.value=queue.value.filter(u=>u.state==='done')}
async function removeFile(a:Attachment){await action(async()=>{
 const t=current.value!;await props.request('/attachments/'+a.id,'DELETE',command('detach:'+a.id,t));current.value=await props.request('/topics/'+t.id)
 notice.value='附件已移除，服务器保留恢复副本，不自动清理已有文件'
})}
onMounted(async()=>{
 window.addEventListener('beforeunload',beforeUnload)
 await action(async()=>{await list();if(props.mode==='mine'&&props.campaignId)reset(null)})
})
onBeforeUnmount(()=>{window.removeEventListener('beforeunload',beforeUnload);emit('dirty',false)})
</script>
<template>
 <div data-works-panel class="works-panel" :class="{'review-mode':mode==='review','mine-mode':mode==='mine'}">
  <div class="toolbar"><h2>{{mode==='review'?(props.campaignId?'征集投稿与审核':'近期投稿与审核'):'我的作品'}}</h2><button class="secondary" :disabled="busy||uploading" @click="reloadList">刷新列表</button></div>
  <p v-if="mode!=='review'" class="muted">草稿不计为投稿。提交以服务器时间为准；截止后可查看及撤回，不可编辑或重新提交。退回修改可在截止前编辑并重提；入选作品由授权负责人维护，作者不能直接覆盖。</p>
  <p v-if="error" role="alert" class="message error">{{error}}</p><p v-if="notice" role="status" class="message">{{notice}}</p>
  <label v-if="mode==='mine'" class="mine-filter">状态筛选<select v-model="filter" :disabled="busy||uploading" @change="changeFilter"><option value="">全部作品</option><option value="draft">草稿</option><option value="pending">待审核</option><option value="changes_requested">退回修改</option><option value="selected">入选</option><option value="rejected">未入选</option></select></label>

  <p v-if="loading" role="status">正在加载作品…</p>
  <div class="workspace">
   <div class="cards"><p v-if="!loading&&!error&&!items.length" class="muted">{{mode==='review'?'暂无已提交作品，作者草稿不会出现在这里。':'暂无作品，请从开放征集进入投稿。'}}</p>
    <button v-for="t in items" :key="t.id" class="card" :class="{chosen:current?.id===t.id}" :aria-pressed="current?.id===t.id" :disabled="busy||uploading" @click="open(t)"><span class="badge">{{label(t.status)}}</span><h3>{{t.title||'未命名草稿'}}</h3><p class="muted">{{t.campaign_title}}<span v-if="mode==='review'"> · {{t.author_name}}</span></p></button>
    <div v-if="total>50" class="actions"><button :disabled="offset===0||busy||uploading" @click="page(-50)">上一页</button><span>{{offset+1}}–{{Math.min(offset+50,total)}} / {{total}}</span><button :disabled="offset+50>=total||busy||uploading" @click="page(50)">下一页</button></div>
   </div>
   <section v-if="creating||current" ref="detailPanel" class="detail">
    <h3>{{current?label(current.status):'新作品草稿'}}<span v-if="current?.published" class="badge">中心内公开</span></h3>
    <p class="muted">{{current?.campaign_title??chosenCampaign?.title}}<span v-if="current"> · 更新版本 {{current.version}}</span></p>
    <p v-if="current&&!editable&&['draft','changes_requested'].includes(current.status)" class="message">征集已截止或关闭，此草稿只能查看，不得编辑或重新提交。</p>
    <p v-if="current?.submitted_at" class="muted">提交于 {{date(current.submitted_at)}}（上海时间）</p>
    <article v-if="current&&!editable" class="review-story"><span>SUBMISSION / 投稿正文</span><h2>{{current.title}}</h2><p>{{current.description}}</p><a v-if="current.reference_url" :href="current.reference_url" target="_blank" rel="noopener noreferrer">查看参考链接 ↗</a><small v-if="current.willing">作者愿意参与后续制作</small></article>
    <div v-if="mode==='review'&&current?.can_review" class="assignment">
     <section v-if="reviewed&&!editingReview" class="review-result-card" aria-label="已保存的审核结果"><div><span class="review-result-check" aria-hidden="true">✓</span><span class="review-result-heading">已审核 <strong>{{label(current.status)}}</strong></span></div><button type="button" :disabled="busy||dirty" @click="editReview">修改审核结果</button></section><form v-if="current.status==='pending'||editingReview" class="review-decision" @submit.prevent="review"><h3>审核决定</h3><fieldset class="review-outcomes" :disabled="busy||dirty"><legend>选择审核结果</legend><label v-for="option in reviewOptions" :key="option.value" :class="{chosen:reviewForm.outcome===option.value}"><input v-model="reviewForm.outcome" type="radio" name="review-outcome" :value="option.value" required/><span>{{option.label}}</span></label></fieldset><label>反馈给作者 <small>选填</small><textarea v-model="reviewForm.feedback" rows="2" maxlength="4000" :disabled="busy" placeholder="写下修改建议或入选说明" /></label><details class="review-internal"><summary>内部备注（仅负责人可见）</summary><textarea v-model="reviewForm.internal_note" rows="2" maxlength="4000" :disabled="busy" aria-label="内部备注"/></details><div class="review-submit"><button v-if="reviewed" type="button" class="cancel-review-edit" :disabled="busy" @click="cancelReview">取消修改</button><button type="submit" :disabled="busy||dirty||!reviewForm.outcome">{{busy?'保存中…':'确认'+reviewChoice}}</button></div></form>

     <div v-if="current.status==='selected'&&!editingReview" class="actions"><button :disabled="busy||dirty" @click="publish(!current.published)">{{current.published?'取消公开并关闭招募':'向中心成员公开'}}</button><button class="secondary" :disabled="busy" @click="managingContent=true">编辑入选内容</button><button v-if="current.project" class="secondary" :disabled="busy||dirty" @click="emit('project',current.project.id)">管理招募与团队</button><button v-else-if="current.published" class="secondary" :disabled="busy||dirty" @click="emit('createProject',current.id)">建立招募</button></div>
    </div>
    <details v-if="current?.reviews?.length" class="assignment review-history"><summary>历史审核反馈（{{current.reviews.length}}）</summary><article v-for="(r,i) in current.reviews" :key="i"><p>{{label(r.outcome)}} · {{date(r.created_at)}}</p><p class="description">{{r.feedback||'未填写作者反馈'}}</p><p v-if="r.internal_note!==undefined" class="message">管理内部备注：{{r.internal_note||'无'}}</p></article></details>
    <p v-if="current?.status==='selected'&&mode==='mine'" class="message">作品已入选。可在下方提交修改申请，审核通过前广场保留原版。</p>
    <RevisionPanel v-if="current" :key="current.id" :topic-id="current.id" :request="request" :csrf="csrf" :author="mode==='mine'" :reviewer="mode==='review'&&current.can_review" @dirty="revisionDirty=$event" @changed="refreshDetail"/>
    <form v-if="editable" @submit.prevent="saveDraft">
     <label>标题（最多160字）<input v-model="form.title" maxlength="160" :disabled="!editable||busy||uploading" /></label>
     <label>详细描述（最多20000字）<textarea v-model="form.description" rows="10" maxlength="20000" :disabled="!editable||busy||uploading"></textarea></label>
     <label>参考链接（可选，仅HTTP/HTTPS）<input v-model="form.reference_url" maxlength="2048" :disabled="!editable||busy||uploading" /></label>
     <a v-if="current?.reference_url" :href="current.reference_url" target="_blank" rel="noopener noreferrer">打开已保存的参考链接</a>
     <label class="check"><input v-model="form.willing" type="checkbox" :disabled="!editable||busy||uploading" />愿意参与制作</label>
     <div v-if="editable" class="actions"><button :disabled="busy||uploading">{{managingContent?'保存负责人内容修改':current?.status==='draft'?'保存草稿':'保存修改'}}</button><button v-if="!managingContent" type="button" :disabled="busy||uploading||queue.some(u=>u.state!=='done')" @click="submit">{{current?.status==='pending'||current?.status==='rejected'?'保存修改':'提交'}}</button><span v-if="dirty" class="muted">有未保存内容</span></div>
    </form>
    <div v-if="mode==='mine'&&current?.can_withdraw" class="actions"><button :disabled="busy||uploading" @click="withdraw">撤回为草稿</button></div>
    <div class="assignment"><h3>附件</h3><p class="muted">最多5个附件，每个10MiB。</p>
     <p v-if="!current" class="muted">保存草稿后可添加附件。</p><p v-else-if="!current.attachments.length" class="muted">暂无附件。</p>
     <ul v-if="current?.attachments.length" class="attachments"><li v-for="a in current.attachments" :key="a.id"><a :href="a.download_url">{{a.name}}</a><span class="muted">{{(a.size/1024).toFixed(1)}} KiB</span><button v-if="editable&&!managingContent" class="secondary" :disabled="busy||uploading" @click="removeFile(a)">移除</button></li></ul>
     <label v-if="editable&&current&&!managingContent">添加附件<input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.md" :disabled="busy||uploading" @change="chooseFiles" /></label>
     <ul class="attachments"><li v-for="u in queue" :key="u.key"><span>{{u.file.name}}</span><progress :value="u.progress" max="100"></progress><span>{{u.state==='done'?'已上传':u.state==='failed'?'失败':u.state==='waiting'?'等待上传':u.progress===100?'正在校验文件':u.progress+'%'}}</span><span v-if="u.error" role="alert">{{u.error}}</span></li></ul>
     <div v-if="queue.some(u=>u.state==='failed'||u.state==='waiting')" class="actions"><button :disabled="uploading||busy" @click="uploadAll">重试未完成上传</button><button class="secondary" :disabled="uploading" @click="discardQueue">取消未完成项</button></div>
    </div>
    <button v-if="current" class="secondary" :disabled="busy||uploading" @click="refreshDetail">刷新详情（重新核对状态）</button>
    <button v-if="mode==='mine'&&chosenCampaign?.status==='open'" class="secondary" :disabled="busy||uploading" @click="newDraft">向同一征集再写一条</button>
   </section>
   <section v-else class="empty"><p class="muted">选择作品查看详情。负责人仅可审核所负责征集的已提交作品。</p></section>
   <aside v-if="mode==='review'" class="review-filters"><span class="filter-kicker">REVIEW DESK</span><h3>筛选投稿</h3><label v-if="!props.campaignId">所属征集<select v-model="reviewCampaignFilter" :disabled="busy||uploading" @change="changeFilter"><option value="">全部可审核征集</option><option v-for="c in campaigns.filter(c=>c.can_manage)" :key="c.id" :value="c.id">{{c.title}}</option></select></label><label v-if="!props.campaignId">审核状态<select v-model="filter" :disabled="busy||uploading" @change="changeFilter"><option value="">全部已投稿</option><option value="pending">待审核</option><option value="changes_requested">退回修改</option><option value="selected">已入选</option><option value="rejected">未入选</option></select></label><span class="filter-total">{{total}} 份投稿<small>按最近提交排序</small></span><details class="review-guide"><summary>审核流程与说明</summary><p>作者草稿不计入投稿。提交后可入选、退回修改或不予入选；入选后须另行公开才会展示到广场。</p><p>截止后作者不能编辑或重新提交；入选内容由负责人维护。</p></details></aside>
  </div>
 </div>
</template>
<style scoped>
select{font:inherit;color:inherit;border:1px solid #becfbe;border-radius:9px;padding:12px;background:#fff;max-width:300px}
.attachments{list-style:none;padding:0}.attachments li{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:12px 0;overflow-wrap:anywhere}.attachments a{overflow-wrap:anywhere;max-width:100%}progress{max-width:180px}a{color:#285c4d}
</style>

