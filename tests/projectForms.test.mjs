import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const source=readFileSync(new URL('../src/projectForms.ts',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
const {sameConfig,reconcileConfig}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
test('membership mutation preserves unsaved capacity and recruitment changes',()=>{
 const baseline={capacity:5,recruitment_open:true},draft={capacity:7,recruitment_open:false}
 const result=reconcileConfig(draft,baseline,{capacity:5,recruitment_open:true},false)
 assert.deepEqual(result,draft);assert.equal(sameConfig(result,baseline),false)
})
test('clean configuration reflects received server state',()=>{
 const baseline={capacity:5,recruitment_open:true}
 assert.deepEqual(reconcileConfig({...baseline},baseline,{capacity:6,recruitment_open:false},false),{capacity:6,recruitment_open:false})
})
test('explicit configuration save replaces draft and does not mutate input objects',()=>{
 const baseline={capacity:5,recruitment_open:true},draft={capacity:7,recruitment_open:false},server={...draft}
 const result=reconcileConfig(draft,baseline,server,true)
 assert.deepEqual(result,server);result.capacity=9;assert.equal(draft.capacity,7);assert.equal(server.capacity,7)
})
