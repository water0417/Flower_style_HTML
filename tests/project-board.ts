// Browser-only synthetic fixture. Not an application entry, auth bypass or real API.
import {createApp,h,ref} from 'vue'
import ProjectBoard from '../src/ProjectBoard.vue'
type Item={id:string;kind:string;title:string;description:string;version:number;collection_id:string|null;campaign_title:string;project:any}
const cards:Item[]=[['one','开学第一课'],['two','新生校园地图'],['three','百团大战观察']].map(([id,title])=>({id,kind:'card',title,description:'这是一张合成项目卡片，用于验证合集交互。',version:1,collection_id:null,campaign_title:'新生季征集',project:{id:'project-'+id,capacity:5,member_count:0,recruitment_open:false}}))
let collections:any[]=[]
const last=ref('尚未修改'),opened=ref('')
async function request(path:string,method='GET',body?:any):Promise<any>{
 const u=new URL('http://fixture'+path),cid=u.searchParams.get('collection_id')
 if(path==='/campaigns')return [{id:'campaign',title:'新生季征集'}]
 if(u.pathname==='/project-board'){
  let items:any[]=cid?cards.filter(c=>c.collection_id===cid):[...collections.map(c=>({...c,count:cards.filter(x=>x.collection_id===c.id).length})),...cards.filter(c=>!c.collection_id)]
  const q=u.searchParams.get('q')||'';items=items.filter(i=>i.title.includes(q));return structuredClone({items,total:items.length,can_manage:true,collection:collections.find(c=>c.id===cid)||null})
 }
 if(method==='GET'&&u.pathname==='/admin/project-collections')return structuredClone({items:collections,total:collections.length})
 last.value='已调用 '+method+' '+u.pathname
 if(path==='/admin/project-collections/group'){
  const c={id:crypto.randomUUID(),kind:'collection',title:body.title,description:'',version:1};collections.push(c)
  for(const x of cards.filter(x=>[body.source_id,body.target_id].includes(x.id))){x.collection_id=c.id;x.version++}
  return {collection_id:c.id}
 }
 if(path==='/admin/project-collections'&&method==='POST'){const c={id:crypto.randomUUID(),kind:'collection',title:body.title,description:body.description,version:1};collections.push(c);return c}
 if(path==='/admin/project-cards'){const c={id:crypto.randomUUID(),kind:'card',title:body.title,description:body.description,version:1,collection_id:body.collection_id||null,campaign_title:'新生季征集',project:{id:crypto.randomUUID(),capacity:body.capacity,member_count:0,recruitment_open:false}};cards.push(c);return c}
 if(u.pathname.endsWith('/move')){const c=cards.find(c=>u.pathname.includes(c.id))!;c.collection_id=body.collection_id;c.version++;return c}
 if(u.pathname.endsWith('/dissolve')){const c=collections.find(c=>u.pathname.includes(c.id));for(const x of cards.filter(x=>x.collection_id===c.id))x.collection_id=null;collections=collections.filter(x=>x.id!==c.id);return {status:'ok'}}
 if(method==='PUT'){const c=collections.find(c=>u.pathname.includes(c.id));Object.assign(c,body);c.version++;return c}
 throw new Error('Fixture route not implemented')
}
createApp({render:()=>h('main',{style:'max-width:1100px;margin:24px auto;padding:20px;background:#f8faf2;color:#607451;font-family:system-ui;border-radius:22px'},[
 h('h1',{style:'font-weight:400;font-size:28px'},'新生季 · 项目合集'),h('p','交互验收夹具：全部为合成数据，不连接真实账号或数据库。'),
 h(ProjectBoard,{scope:'square',request,onOpen:(id:string)=>opened.value=id}),h('p',{role:'status'},last.value),h('p',opened.value?'已打开卡片 '+opened.value:'')
])}).mount('#app')
