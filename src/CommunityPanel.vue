<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {sameConfig,reconcileConfig} from './projectForms'
import ContactCard from './ContactCard.vue'
import ProjectBoard from './ProjectBoard.vue'
import ProjectCardEditor from './ProjectCardEditor.vue'
import {user} from './platform'
import ContactSettings from './ContactSettings.vue'
import {csrf} from './platform'
const props=defineProps<{request:(path:string,method?:string,data?:unknown)=>Promise<any>;mode:string;campaigns:{id:string;title:string}[];projectId?:string;createTopic?:string}>()
const emit=defineEmits<{dirty:[value:boolean]}>()
const editor=ref<InstanceType<typeof ProjectCardEditor>|null>(null)
async function editCurrent(){if(!leave())return;await editor.value?.open(project.value.id)}
async function cardEdited(){if(project.value)await openProject(project.value.id);await board.value?.refresh()}
const phaseLabels:Record<string,string>={preparing:'筹备中',recruiting:'招募中',active:'进行中',completed:'已完成'}
const rows=ref<any[]>([]),total=ref(0),offset=ref(0),busy=ref(false),loading=ref(false),error=ref(''),notice=ref('')
const selected=ref<any>(null),project=ref<any>(null),creating=ref(!!props.createTopic)
const search=ref(''),campaign=ref(''),recruitment=ref('')
const availableCampaigns=ref(props.campaigns)
const application=ref({role:'',statement:''}),config=ref({capacity:5,recruitment_open:true}),participates=ref(false)
const student=ref(''),candidate=ref<{id:string;display_name:string}|null>(null)
const configBaseline=ref({...config.value})
const boardDirty=ref(false),board=ref<InstanceType<typeof ProjectBoard>|null>(null)
const dirty=computed(()=>boardDirty.value||!sameConfig(config.value,configBaseline.value)||!!application.value.role||!!application.value.statement||(creating.value&&(!!student.value||participates.value)))
const contactQuery=ref(''),contactCandidates=ref<any[]>([]),contactTotal=ref(0),contactOffset=ref(0),contactChoice=ref(''),contactEdit=ref('')
async function findContacts(offset=0){await act(async()=>{const r=await props.request('/admin/contact-candidates?q='+encodeURIComponent(contactQuery.value)+'&offset='+offset);contactCandidates.value=r.items;contactTotal.value=r.total;contactOffset.value=offset})}
async function setContact(){await act(()=>mutate('/projects/'+project.value.id+'/contact','PUT',{contact_id:contactChoice.value||null},'contact'))}
const labels:Record<string,string>={pending:'站内报名已暂停，请联系负责人',approved:'已通过',rejected:'已拒绝',withdrawn:'已撤回',removed:'已移出团队'}
const titles:Record<string,string>={square:'选题广场',applications:'我的报名',participations:'参与项目',manage:'项目管理',create:'建立招募'}
const title=computed(()=>titles[props.mode]??'项目详情')
const keys=new Map<string,string>()
watch(dirty,v=>emit('dirty',v),{immediate:true})
watch(student,()=>candidate.value=null)
function key(action:string,data:unknown){const k=JSON.stringify([project.value?.id,project.value?.version,props.createTopic,action,data]);if(!keys.has(k))keys.set(k,crypto.randomUUID());return keys.get(k)}
function leave(){return !dirty.value||window.confirm('有未保存内容，仍要离开吗？')}
function unload(e:BeforeUnloadEvent){if(dirty.value){e.preventDefault();e.returnValue=''}}
async function act(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';notice.value='';try{await fn()}catch(e){error.value=e instanceof Error?e.message:'操作失败，请刷新重试'}finally{busy.value=false}}
async function load(){
 if(props.mode==='manage'){await board.value?.refresh();return}
 loading.value=true
 try{
  let path=props.mode==='square'?'/square?offset='+offset.value+'&q='+encodeURIComponent(search.value)+(campaign.value?'&campaign_id='+campaign.value:'')+(recruitment.value?'&recruitment='+recruitment.value:''):
   props.mode==='applications'?'/applications/mine?offset='+offset.value:props.mode==='participations'?'/participations/mine?offset='+offset.value:'/projects/mine?offset='+offset.value
  const result=await props.request(path);rows.value=result.items;total.value=result.total
  if(props.mode==='participations'&&!project.value&&rows.value[0])await openProject(rows.value[0].project_id??rows.value[0].id)
 }finally{loading.value=false}
}
async function refresh(){if(!leave())return;await act(async()=>{
 if(selected.value){const id=selected.value.id;selected.value=null;project.value=null;selected.value=await props.request('/square/'+id);if(selected.value.project)await openProject(selected.value.project.id);else await load()}
 else if(project.value)await openProject(project.value.id);else await load()
})}
async function find(){if(!leave())return;await act(async()=>{offset.value=0;await load()})}
async function page(n:number){if(!leave())return;await act(async()=>{offset.value+=n;await load()})}
async function openProject(id:string){project.value=await props.request('/projects/'+id);contactChoice.value=project.value.contact_id||'';contactCandidates.value=[];contactEdit.value='';config.value={capacity:project.value.capacity,recruitment_open:project.value.recruitment_open};configBaseline.value={...config.value};student.value='';candidate.value=null;application.value={role:'',statement:''};creating.value=false}
async function open(row:any){if(!leave())return;await act(async()=>{
 if(props.mode==='square'){selected.value=null;project.value=null;application.value={role:'',statement:''};config.value={capacity:5,recruitment_open:true};configBaseline.value={...config.value};selected.value=await props.request('/square/'+row.id);if(selected.value.project)await openProject(selected.value.project.id)}
 else{selected.value=null;await openProject(row.project_id??row.id)}
})}
async function lookup(){await act(async()=>{
 candidate.value=null
 candidate.value=await props.request(creating.value?'/topics/'+props.createTopic+'/participant-lookup':'/projects/'+project.value.id+'/participant-lookup','POST',{student_id:student.value})
})}
async function create(){await act(async()=>{
 if(!candidate.value)throw new Error('请先按学号核对项目负责人')
 const data={...config.value,leader_id:candidate.value.id,leader_participates:participates.value}
 const p=await props.request('/topics/'+props.createTopic+'/project','POST',{...data,request_id:key('create',data)})
 await openProject(p.id);notice.value='招募已建立；项目负责人不会自动获得征集审核权'
})}
async function mutate(path:string,method:string,data:any,action:string,versioned=true){
 const full={...data,...(versioned?{version:project.value.version}:{}),request_id:key(action,data)}
 project.value=await props.request(path,method,full)
 const received={capacity:project.value.capacity,recruitment_open:project.value.recruitment_open}
 config.value=reconcileConfig(config.value,configBaseline.value,received,action==='config');configBaseline.value=received
 await board.value?.refresh();notice.value='操作已保存并记录'
}
async function saveConfig(){await act(()=>mutate('/projects/'+project.value.id,'PUT',config.value,'config'))}
async function withdraw(){await act(()=>mutate('/projects/'+project.value.id+'/applications/withdraw','POST',{},'withdraw'))}
async function add(){await act(async()=>{if(!candidate.value)throw new Error('请先核对成员');await mutate('/projects/'+project.value.id+'/members','POST',{user_id:candidate.value.id},'add');student.value='';candidate.value=null})}
async function remove(m:any){await act(()=>mutate('/projects/'+project.value.id+'/members/remove','POST',{user_id:m.user_id},'remove:'+m.user_id))}
async function leader(){await act(async()=>{if(!candidate.value)throw new Error('请先核对负责人');await mutate('/projects/'+project.value.id+'/leader','PUT',{leader_id:candidate.value.id},'leader');student.value='';candidate.value=null})}
onMounted(async()=>{window.addEventListener('beforeunload',unload);await act(async()=>{if(props.mode==='square')availableCampaigns.value=await props.request('/square-campaigns');if(props.projectId)await openProject(props.projectId);else if(!creating.value)await load()})})
onBeforeUnmount(()=>{window.removeEventListener('beforeunload',unload);emit('dirty',false)})
</script>
<template>
 <div data-works-panel class="community-panel" :class="['community-'+mode,{'has-project':!!project}]">
  <div class="toolbar"><h2>{{mode==='manage'&&project?project.title:title}}</h2><button class="secondary" :disabled="busy" @click="refresh">刷新（重新核对状态）</button></div>
  <p class="muted">公开仅指已登录且有效的中心成员可见。报名待审核不占名额，正式成员退出请联系项目负责人。</p>
  <p v-if="mode==='manage'&&!project" class="community-guide">选择项目管理团队，或创建新的项目与合集。</p>
  <p v-if="error" class="message error" role="alert">{{error}}</p><p v-if="notice" class="message" role="status">{{notice}}</p>
  <form v-if="mode==='square'" class="filters" @submit.prevent="find"><label>标题搜索<input v-model="search" maxlength="160" /></label><label>征集<select v-model="campaign"><option value="">全部征集</option><option v-for="c in availableCampaigns" :key="c.id" :value="c.id">{{c.title}}</option></select></label><label>招募状态<select v-model="recruitment"><option value="">全部</option><option value="open">招募中</option><option value="closed">筹备中</option><option value="none">未建立招募</option></select></label><button :disabled="busy">查询</button></form>
  <p v-if="loading" role="status">正在加载…</p>
  <div class="community-workspace">
  <ProjectBoard v-show="!project" v-if="mode==='manage'" ref="board" :request="request" scope="manage" @dirty="boardDirty=$event" @open="(tid,pid)=>{if(!leave())return;if(pid)act(()=>openProject(pid))}"/>
  <div v-if="mode!=='manage'&&!creating&&!projectId" class="cards"><p v-if="!loading&&!rows.length" class="muted">暂无符合条件的记录。项目需要先审核入选，再建立项目。</p><button v-for="r in rows" :key="r.id??r.project_id" class="card" :class="{chosen:project?.id===(r.project_id??r.id)}" :disabled="busy" @click="open(r)"><h3>{{r.title}}</h3><span v-if="r.status" class="badge">{{labels[r.status]??r.status}}</span><p v-if="r.campaign_title" class="muted">{{r.campaign_title}}</p><p v-if="r.project" class="muted">{{phaseLabels[r.project.phase]||(r.project.completed?'已完成':r.project.recruitment_open?'招募中':'筹备中')}} · 正式成员 {{r.project.member_count}} / {{r.project.capacity}}</p></button></div>
  <div v-if="mode!=='manage'&&total>20" class="actions"><button :disabled="busy||offset===0" @click="page(-20)">上一页</button><span>{{offset+1}}–{{Math.min(total,offset+20)}} / {{total}}</span><button :disabled="busy||offset+20>=total" @click="page(20)">下一页</button></div>
  <section v-if="selected" class="detail"><h2>{{selected.title}}</h2><p class="muted">{{selected.campaign_title}} · {{selected.author_name}}</p><p class="description">{{selected.description}}</p><a v-if="selected.reference_url" :href="selected.reference_url" target="_blank" rel="noopener noreferrer">{{selected.project?.completed?'阅读公众号原文 ↗':'参考链接'}}</a><ul><li v-for="a in selected.attachments" :key="a.id"><a :href="a.download_url">{{a.name}}</a></li></ul><p v-if="!selected.project" class="muted">此选题尚未建立招募。</p></section>
  <section v-if="creating">
   <h3>为入选选题建立项目与团队</h3><p class="muted">负责人默认只管理项目，不自动成为执行成员。勾选参与执行后计入人数上限。</p>
   <form @submit.prevent="create"><label>人数上限<input v-model.number="config.capacity" type="number" min="1" max="500" required /></label><label class="check"><input v-model="config.recruitment_open" type="checkbox" />开启招募</label><label class="check"><input v-model="participates" type="checkbox" />项目负责人参与执行并计入名额</label><label>项目负责人学号<input v-model="student" maxlength="40" /></label><button type="button" class="secondary" :disabled="busy" @click="lookup">按学号核对负责人</button><p v-if="candidate">已匹配：{{candidate.display_name}}</p><button :disabled="busy||!candidate">确认建立项目</button></form>
  </section>
  <button v-if="mode==='manage'&&project" type="button" class="secondary" :disabled="busy" @click="()=>{if(leave()){project=null;selected=null}}">↖ 返回项目与合集</button><section v-if="project" class="detail project-detail"><div class="project-summary">
   <button v-if="user?.is_admin" type="button" class="secondary" @click="editCurrent">编辑卡片内容与状态</button><h2>{{project.title}}：{{project.completed?'作品归档':'招募与团队'}}</h2><a v-if="project.reference_url" class="article-link-button" :href="project.reference_url" target="_blank" rel="noopener noreferrer">{{project.completed?'阅读公众号原文 ↗':'参考链接 ↗'}}</a><p>{{project.completed?'归档维护人':'项目负责人'}}：{{project.leader_name}}</p><p><span v-if="!project.completed">正式成员 {{project.member_count}} / {{project.capacity}} · </span> {{phaseLabels[project.phase]||(project.completed?'已完成':project.recruitment_open?'招募中':'筹备中')}}</p><p v-if="!project.topic_visible" class="message">此选题已取消公开或入选，招募已关闭；团队和本人报名历史保留。</p>
   <p v-if="project.is_member" class="message">你是正式成员，退出由负责人处理。</p><p v-if="project.my_application">我的报名：{{labels[project.my_application.status]}} · 意向 {{project.my_application.role}}<span class="description"> · {{project.my_application.statement}}</span></p>
   <button v-if="project.my_application?.status==='pending'" :disabled="busy" @click="withdraw">撤回待审核申请</button>
   <p>{{project.completed?'已完成 · 已发布':project.recruitment_open&&project.topic_visible?'请微信联系负责人报名':'筹备中'}}</p><ContactCard :contact="project.contact"/></div><div class="project-settings-grid"><div class="project-contact-column">
   <section v-if="project.can_assign_contact" class="assignment project-contact-settings"><h3>项目联系负责人（不授予管理权限）</h3><label>姓名或学号<input v-model="contactQuery" maxlength="80"/></label><button type="button" :disabled="busy" @click="findContacts(0)">搜索有效成员</button><label>联系人<select v-model="contactChoice"><option value="">未指定</option><option v-if="project.contact_id&&!contactCandidates.some(u=>u.user_id===project.contact_id)" :value="project.contact_id">{{project.contact?.name||'原联系人已停用，请重新指定'}}</option><option v-for="u in contactCandidates" :key="u.user_id" :value="u.user_id">{{u.name}} · {{u.department}} · {{u.student_id||'无学号'}}</option></select></label><div><button type="button" :disabled="busy||!contactOffset" @click="findContacts(contactOffset-30)">上一页</button><button type="button" :disabled="busy||contactOffset+30>=contactTotal" @click="findContacts(contactOffset+30)">下一页</button></div><button type="button" :disabled="busy" @click="setContact">保存此项目联系人</button><button v-if="contactChoice" type="button" :disabled="busy" @click="contactEdit=contactChoice">维护所选成员联系资料</button><ContactSettings v-if="contactEdit" :key="contactEdit" :user-id="contactEdit" :request="request" :csrf="csrf"/></section>
   </div><div class="project-team-column"><template v-if="project.can_manage">
    <p v-if="user?.is_admin" class="muted">项目状态通过“编辑卡片内容与状态”切换；仅招募中开放招募。</p><form class="assignment project-config" @submit.prevent="saveConfig"><h3>招募配置</h3><label>人数上限<input v-model.number="config.capacity" type="number" min="1" max="500" required /></label><label class="check"><input v-model="config.recruitment_open" type="checkbox" :disabled="true" />开启招募（须选题仍公开且入选）</label><button :disabled="busy">保存招募配置</button></form>
    <div class="assignment project-applications"><h3>报名审批</h3><p v-if="!project.applications.length" class="muted">暂无申请。</p><article v-for="a in project.applications" :key="a.id"><h4>{{a.display_name}} · {{labels[a.status]}}</h4><p>{{a.role}}</p><p class="description">{{a.statement}}</p></article></div>
    <div class="assignment project-members"><h3>正式成员及历史</h3><p v-if="!project.members.length" class="muted">暂无成员。</p><p v-for="m in project.members" :key="m.user_id">{{m.display_name}} · {{m.is_active?'正式成员':'已移除'}}<span v-if="!m.user_active">（账号已停用，历史保留且仍占正式名额，需负责人移除）</span> <button v-if="m.is_active" class="secondary" :disabled="busy" @click="remove(m)">移除成员</button></p></div>
    <form class="assignment project-member-lookup" @submit.prevent="lookup"><label>按学号核对有效成员<input v-model="student" maxlength="40" /></label><button class="secondary" :disabled="busy">核对成员</button><p v-if="candidate">已匹配：{{candidate.display_name}}</p><div class="actions"><button type="button" :disabled="busy||!candidate" @click="add">直接添加正式成员</button><button v-if="project.can_assign_leader" type="button" :disabled="busy||!candidate" @click="leader">授权为项目负责人</button></div></form>
   </template>
   </div></div><p v-if="dirty" class="muted">有未保存内容；冲突时请先核对最新状态。</p>
  </section>
  </div>
 </div>
<ProjectCardEditor ref="editor" :request="request" @dirty="boardDirty=$event" @changed="cardEdited"/></template>
<style scoped>
.cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));margin:20px 0}.filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end}.filters label{flex:1;min-width:180px}select{font:inherit;color:inherit;border:1px solid #becfbe;border-radius:9px;padding:12px;background:#fff;max-width:100%}a{color:#285c4d;overflow-wrap:anywhere}article{border-bottom:1px solid #dce5da;padding:12px 0}.description{white-space:pre-wrap;overflow-wrap:anywhere}li{margin:12px 0}
</style>
