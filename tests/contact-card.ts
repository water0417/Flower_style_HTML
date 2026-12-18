// Vite-only component fixture, not an application build entry or real member data.
import {createApp,h} from 'vue'
import ContactCard from '../src/ContactCard.vue'
createApp({render:()=>h('main',{style:'max-width:360px;padding:20px;margin:auto'},[
 h('h1','联系人组件测试'),h('p','以下均为合成资料'),
 h(ContactCard,{contact:{user_id:'fixture',name:'测试联系人',wechat:'synthetic_contact',avatar_url:null}}),
 h('button',{type:'button'},'卡片外按钮'),h(ContactCard,{contact:null}),
 h(ContactCard,{contact:{user_id:'missing',name:'未完善资料',wechat:'',avatar_url:null}})
])}).mount('#app')
