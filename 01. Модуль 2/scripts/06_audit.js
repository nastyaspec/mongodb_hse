const indexById=a=>new Map(a.map(x=>[String(x._id),x]))
const lookup=(map,id)=>map.get(String(id))
const equalId=(x,y)=>String(x)===String(y)
const unique=a=>new Set(a.map(String)).size
const tally=a=>a.reduce((o,k)=>{o[k]=(o[k]||0)+1;return o},{})
const okResult=o=>o.passed??(o.score>=4)
const fullName=x=>[x.name.family,x.name.given,x.name.patronymic].filter(Boolean).join(' ')
const expectedCounts={academic_years:1,programs:3,students:120,teachers:20,courses:20,course_offerings:36,enrollments:1200}
function audit(d){
 const errors=[],checks={}
 function check(id,rule,expected,actual){
  checks[rule]=(checks[rule]||0)+1
  if(JSON.stringify(expected)!==JSON.stringify(actual))errors.push({id:String(id),rule,expected:expected??null,actual:actual??null})
 }
 const sameSet=(id,rule,a,b)=>check(id,rule,a.map(String).sort(),b.map(String).sort())
 for(const [n,count] of Object.entries(expectedCounts)){
  check(n,'count',count,d[n].length);check(n,'distinct ids',count,unique(d[n].map(x=>x._id)))
 }
 const y=d.academic_years[0],P=indexById(d.programs),T=indexById(d.teachers),U=indexById(d.students),F=indexById(d.course_offerings),C=indexById(d.courses)
 const inPeriod=(a,p)=>a>=p.start&&a<p.end
 check(y._id,'cutoff',+new Date('2027-03-01T21:00Z'),+y.cutoff)
 check('people','unique names',140,unique([...d.students,...d.teachers].map(fullName)))
 check('students','international',12,d.students.filter(x=>x.is_international).length)
 for(const p of d.programs){
  check(p._id,'calendar',String(y._id),String(p.year_id))
  check(p._id,'groups',2,p.groups.length)
  for(const g of p.groups)check(g.group_id,'class size',20,d.students.filter(u=>equalId(u.group_id,g.group_id)).length)
  sameSet(p._id,'curriculum offerings',p.plan.map(x=>x.course_id),d.course_offerings.filter(f=>equalId(f.program_id,p._id)).map(f=>f.course_id))
 }
 for(const f of d.course_offerings){
  const test=(r,a,b)=>check(f._id,r,a,b)
  test('program course year',true,!!lookup(P,f.program_id)&&!!lookup(C,f.course_id)&&equalId(f.year_id,y._id))
  test('staff',true,f.teacher_ids.every(t=>!!lookup(T,t)))
  const courseCode=lookup(C,f.course_id)
  if(courseCode){
   const code=courseCode.code
   // Независимая матрица из 03_data_dictionary. Формат код:модули:кредиты.
   const plans={
    DE:'01:1:4 02:1:5 03:2:5 04:2:5 05:12:7 06:3:7 08:3:7 19:34:12',
    DS:'01:1:4 14:1:5 03:2:5 13:12:7 02:2:5 06:3:7 05:3:7 17:34:12',
    SE:'01:1:4 07:1:5 03:2:5 15:12:7 16:2:5 18:3:7 04:3:7 20:34:12'
   }
   const program=lookup(P,f.program_id)
   const ref=words((program?plans[program.code]:'')+' 09:2:3 10:2:5 11:4:3 12:4:5').find(v=>v.startsWith(code.slice(1)+':'))
   test('course modules credits',ref||'outside plan',[code.slice(1),f.modules.join(''),f.credits].join(':'))
   test('assessment form',['C09','C11'].includes(code)?'pass_fail':['C10','C12'].includes(code)||f.modules.at(-1)===1&&code!=='C01'?'graded_credit':'exam',f.form)
  }
  test('weights',100,f.controls.reduce((s,x)=>s+x.weight,0))
  test('modules',true,f.modules.length===1||f.modules[1]===f.modules[0]+1)
  const policy=f.retake_policy.control_ids
  const chosen=f.controls.filter(x=>policy.some(t=>equalId(t,x.control_id)))
  test('reachable pass',true,chosen.length===policy.length&&chosen.reduce((s,c)=>s+c.weight,0)>=35&&f.controls.every(x=>!(x.minimum||x.final)||chosen.includes(x)))
  for(const x of f.controls){
   const m=y.modules[x.module-1]
   test('control period',true,f.modules.includes(x.module)&&inPeriod(x.due_at,x.final?m.session:m.teaching)&&(!x.final||x.module===f.modules.at(-1)))
  }
 }
 for(const u of d.students){
  const p=lookup(P,u.program_id),rows=d.enrollments.filter(e=>equalId(e.student_id,u._id))
  check(u._id,'group membership',true,!!p&&p.groups.some(g=>equalId(g.group_id,u.group_id)))
  if(!p)continue
  const fs=rows.map(e=>lookup(F,e.offering_id)).filter(Boolean)
  check(u._id,'unique courses',10,unique(fs.map(x=>x.course_id)))
  const has=x=>fs.some(f=>equalId(f.course_id,x.course_id))
  check(u._id,'mandatory',8,p.plan.filter(x=>x.kind==='required'&&has(x)).length)
  for(const b of p.blocks){
   const selected=fs.filter(f=>p.plan.some(x=>equalId(x.course_id,f.course_id)&&equalId(x.block_id,b.block_id)))
   const credits=selected.reduce((s,f)=>s+f.credits,0)
   check(u._id,'block count',b.count,selected.length)
   check(u._id,'block load',true,credits>=b.min_credits&&credits<=b.max_credits&&selected.every(f=>Math.ceil(f.modules.at(-1)/2)===b.half))
   const load=fs.filter(f=>Math.ceil(f.modules.at(-1)/2)===b.half).reduce((s,f)=>s+f.credits,0)
   check(u._id,'semester credits',26+credits,load)
  }
 }
 let due=0,total=0,graded=0
 for(const e of d.enrollments){
  const test=(r,a,b)=>check(e._id,r,a,b)
  const f=lookup(F,e.offering_id),u=lookup(U,e.student_id)
  test('enrollment references',true,!!f&&!!u&&equalId(f.program_id,u.program_id))
  if(!f||!u)continue
  const assigned=t=>f.teacher_ids.some(v=>equalId(v,t))
  const entries=new Map(e.results.map(x=>[String(x.control_id),x]))
  sameSet(e._id,'control keys',f.controls.map(x=>x.control_id),e.results.map(x=>x.control_id))
  const rows=f.controls.map(x=>lookup(entries,x.control_id))
  if(rows.some(x=>!x))continue
  const last=f.modules.at(-1)
  for(const [k,x] of rows.entries()){
   const deadline=f.controls[k].due_at
   total++;due+=Number(deadline<y.cutoff);graded+=Number(x.state==='graded')
   test('future plans',deadline>=y.cutoff,x.state==='planned')
   if(x.at)test('event bounds',true,x.at>=deadline&&x.at>=e.enrolled_at&&x.at<y.cutoff&&assigned(x.teacher_id))
  }
  const complete=rows.every(x=>['graded','unexcused'].includes(x.state))
  test('completion',last<=2,complete)
  test('approval',complete,!!e.initial&&!!e.current)
  test('calculation presence',complete,!!e.calculated)
  test('version',1+rows.filter(x=>x.at).length+Number(complete)+e.corrections.length+e.retakes.length,e.version)
  if(!complete||!e.initial||!e.current){test('pending',true,e.status==='active'&&!e.retakes.length);continue}
  test('approval time bound',true,e.current.at<y.cutoff&&e.current.at>=e.initial.at)
  const initial=e.initial
  test('last session',true,inPeriod(initial.at,y.modules[last-1].session)&&initial.at<y.cutoff&&assigned(initial.teacher_id))
  // Независимая реконструкция в целых сотых. Исходные сроки равны моментам первого выставления.
  function verify(label,items,calculation,stored){
   let cents=0,blocked=false
   for(let k=0;k<items.length;k++){
    const x=items[k],c=f.controls[k],v=x.state==='graded'?x.score:0
    cents+=v*c.weight
    if((c.minimum&&v<c.minimum)||(c.final&&x.state==='unexcused'))blocked=true
   }
   const rounded=Math.trunc(cents/100)+Number(cents%100>=50)
   const grade=blocked&&rounded>3?3:rounded
   const outcome=f.form==='pass_fail'?{passed:grade>=4}:{score:grade}
   if(calculation){
    test(label+' raw',cents/100,Number(calculation.raw.toString()))
    test(label+' outcome',outcome,calculation.result)
   }
   if(stored)test(label+' signed',outcome,stored)
   return outcome
  }
  const original=rows.map(x=>({...x}))
  let currentAt=initial.at
  for(const x of rows){
   const changes=e.corrections.filter(a=>equalId(a.control_id,x.control_id))
   const c=f.controls[rows.indexOf(x)]
   test('before approval',true,c.due_at<=initial.at)
   test('entry timestamp',+(changes.at(-1)?.at??c.due_at),+x.at)
  }
  for(const [i,a] of e.corrections.entries()){
   const c=f.controls.find(x=>equalId(x.control_id,a.control_id))
   test('correction chronology',true,!!c&&a.at>=c.due_at&&a.at<y.windows[0].period.start&&a.at<y.cutoff&&assigned(a.teacher_id)&&(!i||a.at>=e.corrections[i-1].at))
   test('permission',a.at>initial.at,!!a.approval_ref)
   if(a.at>initial.at)currentAt=a.at
  }
  const chain=rows.map(x=>x.score)
  for(const a of [...e.corrections].reverse()){
   const k=f.controls.findIndex(x=>equalId(x.control_id,a.control_id))
   test('correction chain',a.new_score,chain[k]);chain[k]=a.old_score
   if(k>=0&&a.at>initial.at)original[k].score=a.old_score
  }
  verify('initial',original,null,initial.result)
  let outcome=verify('base',rows,e.calculated)
  const active=rows.slice()
  test('attempt count',true,e.retakes.length<=2)
  for(const [i,a] of e.retakes.entries()){
   test('sequence',i+1,a.number);test('failed predecessor',false,okResult(outcome))
   test('window',true,a.at>currentAt&&inPeriod(a.at,y.windows[Math.ceil(last/2)-1].period)&&a.at<y.cutoff)
   if(i)test('five days',true,Math.floor((+a.at+10800000)/day)-Math.floor((+currentAt+10800000)/day)>=5)
   const ids=a.examiner_ids
   test('commission',true,ids.every(t=>!!lookup(T,t))&&ids.some(t=>equalId(t,initial.teacher_id))&&unique(ids)===ids.length&&(i?ids.length>=3:ids.length===1))
   sameSet(e._id,'replacement ids',f.retake_policy.control_ids,a.replacements.map(x=>x.control_id))
   for(const x of a.replacements){
    test('replacement signature',true,+x.at===+a.at&&equalId(x.teacher_id,initial.teacher_id))
    active[f.controls.findIndex(c=>equalId(c.control_id,x.control_id))]=x
   }
   outcome=verify('retake',active,a.calculated);currentAt=a.at
  }
  test('current',outcome,e.current.result)
  test('current signature',true,+currentAt===+e.current.at&&equalId(e.current.teacher_id,initial.teacher_id))
  test('status',okResult(outcome)?'passed':'debt',e.status)
 }
 check('results','planned volume',4800,total);check('results','due',3600,due)
 check('results','numeric range',true,graded>=2000&&graded<=5000)
 return {checks,errors,total_checks:Object.values(checks).reduce((a,b)=>a+b,0)}
}
