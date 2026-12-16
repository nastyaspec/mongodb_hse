const inputs={
 1:{student:'S001'},2:{student:'S001',course:'C01'},3:{student:'S001',course:'C06'},4:{student:'S003'},
 5:{student:'S003',course:'C01'},6:{student:'S001'},7:{student:'S001'},
 8:{teacher:'T001',course:'C01',group:'DE-26-1'},9:{teacher:'T006',course:'C06',element:2},
 10:{version:5,element:4,score:2,at:'2026-10-26T10:15:00+03:00'},
 11:{version:6,element:4,score:6,at:'2026-10-27T11:00:00+03:00',reason:'Повторная проверка решения',approval_ref:'УО-17'},
 12:{version:6,number:1,scores:[7],examiners:['T001'],at:'2027-01-15T12:00:00+03:00'},
 13:{teacher:'T001',course:'C01'},14:{},15:{scope:'all',level:'group',split:true},
 16:{scope:'all',minimum:2},17:{scope:'all',limit:20,min_rows:1},18:{scope:'all'},19:{scope:'all',halves:[1,2]},
 20:{scope:'all',halves:[1,2]},21:{version:5,expected:{score:3},at:'2026-10-26T11:00:00+03:00'},22:{scope:'all'}
}
const writes=[10,11,12,21]
function defaults(q){
 return {program:'DE',year:'2026/2027',study_year:1,half:1,...(writes.includes(q)?{student:'S001',course:'C01',teacher:'T001'}:{}),...inputs[q]}
}
function optionsDemo(p){
 return scratch(n=>{
  const {u}=context(p),before=Q[7](p,n)
  const choose=option=>{
   need(Q[7](p,n).some(x=>x.offering.equals(option.offering)),'block filled')
   const f=lookupOne('course_offerings',{_id:option.offering})
   return base[n].insertOne({student_id:u._id,offering_id:f._id,enrolled_at:new Date('2026-09-01T05:00Z'),
    results:f.controls.map(c=>({control_id:c.control_id,state:'planned'})),status:'active',version:1,retakes:[],corrections:[]})
  }
  const saved=choose(before[0]),after=Q[7](p,n),repeat=attempt(()=>choose(before[0])),other=attempt(()=>choose(before[1]))
  return {before,saved,after,repeat,other,count:base[n].countDocuments({})}
 })
}
function noAttempts(p){
 return scratch(n=>{
  const e=lookupOne('enrollments',{status:'debt'})
  e.version-=e.retakes.length;e.retakes=[];e.current=e.initial
  base[n].insertOne(e)
  return Q[18]({...p,scope:'all',course:null},n)
 })
}
function execute(q,p){
 for(const [k,v] of Object.entries(p)){
  if(['scores','examiners'].includes(k))need(Array.isArray(v)&&v.every(x=>['string','number'].includes(typeof x)),k)
  else if(k==='expected')need(v&&typeof v==='object',k)
  else if(k==='halves')need(Array.isArray(v)&&v.length&&v.every(x=>[1,2].includes(x)),k)
  else if(['half','element','minimum','limit','min_rows','version','study_year','number'].includes(k))need(Number.isInteger(v)&&v>0,k)
  else if(k==='split')need(typeof v==='boolean',k)
  else if(k==='score')need(validScore(v),k)
  else need(typeof v==='string'&&v.length>0&&!v.startsWith('$'),k)
 }
 if(p.scope)need(['all','program'].includes(p.scope),'scope')
 if(p.level)need(['all','program','group'].includes(p.level),'level')
 if(p.from||p.to)need((!p.from||Number.isFinite(+new Date(p.from)))&&(!p.to||Number.isFinite(+new Date(p.to)))&&(!p.from||!p.to||new Date(p.from)<new Date(p.to)),'interval')
 const rows=writes.includes(q)?writeDemo(q,p):Q[q](p)
 return {parameters:p,count:rows.length,rows}
}
