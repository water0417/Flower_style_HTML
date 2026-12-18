import { computed, ref } from 'vue'
import { requestJson } from './http'
export type User={id:string;display_name:string;student_id:string|null;department:string;is_admin:boolean;must_change_password:boolean}
export type Campaign={id:string;title:string;description:string;deadline:string;status:string;can_manage:boolean}
export type Attachment={id:string;name:string;size:number;download_url:string}
export type Topic={id:string;campaign_id:string;campaign_title:string;title:string;description:string;reference_url:string|null;willing:boolean;status:string;published:boolean;version:number;can_edit:boolean;can_withdraw:boolean;attachments:Attachment[];reviews:{outcome:string;feedback:string;created_at:string}[];created_at:string;submitted_at:string|null}
export type Contact={user_id:string;name:string;wechat:string;avatar_url:string|null}
export type Project={phase?:string;completed?:boolean;contact?:Contact|null;id:string;title:string;capacity:number;member_count:number;recruitment_open:boolean;leader_name:string;version:number;can_manage:boolean;my_application?:{status:string;role:string;statement:string}|null;is_member?:boolean}
export type SquareTopic={id:string;campaign_id:string;campaign_title:string;title:string;description:string;author_name:string;reference_url:string|null;attachments:Attachment[];project:Project|null;cover?:{system_key?:string;download_url?:string}|null}
export const user=ref<User|null>(null),csrf=ref(''),sessionReady=ref(false),sessionError=ref(''),sessionLoading=ref(false)
export const authenticated=computed(()=>!!user.value&&!user.value.must_change_password)
export const loginRequested=ref(false),localTest=ref(false)
let waiting:((ok:boolean)=>void)[]=[]
export async function ensureSignedIn(){if(!sessionReady.value)await bootSession();if(authenticated.value)return true;loginRequested.value=true;return new Promise<boolean>(resolve=>waiting.push(resolve))}
export function finishAuth(ok:boolean){loginRequested.value=false;waiting.splice(0).forEach(resolve=>resolve(ok))}
let bootstrap:Promise<void>|undefined
let sessionEpoch=0
export async function api<T=any>(path:string,method='GET',data?:unknown):Promise<T>{const epoch=sessionEpoch;const result=await requestJson(path,method,data,{csrf:()=>csrf.value,setCsrf:t=>{if(epoch===sessionEpoch)csrf.value=t},unauthenticated:()=>{if(epoch===sessionEpoch){sessionEpoch++;user.value=null;csrf.value=''}}});if(path==='/auth/csrf'&&epoch===sessionEpoch)localTest.value=result?.local_test===true;return result}
export function bootSession(){if(bootstrap)return bootstrap;const epoch=sessionEpoch;bootstrap=(async()=>{sessionLoading.value=true;sessionError.value='';try{await api('/auth/csrf');const r=await fetch('/api/auth/me',{credentials:'same-origin',signal:AbortSignal.timeout(15000)});if(epoch!==sessionEpoch)return;if(r.status===401){user.value=null;return}if(!r.ok)throw new Error('无法读取登录状态，请稍后重试');const current=await r.json();if(epoch===sessionEpoch)user.value=current}catch(e){if(epoch===sessionEpoch)sessionError.value=e instanceof Error?e.message:'连接失败'}finally{sessionLoading.value=false;sessionReady.value=true}})().finally(()=>bootstrap=undefined);return bootstrap}
export async function login(mode:string,identity:string,password:string){const epoch=++sessionEpoch;await api('/auth/csrf');const result=await api(mode==='leader'?'/auth/leader-login':mode==='admin'?'/auth/admin-login':mode==='legacy'?'/auth/legacy-login':'/auth/login','POST',mode==='leader'?{identity,password}:mode==='admin'?{username:identity,password}:mode==='legacy'?{phone:identity,password}:{student_id:identity,password});if(epoch!==sessionEpoch)return;csrf.value=result.csrf_token;user.value=result.user;sessionError.value=''}
export async function logout(){await api('/auth/logout','POST');sessionEpoch++;user.value=null;csrf.value=''}
export async function changePassword(current_password:string,password:string){await api('/auth/password','POST',{current_password,password});sessionEpoch++;user.value=null;csrf.value=''}
export function shanghaiDate(value:string){return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))}
export const topicLabels:Record<string,string>={draft:'草稿',pending:'待审核',changes_requested:'退回修改',selected:'已入选',rejected:'未入选'}
export function stableCover(id:string){let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;return ['people','image','daily','sound'][h%4]!}
export class CommandKeys{private keys=new Map<string,string>();key(action:string,data:unknown){const fingerprint=JSON.stringify([action,data]);if(!this.keys.has(fingerprint))this.keys.set(fingerprint,crypto.randomUUID());return this.keys.get(fingerprint)!}}
