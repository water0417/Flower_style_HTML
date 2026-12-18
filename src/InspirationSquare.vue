<script setup lang="ts">import {nextTick,onBeforeUnmount,onMounted,ref} from 'vue'
import Icon from './PreviewIcon.vue'
import ContactCard from './ContactCard.vue'
import ProjectBoard from './ProjectBoard.vue'
const emit=defineEmits<{dirty:[boolean];manage:[projectId:string]}>()
import {api,stableCover,type Project,type SquareTopic} from './platform'
import './inspiration-square.css'
const query=ref(''),campaign=ref(''),recruitment=ref(''),error=ref(''),busy=ref(false)
const campaigns=ref<{id:string;title:string}[]>([])
type Card={id:string;title:string;summary:string;type:string;category:string;campaign:string;author:string;leader:string;status:string;count:number;capacity:number;source:SquareTopic}
const selected=ref<Card|null>(null),project=ref<Project|null>(null)
function card(t:SquareTopic):Card{const type=t.cover?.system_key||stableCover(t.id);return {id:t.id,title:t.title,summary:t.description,type,category:'NEW MEDIA / 灵感选题',campaign:t.campaign_title,author:t.author_name,leader:t.project?.leader_name||'',status:t.project?.phase==='active'?'active':t.project?.completed?'completed':!t.project?'none':t.project.recruitment_open?'open':'closed',count:t.project?.member_count||0,capacity:t.project?.capacity||0,source:t}}
const labels:Record<string,string>={active:'进行中',completed:'已完成',open:'招募中',closed:'筹备中',none:'筹备中'}
let returnFocus:HTMLElement|null=null
const dialog=ref<HTMLDialogElement|null>(null),applying=ref(false),role=ref(''),statement=ref(''),message=ref(''),detailError=ref('')
onMounted(async()=>{try{campaigns.value=await api('/square-campaigns')}catch(e){error.value=e instanceof Error?e.message:'无法读取筛选项'}})
onBeforeUnmount(()=>{dialog.value?.close();window.removeEventListener('beforeunload',unload)})
function unload(e:BeforeUnloadEvent){if(busy.value||(dialog.value?.open&&(role.value||statement.value))){e.preventDefault();e.returnValue=''}}
window.addEventListener('beforeunload',unload)
async function boardOpen(id:string){if(busy.value)return;returnFocus=document.activeElement as HTMLElement;busy.value=true;error.value='';message.value='';detailError.value='';try{const t=await api<SquareTopic>('/square/'+id);project.value=t.project?await api<Project>('/projects/'+t.project.id):null;selected.value=card(t);applying.value=false;role.value='';statement.value='';await nextTick();dialog.value?.showModal()}catch(e){error.value=e instanceof Error?e.message:'无法打开此选题，请刷新'}finally{busy.value=false}}
function close(){if(busy.value)return;if((role.value||statement.value)&&!confirm('申请说明尚未提交，确定关闭吗？'))return;dialog.value?.close()}
function manageProject(){if(!project.value)return;dialog.value?.close();emit('manage',project.value.id)}
function reset(){query.value='';campaign.value='';recruitment.value=''}
</script>

<template>
<section class="square-page" aria-labelledby="square-heading">
 <header class="square-heading"><div><span class="square-eyebrow">THE CAMPUS JOURNAL / 灵感广场</span><h2 id="square-heading">让一个想法，遇见另一种可能。</h2></div><div id="square-actions" class="square-header-actions" aria-label="广场操作"></div></header>
 <div class="square-filters"><label class="square-search"><Icon name="compass"/><input v-model="query" placeholder="寻找一个打动你的选题" aria-label="搜索选题标题"/></label><label><span>所属征集</span><select v-model="campaign" aria-label="所属征集"><option value="">全部征集</option><option v-for="c in campaigns" :key="c.id" :value="c.id">{{c.title}}</option></select></label><label><span>招募状态</span></label><button v-if="query||campaign||recruitment" @click="reset" class="square-reset">重置</button></div>
 <p v-if="error" class="form-error" role="alert">{{error}}</p>
 <ProjectBoard :request="api" scope="square" :query="query" :campaign-id="campaign" :recruitment="recruitment" @open="boardOpen" @dirty="emit('dirty',$event)"/>
</section>
<dialog ref="dialog" class="square-detail" aria-labelledby="square-detail-title" @cancel.prevent="close" @click="e=>{if(e.target===dialog)close()}" @close="returnFocus?.focus()">
 <template v-if="selected"><header class="square-detail-header"><span>{{selected.category}} · 公开入选选题</span><button aria-label="关闭选题详情" @click="close"><Icon name="close"/></button></header><div class="square-detail-scroll"><div class="square-detail-grid"><article><div class="detail-cover"><img :src="selected.source.cover?.download_url||`/preview/square/${selected.type}.png`" alt="选题系统装饰封面"/></div><span class="square-eyebrow">{{selected.campaign}}</span><h2 id="square-detail-title">{{selected.title}}</h2><p class="detail-byline">选题作者 · {{selected.author}} <span>中心内公开</span></p><p class="detail-lead" style="white-space:pre-wrap;overflow-wrap:anywhere">{{selected.source.description}}</p><h3>参考材料</h3><a v-if="selected.source.reference_url" class="article-link-button" :href="selected.source.reference_url" target="_blank" rel="noopener noreferrer">{{selected.status==='completed'?'阅读公众号原文':'参考链接'}} ↗</a><div v-for="a in selected.source.attachments" :key="a.id" class="detail-materials"><Icon name="paper"/><a :href="a.download_url" target="_blank" rel="noopener noreferrer">{{a.name}} ↗</a></div><div v-if="!selected.source.attachments.length" class="detail-materials"><Icon name="paper"/><span>暂无参考附件。</span></div><p v-if="!selected.source.cover?.download_url" class="detail-preview-note">系统装饰封面不代表真实拍摄地点。正文和附件仅供有效中心成员查看。</p></article><aside class="recruit-panel"><span class="square-eyebrow">CREATE TOGETHER</span><h3 v-if="selected.status==='active'">正在创作，<br/>让想法发生。</h3><h3 v-else-if="selected.status==='completed'">已完成，<br/>故事仍在继续。</h3><h3 v-else>让我们，<br/>一起把它实现。</h3><span class="recruit-state" :class="selected.status">{{labels[selected.status]}}</span><template v-if="selected.status==='open'||selected.status==='closed'"><div class="recruit-numbers"><strong>{{selected.count}}<small> / {{selected.capacity}}</small></strong><span>正式成员</span></div><div class="recruit-meter"><span :style="{width:(selected.count/selected.capacity*100)+'%'}"></span></div><p class="leader-line">项目负责人 <b>{{selected.leader}}</b></p><p v-if="selected.status==='open'" class="recruit-note">请微信联系负责人，由负责人确认后加入团队。</p><p v-else class="recruit-note">项目正在筹备，暂不开放招募。</p></template><p v-else-if="selected.status==='none'" class="recruit-note">这份选题尚未建立招募。先读一读，也许会给你的创作带来新的启发。</p>
 <p v-if="project?.is_member" class="application-pending">你已正式参与此项目，可在“我的协作”查看。</p><p v-if="project?.my_application?.status==='pending'" class="application-pending">站内报名已暂停，请联系负责人。历史申请保留。</p><p v-if="selected.status==='open'" class="recruit-note">请微信联系负责人报名</p><p v-if="selected.status==='completed'" class="recruit-note">项目已完成并发布，欢迎阅读原文。</p><p v-if="selected.status==='active'" class="recruit-note">项目正在制作中，暂不开放招募。</p><ContactCard v-if="project&&selected.status==='open'" :contact="project.contact"/><button v-if="project?.can_manage" class="square-apply-button" type="button" @click="manageProject">管理这个项目 ↗</button><p v-if="detailError" class="form-error" role="alert">{{detailError}}</p><p v-if="message" class="square-feedback" role="status">{{message}}</p><span class="recruit-footnote">每一种视角，都有它的位置。<Icon name="flower"/></span></aside></div></div></template>
</dialog>
</template>




