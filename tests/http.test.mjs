import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const source=readFileSync(new URL('../src/http.ts',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
const {requestJson}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const original=globalThis.fetch
const response=(status,body)=>new Response(status===204?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}})
function context(){let token='old';let expired=0;return {csrf:()=>token,setCsrf:t=>{token=t},unauthenticated:()=>{expired++},expired:()=>expired}}
test('multi-tab CSRF refresh retries once with identical idempotency body',async()=>{
 const c=context(),calls=[]
 globalThis.fetch=async(url,options={})=>{calls.push({url,options});return calls.length===1?response(403,{detail:'CSRF 校验失败，请刷新页面'}):calls.length===2?response(200,{csrf_token:'new'}):response(200,{status:'pending'})}
 try{assert.equal((await requestJson('/topics/id/submit','POST',{version:1,request_id:'same-key'},c)).status,'pending');assert.equal(calls.length,3);assert.equal(calls[0].options.body,calls[2].options.body);assert.equal(calls[2].options.headers['X-CSRF-Token'],'new')}finally{globalThis.fetch=original}
})
test('permission denial never refreshes or retries',async()=>{
 let calls=0;globalThis.fetch=async()=>{calls++;return response(403,{detail:'未获授权'})}
 try{await assert.rejects(()=>requestJson('/topics/id','PUT',{},context()),/未获授权/);assert.equal(calls,1)}finally{globalThis.fetch=original}
})
test('a second CSRF failure stops without an infinite loop',async()=>{
 let calls=0;globalThis.fetch=async url=>{calls++;return url==='/api/auth/csrf'?response(200,{csrf_token:'new'}):response(403,{detail:'CSRF 校验失败'})}
 try{await assert.rejects(()=>requestJson('/topics','POST',{},context()),/CSRF/);assert.equal(calls,3)}finally{globalThis.fetch=original}
})
test('401 clears auth and 204 is a successful empty response',async()=>{
 const c=context();globalThis.fetch=async()=>response(401,{detail:'登录失效'})
 try{await assert.rejects(()=>requestJson('/topics/mine','GET',undefined,c));assert.equal(c.expired(),1);globalThis.fetch=async()=>response(204);assert.equal(await requestJson('/auth/logout','POST',undefined,c),null)}finally{globalThis.fetch=original}
})
