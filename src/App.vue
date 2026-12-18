<script setup lang="ts">
import { computed, onMounted, ref,watch } from 'vue'
import CampaignEditor from './CampaignEditor.vue'
import RosterImport from './RosterImport.vue'
import WorksPanel from './WorksPanel.vue'
import CommunityPanel from './CommunityPanel.vue'
import ContactSettings from './ContactSettings.vue'
import {requestJson} from './http'
import {api as sharedApi,user as sessionUser,csrf as sessionCsrf} from './platform'
const props=defineProps<{embedded?:boolean;initialProject?:string}>()
const emit=defineEmits<{dirty:[boolean];campaignsChanged:[]}>()
type User = {id:string; student_id?:string|null; legacy_phone_login?:boolean; phone?:string|null; department:string; activated:boolean; display_name:string; is_admin:boolean; is_active:boolean; must_change_password:boolean}
type Campaign = {id:string; title:string; description:string; deadline:string; status:string; manager_ids:string[]; can_manage:boolean}
const user = ref<User|null>(null), loading = ref(true), busy = ref(false), error = ref(''), notice = ref('')
const worksDirty=ref(false), worksMode=ref<'mine'|'review'>('mine'),worksCampaign=ref(''),worksKey=ref(0)
watch(worksDirty,value=>emit('dirty',value))
function guardWorkspace(e:MouseEvent){if(worksDirty.value&&!(e.target as HTMLElement).closest('[data-works-panel]')&&!window.confirm('有未保存内容或上传任务，仍要离开吗？')){e.preventDefault();e.stopImmediatePropagation()}}
function startWorks(mode:'mine'|'review',cid=''){worksMode.value=mode;worksCampaign.value=cid;worksKey.value++;tab.value='works'}
const communityMode=ref('square'),communityProject=ref(''),communityTopic=ref(''),communityKey=ref(0)
function community(mode:string,projectId='',topicId=''){communityMode.value=mode;communityProject.value=projectId;communityTopic.value=topicId;communityKey.value++;tab.value='community'}
const campaignEditor=ref<InstanceType<typeof CampaignEditor>|null>(null)
async function campaignSaved(){await refreshData();emit('campaignsChanged');notice.value='征集资料已同步，已有投稿归属保持不变'}
const tab = ref('campaigns'), csrf = ref(''), loginForm = ref({username:'',student_id:'',phone:'',password:''})
const loginMode=ref('member'), activation=ref({student_id:'',phone:'',password:'',confirm:''})
const activationStep=ref('match'), matchedName=ref(''), activationToken=ref(''), activationExpires=ref(0)
const passwordForm = ref({current_password:'',password:'',confirm:''})
const memberTool=ref('create'),memberQuery=ref(''),memberStatus=ref('')
const filteredMembers=computed(()=>members.value.filter(m=>(m.display_name+' '+(m.student_id||'')+' '+m.department).toLowerCase().includes(memberQuery.value.trim().toLowerCase())&&(!memberStatus.value||(memberStatus.value==='active'?m.is_active:!m.is_active))))
function campaignDesk(){tab.value='campaigns';if(!selected.value&&!editing.value&&campaigns.value[0])open(campaigns.value[0])}
const members = ref<User[]>([]), campaigns = ref<Campaign[]>([]), selected = ref<Campaign|null>(null)
const newMember = ref({display_name:'',student_id:'',phone:'',department:''}), resetUser = ref(''), resetPassword = ref('')
const editMember=ref<{id:string;display_name:string;student_id:string;phone:string;department:string}|null>(null)
const editing = ref(false), draft = ref({title:'',description:'',deadline:''}), assignments = ref<string[]>([])
const statuses:Record<string,string> = {draft:'草稿',open:'征集中',closed:'已截止',archived:'已归档'}
const allowedMembers = computed(() => members.value.filter(m => (m.is_active && m.activated && !m.must_change_password) || assignments.value.includes(m.id)))
const reviewCampaigns = computed(() => campaigns.value.filter(c => c.can_manage))
function clearSecrets() { loginForm.value.password=''; passwordForm.value={current_password:'',password:'',confirm:''}; activation.value={student_id:'',phone:'',password:'',confirm:''};activationStep.value='match';matchedName.value='';activationToken.value='';activationExpires.value=0; newMember.value={display_name:'',student_id:'',phone:'',department:''}; loginForm.value.phone='';loginForm.value.student_id=''; editMember.value=null; resetPassword.value=''; resetUser.value='' }
const shanghai = (value:string) => new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))
function localDate(value:string) { return new Date(value).toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}).slice(0,16).replace(' ','T') }
async function api(path:string,method='GET',data?:unknown):Promise<any>{
 if(props.embedded){try{return await sharedApi(path,method,data)}finally{csrf.value=sessionCsrf.value}}
 return requestJson(path,method,data,{csrf:()=>csrf.value,setCsrf:token=>{csrf.value=token},unauthenticated:()=>{user.value=null;selected.value=null;campaigns.value=[];members.value=[];clearSecrets()}})
}
async function act(fn:()=>Promise<void>) {
  if(busy.value)return
  busy.value=true;error.value='';notice.value=''
  try { await fn() } catch(e) { error.value=e instanceof Error?e.message:'请求失败' } finally {busy.value=false}
}
async function refreshData() {
  if(!user.value || user.value.must_change_password)return
  campaigns.value=await api('/campaigns')
  if(user.value.is_admin) members.value=await api('/admin/users')
  if(selected.value) selected.value=campaigns.value.find(c=>c.id===selected.value?.id)??null
}
async function boot() {
  loading.value=true;error.value=''
  try {
    if(props.embedded){user.value=sessionUser.value as User;csrf.value=sessionCsrf.value;await refreshData();if(props.initialProject)community('manage',props.initialProject);else if(user.value?.is_admin||reviewCampaigns.value.length)startWorks('review');return}
    csrf.value=(await api('/auth/csrf')).csrf_token
    const response=await fetch('/api/auth/me',{credentials:'same-origin',signal:AbortSignal.timeout(10000)})
    if(response.status===401){user.value=null;members.value=[];campaigns.value=[];selected.value=null;clearSecrets();return}
    if(!response.ok)throw new Error('无法读取登录状态')
    user.value=await response.json();await refreshData()
  } catch(e) {error.value=e instanceof Error?e.message:'服务连接失败'} finally {loading.value=false}
}
async function signIn() { await act(async()=>{
  csrf.value=(await api('/auth/csrf')).csrf_token
  const result=await api(loginMode.value==='admin'?'/auth/admin-login':loginMode.value==='legacy'?'/auth/legacy-login':'/auth/login','POST',loginMode.value==='admin'?{username:loginForm.value.username,password:loginForm.value.password}:loginMode.value==='legacy'?{phone:loginForm.value.phone,password:loginForm.value.password}:{student_id:loginForm.value.student_id,password:loginForm.value.password})
  loginForm.value.password='';csrf.value=result.csrf_token;user.value=result.user;tab.value='campaigns';await refreshData()
}) }
async function signOut() {await act(async()=>{await api('/auth/logout','POST');user.value=null;selected.value=null;members.value=[];campaigns.value=[];csrf.value='';clearSecrets();notice.value='已退出登录'})}
async function changePassword() {await act(async()=>{
  if(passwordForm.value.password!==passwordForm.value.confirm)throw new Error('两次新密码不一致')
  await api('/auth/password','POST',{current_password:passwordForm.value.current_password,password:passwordForm.value.password})
  clearSecrets();user.value=null;members.value=[];campaigns.value=[];selected.value=null;notice.value='密码已修改，所有旧会话已退出，请使用新密码登录'
})}
function restartActivation(){activationToken.value='';matchedName.value='';activationExpires.value=0;activationStep.value='match';activation.value.password='';activation.value.confirm=''}
async function matchMember(){await act(async()=>{
  restartActivation()
  csrf.value=(await api('/auth/csrf')).csrf_token
  const result=await api('/auth/activation-match','POST',{student_id:activation.value.student_id,phone:activation.value.phone})
  matchedName.value=result.display_name;activationToken.value=result.activation_token;activationExpires.value=Date.now()+result.expires_in*1000;activationStep.value='confirm'
})}
async function activateMember() {await act(async()=>{
  if(activation.value.password!==activation.value.confirm)throw new Error('两次密码不一致')
  if(activationStep.value!=='password'||!activationToken.value||Date.now()>=activationExpires.value){restartActivation();throw new Error('确认已过期，请重新匹配')}
  try{await api('/auth/activate','POST',{activation_token:activationToken.value,confirmed:true,password:activation.value.password})}catch(e){restartActivation();throw e}
  clearSecrets();loginMode.value='member';notice.value='激活成功，请使用学号和新密码登录'
})}
async function createMember() {await act(async()=>{await api('/admin/users','POST',newMember.value);newMember.value={display_name:'',student_id:'',phone:'',department:''};await refreshData();notice.value='预置成员已创建，成员可通过学号与完整手机号首次匹配激活'})}
function beginEdit(m:User) {memberTool.value='edit';resetUser.value='';editMember.value={id:m.id,display_name:m.display_name,student_id:m.student_id??'',phone:m.phone??'',department:m.department}}
async function saveMember() {await act(async()=>{if(!editMember.value)return;const {id,...form}=editMember.value;const data={display_name:form.display_name,phone:form.phone,department:form.department,...(form.student_id?{student_id:form.student_id}:{})};await api('/admin/users/'+id,'PATCH',data);editMember.value=null;await refreshData();notice.value='成员资料已更新，用户ID和历史内容保留，旧会话已撤销'})}
async function disableMember(m:User) {await act(async()=>{await api('/admin/users/'+m.id,'DELETE');await refreshData();notice.value='已停用成员，账号和历史内容保留'})}
async function setActive(m:User) {await act(async()=>{await api('/admin/users/'+m.id,'PATCH',{is_active:!m.is_active});await refreshData();notice.value='账号状态已更新，旧会话已撤销'})}
async function resetMember() {await act(async()=>{await api('/admin/users/'+resetUser.value+'/reset-password','POST',{password:resetPassword.value});resetPassword.value='';resetUser.value='';await refreshData();notice.value='密码已重置，旧会话已撤销，成员下次登录须改密'})}
function open(c:Campaign) {selected.value=c;editing.value=false;assignments.value=[...c.manager_ids];draft.value={title:c.title,description:c.description,deadline:localDate(c.deadline)}}
function createDraft() {selected.value=null;editing.value=true;draft.value={title:'',description:'',deadline:localDate(new Date(Date.now()+86400000).toISOString())}}
async function saveDraft() {await act(async()=>{
  const value={...draft.value,deadline:new Date(draft.value.deadline+':00+08:00').toISOString()}
  const saved:Campaign=await api(selected.value?'/campaigns/'+selected.value.id:'/campaigns',selected.value?'PUT':'POST',value)
  await refreshData();open(saved);emit('campaignsChanged');notice.value='草稿已保存'
})}
async function saveManagers() {await act(async()=>{if(!selected.value)return;const saved=await api('/campaigns/'+selected.value.id+'/managers','PUT',{user_ids:assignments.value});await refreshData();open(saved);notice.value='征集负责人授权已更新'})}
async function transition(action:string) {await act(async()=>{if(!selected.value)return;const saved=await api('/campaigns/'+selected.value.id+'/transition','POST',{action});await refreshData();open(saved);emit('campaignsChanged');notice.value='征集状态已更新'})}
onMounted(boot)
</script>

<template>
  <main class="business-app" @click.capture="guardWorkspace">
    <header v-if="!embedded"><div><p class="eyebrow">华东师范大学校学生会 · 新媒体中心</p><h1>让灵感，在这里发生。</h1></div><span class="tag">业务工作台</span></header>
    <p v-if="error" role="alert" class="message error">{{error}}</p><p v-if="notice" role="status" class="message">{{notice}}</p>
    <p v-if="loading" role="status">正在连接工作空间…</p>
    <section v-else-if="!user" class="narrow">
      <nav aria-label="账号入口"><button :class="{active:loginMode==='member'}" @click="loginMode='member';clearSecrets()">成员登录</button><button :class="{active:loginMode==='activate'}" @click="loginMode='activate';clearSecrets()">首次激活</button><button :class="{active:loginMode==='admin'}" @click="loginMode='admin';clearSecrets()">管理员登录</button><button :class="{active:loginMode==='legacy'}" @click="loginMode='legacy';clearSecrets()">历史账号兼容登录</button></nav>
      <template v-if="loginMode==='activate'">
        <h2>首次激活成员账号</h2><p class="muted">学号＋完整手机号仅用于名单匹配，不能证明本人身份，这是内部互信试运行的取舍。请先匹配、确认姓名，再设置密码。已激活或曾获负责人权限的账号不能重新激活；忘记密码请联系管理员核实重置。</p>
        <form v-if="activationStep==='match'" @submit.prevent="matchMember"><label>学号（保留前导零）<input v-model="activation.student_id" autocomplete="off" required maxlength="40" /></label><label>完整手机号（中国大陆11位）<input v-model="activation.phone" type="tel" inputmode="tel" autocomplete="off" required maxlength="20" /></label><button :disabled="busy">匹配名单</button></form>
        <div v-else-if="activationStep==='confirm'"><p>匹配到的姓名：<strong>{{matchedName}}</strong></p><p class="muted">请确认这是你本人。确认凭证5分钟内有效，仅供当前浏览器使用。</p><button :disabled="busy" @click="activationStep='password'">这是我，设置密码</button><button class="secondary" @click="restartActivation">不是我，重新匹配</button></div>
        <form v-else @submit.prevent="activateMember"><p>为 <strong>{{matchedName}}</strong> 设置密码</p><label>密码（12至128字符）<input v-model="activation.password" type="password" autocomplete="new-password" required minlength="12" maxlength="128" /></label><label>确认密码<input v-model="activation.confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128" /></label><button :disabled="busy">确认并完成激活</button><button type="button" class="secondary" @click="restartActivation">重新匹配</button></form>
      </template>
      <template v-else>
        <h2>{{loginMode==='admin'?'管理员登录':loginMode==='legacy'?'历史账号兼容登录':'成员登录'}}</h2><p class="muted">{{loginMode==='admin'?'仅限原独立初始化管理员，仍使用管理员用户名。':loginMode==='legacy'?'仅限升级前已激活且尚未补学号的原账号。管理员绑定学号后此入口对该账号永久退出，请改用学号登录。':'使用学号与密码，保留学号前导零。忘记密码请联系管理员核实重置。'}}</p>
        <form @submit.prevent="signIn">
          <label v-if="loginMode==='admin'">管理员用户名<input v-model="loginForm.username" autocomplete="username" required minlength="3" maxlength="40" /></label>
          <label v-else-if="loginMode==='legacy'">原完整手机号<input v-model="loginForm.phone" type="tel" autocomplete="username" required maxlength="20" /></label>
          <label v-else>学号<input v-model="loginForm.student_id" autocomplete="username" required maxlength="40" /></label>
          <label>密码<input v-model="loginForm.password" type="password" autocomplete="current-password" required maxlength="128" /></label>
          <button :disabled="busy">{{busy?'正在登录…':'登录'}}</button>
        </form>
      </template>
      <button class="secondary" :disabled="busy" @click="boot">重新连接</button>
    </section>
    <template v-else>
      <div v-if="!embedded" class="toolbar"><span>{{user.display_name}} <span class="muted">{{user.is_admin?'管理员':'中心成员'}}</span></span><button class="secondary" :disabled="busy" @click="signOut">退出登录</button></div>
      <section v-if="user.must_change_password" class="narrow">
        <h2>修改临时密码</h2><p class="muted">管理员重置后的临时密码必须修改，修改后需重新登录。</p>
        <form @submit.prevent="changePassword">
          <label>临时密码<input v-model="passwordForm.current_password" type="password" autocomplete="current-password" required maxlength="128" /></label>
          <label>新密码（12至128字符）<input v-model="passwordForm.password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required /></label>
          <label>确认新密码<input v-model="passwordForm.confirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required /></label>
          <button :disabled="busy">修改密码并退出旧会话</button>
        </form>
      </section>
      <template v-else>
        <nav class="management-nav" aria-label="工作空间"><button :class="{active:tab==='campaigns'}" @click="campaignDesk">征集</button><button v-if="user.is_admin||reviewCampaigns.length" :class="{active:tab==='reviews'||(tab==='works'&&worksMode==='review')}" @click="startWorks('review')">投稿审核</button><button :class="{active:tab==='works'&&worksMode==='mine'}" @click="startWorks('mine')">我的作品</button><button :class="{active:tab==='community'&&communityMode==='participations'}" @click="community('participations')">参与项目</button><button :class="{active:tab==='community'&&communityMode==='manage'}" @click="community('manage')">项目管理</button><button v-if="user.is_admin" :class="{active:tab==='members'}" @click="tab='members'">成员管理</button><button :class="{active:tab==='password'}" @click="tab='password'">密码与联系资料</button></nav>

        <WorksPanel v-if="tab==='works'" :key="worksKey" :request="api" :csrf="csrf" :campaigns="campaigns" :author-id="user.id" :mode="worksMode" :campaign-id="worksCampaign||undefined" @dirty="worksDirty=$event" @project="community('manage',$event)" @create-project="community('create','',$event)" />
        <CommunityPanel v-if="tab==='community'" :key="communityKey" :request="api" :mode="communityMode" :campaigns="campaigns" :project-id="communityProject||undefined" :create-topic="communityTopic||undefined" @dirty="worksDirty=$event" />
        <template v-if="tab==='campaigns'">
          <div class="toolbar"><h2>征集工作台</h2><button v-if="user.is_admin" :disabled="busy" @click="createDraft">新建草稿</button></div>
          <div class="workspace campaign-desk">
            <div class="cards"><p v-if="!campaigns.length" class="muted">暂无可见征集。发布后的征集会出现在这里。</p>
              <button v-for="c in campaigns" :key="c.id" class="card" :class="{chosen:selected?.id===c.id}" @click="open(c)"><span class="badge">{{statuses[c.status]}}</span><h3>{{c.title}}</h3><p class="muted">截止 {{shanghai(c.deadline)}}（上海）</p><span v-if="c.can_manage" class="muted">你可管理此征集</span></button>
            </div>
            <section v-if="selected || editing" class="detail">
              <template v-if="editing">
                <h2>{{selected?'编辑草稿':'新建征集草稿'}}</h2>
                <form @submit.prevent="saveDraft">
                  <label>标题<input v-model="draft.title" required maxlength="160" /></label>
                  <label>征集说明<textarea v-model="draft.description" required maxlength="12000" rows="7"></textarea></label>
                  <label>截止时间（Asia/Shanghai）<input v-model="draft.deadline" type="datetime-local" required /></label>
                  <button :disabled="busy">保存草稿</button>
                  <button v-if="selected" type="button" class="secondary" @click="editing=false">取消编辑</button>
                </form>
              </template>
              <template v-else-if="selected">
                <span class="badge">{{statuses[selected.status]}}</span><h2>{{selected.title}}</h2><p class="muted">截止 {{shanghai(selected.deadline)}}（上海时间）</p><p class="description">{{selected.description}}</p><div class="actions"><button v-if="selected.status==='open'" :disabled="busy" @click="startWorks('mine',selected.id)">向此征集投稿</button><button v-if="selected.can_manage" class="secondary" :disabled="busy" @click="startWorks('review',selected.id)">投稿与审核</button></div>
                <div v-if="selected.can_manage" class="actions">
                  <button v-if="user.is_admin" class="secondary" :disabled="busy" @click="campaignEditor?.open(selected.id)">编辑名称与简介</button><button v-if="selected.status==='draft'" class="secondary" :disabled="busy" @click="editing=true">编辑草稿</button>
                  <button v-if="selected.status==='draft'" :disabled="busy" @click="transition('publish')">发布征集</button>
                  <button v-if="selected.status==='open'" :disabled="busy" @click="transition('close')">提前截止</button>
                  <button v-if="selected.status==='closed'" :disabled="busy" @click="transition('archive')">归档征集</button>
                </div>

              </template>
            </section>
            <section v-else class="empty"><h2>从一份征集开始</h2><p class="muted">选择征集查看详情。普通成员只能浏览已发布、未归档的征集。</p></section>
            <aside v-if="user.is_admin&&selected&&!editing" class="campaign-permissions"><span class="desk-kicker">CAMPAIGN TEAM</span>                <form class="assignment" @submit.prevent="saveManagers"><h3>指定征集负责人</h3><p class="muted">授权只针对当前征集。负责人可编辑草稿、发布、截止和归档。已停用负责人需取消勾选后保存。</p><label v-for="m in allowedMembers" :key="m.id" class="check"><input v-model="assignments" type="checkbox" :value="m.id" />{{m.display_name}} · {{m.department}}{{m.is_active?'':' · 已停用'}}</label><button :disabled="busy">保存负责人授权</button></form></aside>
          </div>
        </template>
        <template v-if="tab==='members' && user.is_admin">
          <div class="member-desk"><section class="member-directory"><h2>成员管理（仅管理员可见）</h2><p class="muted">姓名不会作为覆盖依据；修改手机号保留用户ID与历史内容。“删除”只停用，不删除历史。未补学号的旧成员保留兼容登录；补学号时不创建新身份，也不能通过首次激活认领旧账号。</p><div class="member-search"><input v-model="memberQuery" placeholder="搜索姓名、学号或部门" aria-label="搜索成员"/><select v-model="memberStatus" aria-label="成员启用状态"><option value="">全部状态</option><option value="active">启用中</option><option value="disabled">已停用</option></select></div><ul class="member-list"><li v-for="m in filteredMembers" :key="m.id"><div><strong>{{m.display_name}}</strong> · {{m.department}}<p class="muted">{{m.is_admin?'独立管理员账号':m.student_id??'历史账号：待补学号'}} · {{m.phone??'未绑定手机号'}} · {{m.is_active?'启用':'停用'}} · {{m.activated?'已激活':'待激活'}}{{m.must_change_password?' · 待修改临时密码':''}}</p></div><div v-if="!m.is_admin" class="actions"><button class="secondary" :disabled="busy" @click="beginEdit(m)">编辑</button><button v-if="m.is_active" class="secondary" :disabled="busy" @click="disableMember(m)">删除（停用）</button><button v-else class="secondary" :disabled="busy" @click="setActive(m)">启用</button><button v-if="m.activated" class="secondary" @click="memberTool='reset';editMember=null;resetUser=m.id;resetPassword=''">核实后重置密码</button></div></li></ul><p v-if="!filteredMembers.length" class="muted">暂无符合条件的成员。</p></section><aside class="member-tools"><div class="member-tool-tabs"><button :class="{active:memberTool==='create'}" @click="memberTool='create'">新增成员</button><button :class="{active:memberTool==='import'}" @click="memberTool='import'">批量导入</button></div><section v-if="memberTool==='create'" class="member-create"><h2>单个预置成员</h2><form class="member-form" @submit.prevent="createMember"><label>姓名<input v-model="newMember.display_name" maxlength="80" required /></label><label>学号（文本）<input v-model="newMember.student_id" maxlength="40" required /></label><label>完整手机号<input v-model="newMember.phone" type="tel" autocomplete="off" required maxlength="20" /></label><label>部门<input v-model="newMember.department" maxlength="80" required /></label><button :disabled="busy">创建待激活账号</button></form></section><RosterImport v-if="memberTool==='import'" :request="api" @imported="refreshData"/><section v-if="memberTool==='edit'||memberTool==='reset'" class="member-editor">
            <form v-if="editMember" class="assignment" @submit.prevent="saveMember"><h3>编辑成员资料</h3><label>姓名<input v-model="editMember.display_name" maxlength="80" required /></label><label>学号（保留前导零；留空不修改历史账号）<input v-model="editMember.student_id" maxlength="40" /></label><label>完整手机号<input v-model="editMember.phone" type="tel" maxlength="20" required /></label><label>部门<input v-model="editMember.department" maxlength="80" required /></label><button :disabled="busy">保存并撤销旧会话</button><button type="button" class="secondary" @click="editMember=null">取消</button></form>
            <form v-if="resetUser" class="assignment" @submit.prevent="resetMember"><h3>重置 {{members.find(m=>m.id===resetUser)?.display_name}} 的密码</h3><p class="muted">请先通过线下渠道核实身份。提交后撤销全部旧会话，临时密码首次使用强制修改；首次激活入口不能重置密码。</p><label>新的临时密码<input v-model="resetPassword" type="password" autocomplete="new-password" required minlength="12" maxlength="128" /></label><button :disabled="busy">已核实，确认重置</button><button type="button" class="secondary" @click="resetUser='';resetPassword=''">取消</button></form>
          </section></aside></div>
        </template>
        <div v-if="tab==='password'" class="account-desk">        <ContactSettings :request="api" :csrf="csrf" :user-id="user.id"/>
        <section class="narrow"><h2>修改密码</h2><form @submit.prevent="changePassword"><label>当前密码<input v-model="passwordForm.current_password" type="password" autocomplete="current-password" required maxlength="128" /></label><label>新密码（12至128字符）<input v-model="passwordForm.password" type="password" autocomplete="new-password" required minlength="12" maxlength="128" /></label><label>确认新密码<input v-model="passwordForm.confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128" /></label><button :disabled="busy">修改密码并退出旧会话</button></form></section>
</div>
      </template>
    </template>
    <footer v-if="!embedded">新媒体中心 · 时间以 Asia/Shanghai 显示</footer>
  <CampaignEditor ref="campaignEditor" :request="api" @dirty="worksDirty=$event" @saved="campaignSaved"/></main>
</template>

<style src="./business-base.css"></style>
