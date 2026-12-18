import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const source=readFileSync(new URL('../src/csv.ts',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
const {parseRosterCsv}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const phone='1'+'99'+'0'.repeat(8)
test('BOM, CRLF and complete text phone',()=>{
 const rows=parseRosterCsv('\uFEFF姓名,学号,手机号,部门\r\n测试成员,000123,'+phone+',测试部门\r\n')
 assert.equal(rows[0].student_id,'000123');assert.equal(rows.length,1);assert.equal(rows[0].phone,phone);assert.equal(typeof rows[0].phone,'string')
})
test('quoted cells, escaped quote and embedded newline',()=>{
 const rows=parseRosterCsv('姓名,学号,完整手机号,部门\n"测试,成员",000123,'+phone+',"部门""一\n二"')
 assert.equal(rows[0].display_name,'测试,成员');assert.equal(rows[0].department,'部门"一\n二')
})
test('reject malformed headers, cell count and quotes',()=>{
 for(const text of ['手机号,姓名,部门\na,b,c','姓名,学号,手机号,部门\na,b','姓名,学号,手机号,部门\n"a,b,c','姓名,学号,手机号,部门\n"a"x,b,c'])assert.throws(()=>parseRosterCsv(text))
})
test('reject empty and over-limit batches',()=>{
 assert.throws(()=>parseRosterCsv('姓名,学号,手机号,部门\n'))
 assert.throws(()=>parseRosterCsv('姓名,学号,手机号,部门\n'+Array(501).fill('测试,000123,'+phone+',部门').join('\n')))
})
test('spreadsheet-like values are plain text',()=>{
 const rows=parseRosterCsv('姓名,学号,手机号,部门\n=1+1,000123,'+phone+',部门')
 assert.equal(rows[0].display_name,'=1+1')
})
