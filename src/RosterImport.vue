<script setup lang="ts">
import {ref} from 'vue'
import {parseRosterCsv,type RosterRow} from './csv'
const props=defineProps<{request:(path:string,method?:string,data?:unknown)=>Promise<any>}>()
const emit=defineEmits<{imported:[]}>()
type Preview={rows:{row:number;status:string;errors:string[];warnings:string[]}[];ready:number;errors:number}
const rows=ref<RosterRow[]>([]), preview=ref<Preview|null>(null), busy=ref(false), error=ref(''), message=ref('')
const input=ref<HTMLInputElement|null>(null)
function mask(value:string){const d=value.replace(/\D/g,'');return d.length>=7?d.slice(0,3)+'****'+d.slice(-4):'格式待检查'}
async function choose(event:Event){
  rows.value=[];preview.value=null;error.value='';message.value=''
  const file=(event.target as HTMLInputElement).files?.[0]
  if(!file)return
  try{if(file.size>2*1024*1024)throw new Error('文件不得超过2MiB');rows.value=parseRosterCsv(await file.text())}catch(e){error.value=e instanceof Error?e.message:'无法读取CSV'}
}
async function inspect(){busy.value=true;error.value='';try{preview.value=await props.request('/admin/users/import/preview','POST',{rows:rows.value})}catch(e){error.value=e instanceof Error?e.message:'预览失败'}finally{busy.value=false}}
async function commit(){if(!preview.value || preview.value.errors)return;busy.value=true;error.value='';try{const result=await props.request('/admin/users/import','POST',{rows:rows.value});rows.value=[];preview.value=null;if(input.value)input.value.value='';message.value=`已新增 ${result.created} 个待激活账号，没有覆盖已有成员。`;emit('imported')}catch(e){error.value=e instanceof Error?e.message:'导入失败';preview.value=null}finally{busy.value=false}}
</script>
<template>
  <section><h2>批量预置成员</h2><p class="muted">仅管理员可用。选择UTF-8 CSV，表头为“姓名,学号,手机号,部门”，最多500行、2MiB。学号和手机号按文本保存，保留学号前导零；同名不会覆盖账号，同学号或同手机号重复会阻止整批导入。文件只在当前浏览器内解析，不保存原始文件。</p>
    <label>名单CSV<input ref="input" type="file" accept=".csv,text/csv" :disabled="busy" @change="choose" /></label>
    <p v-if="error" class="message error" role="alert">{{error}}</p><p v-if="message" role="status">{{message}}</p>
    <button :disabled="busy || !rows.length" @click="inspect">导入预览</button>
    <template v-if="preview"><p role="status">可新增 {{preview.ready}} 行，错误 {{preview.errors}} 行。预览学号和手机号已遮盖，确认时服务端仍会重新校验。</p>
      <div class="preview-scroll"><table><thead><tr><th>数据行</th><th>姓名</th><th>学号</th><th>手机号</th><th>部门</th><th>结果</th></tr></thead><tbody><tr v-for="r in preview.rows" :key="r.row"><td>{{r.row}}</td><td>{{rows[r.row-1]?.display_name}}</td><td>{{mask(rows[r.row-1]?.student_id??'')}}</td><td>{{mask(rows[r.row-1]?.phone??'')}}</td><td>{{rows[r.row-1]?.department}}</td><td>{{r.status==='ready'?'可新增':'需修正'}}<p v-for="s in [...r.errors,...r.warnings]" :key="s">{{s}}</p></td></tr></tbody></table></div>
      <button :disabled="busy || preview.errors>0" @click="commit">确认整批导入</button>
    </template>
  </section>
</template>
<style scoped>.preview-scroll{overflow:auto;margin:20px 0;max-height:420px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;vertical-align:top;padding:12px;border-bottom:1px solid #dce5da}td p{min-width:160px;margin:4px 0;color:#85381f}th{white-space:nowrap}</style>
