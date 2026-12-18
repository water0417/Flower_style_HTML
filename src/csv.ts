export type RosterRow = {display_name:string;student_id:string;phone:string;department:string}

// RFC4180-style quoted cells, escaped quotes, CRLF and UTF-8 BOM. No spreadsheet evaluation.
export function parseRosterCsv(text:string):RosterRow[] {
  const records:string[][]=[]
  let row:string[]=[], cell='', quoted=false, closed=false
  text=text.replace(/^\uFEFF/,'')
  function endCell(){row.push(cell);cell='';closed=false}
  function endRow(){endCell();if(row.some(v=>v.trim()))records.push(row);row=[]}
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
    if(c==='"'){if(cell || closed)throw new Error('CSV引号格式错误');quoted=true}
    else if(c===',')endCell()
    else if(c==='\n' || c==='\r'){endRow();if(c==='\r'&&text[i+1]==='\n')i++}
    else {if(closed)throw new Error('CSV引号后只允许分隔符');cell+=c}
  }
  if(quoted)throw new Error('CSV引号未闭合')
  if(cell || row.length || closed)endRow()
  const header=records.shift()?.map(v=>v.trim())
  if(!header || header.length!==4 || header[0]!=='姓名' || header[1]!=='学号' || !['手机号','完整手机号'].includes(header[2]) || header[3]!=='部门')throw new Error('CSV表头须为：姓名,学号,手机号,部门（按此顺序）')
  if(!records.length || records.length>500)throw new Error('每批需为1至500行成员')
  if(records.some(r=>r.length!==4))throw new Error('每行必须恰好包含姓名、学号、手机号、部门四列')
  return records.map(r=>({display_name:r[0].trim(),student_id:r[1].trim(),phone:r[2].trim(),department:r[3].trim()}))
}
