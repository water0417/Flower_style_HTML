import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const compile=path=>ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const data=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64')
const code=compile('../src/platform.ts').replace("from 'vue'",`from '${import.meta.resolve('vue')}'`).replace("from './http'",`from '${data(compile('../src/http.ts'))}'`)
const p=await import(data(code))
const original=globalThis.fetch
const reply=(status,body)=>new Response(status===204?null:JSON.stringify(body),{status})
const account={id:'synthetic-member',display_name:'合成成员',must_change_password:false}
test('mutation keys stay stable across retries and change with versions',()=>{const keys=new p.CommandKeys();const a=keys.key('submit',{id:'a',version:1});assert.equal(a,keys.key('submit',{id:'a',version:1}));assert.notEqual(a,keys.key('submit',{id:'a',version:2}));assert.notEqual(a,keys.key('withdraw',{id:'a',version:1}))})
test('system covers consistently reference an existing family',()=>{for(const id of ['a','b','topic-123','']){assert.equal(p.stableCover(id),p.stableCover(id));assert.ok(['people','image','daily','sound'].includes(p.stableCover(id)))}})
test('late bootstrap cannot restore an account after logout',async()=>{let release;globalThis.fetch=async url=>url==='/api/auth/me'?new Promise(resolve=>release=resolve):reply(url==='/api/auth/logout'?204:200,{csrf_token:'token'});try{const boot=p.bootSession();while(!release)await new Promise(resolve=>setImmediate(resolve));await p.logout();release(reply(200,account));await boot;assert.equal(p.user.value,null);assert.equal(p.csrf.value,'')}finally{globalThis.fetch=original}})
test('old unauthorized response cannot clear a newer login',async()=>{let release;globalThis.fetch=async url=>url==='/api/slow'?new Promise(resolve=>release=resolve):reply(200,url==='/api/auth/login'?{user:account,csrf_token:'signed-in'}:{csrf_token:'fresh'});try{const old=p.api('/slow').catch(e=>e);await p.login('member','synthetic','test-only');release(reply(401,{detail:'旧会话过期'}));await old;assert.equal(p.user.value.id,account.id);assert.equal(p.csrf.value,'signed-in')}finally{globalThis.fetch=original}})
test('current session expiry clears authentication',async()=>{globalThis.fetch=async()=>reply(401,{detail:'请重新登录'});try{await assert.rejects(()=>p.api('/topics/mine'),/请重新登录/);assert.equal(p.user.value,null);assert.equal(p.authenticated.value,false)}finally{globalThis.fetch=original}})
