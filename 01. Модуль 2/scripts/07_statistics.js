function statistics(d){
 const E=d.enrollments,F=indexById(d.course_offerings),P=indexById(d.programs),C=indexById(d.courses),U=indexById(d.students)
 const offering=e=>lookup(F,e.offering_id),course=e=>lookup(C,offering(e).course_id)
 const attempts=E.flatMap(e=>e.retakes),results=E.flatMap(e=>e.results),closed=E.filter(e=>e.initial)
 const counts=a=>Object.fromEntries(Object.entries(a).map(([k,x])=>[k,x.length]))
 const students=d.students.map(u=>{
  const p=lookup(P,u.program_id),g=p.groups.find(x=>equalId(x.group_id,u.group_id))
  return {id:u._id,student_no:u.student_no,full_name:fullName(u),program:p.name,code:p.code,group:g.code,is_international:u.is_international}
 }).sort((a,b)=>a.student_no.localeCompare(b.student_no))
 const people={students,teachers:d.teachers.map(t=>({id:t._id,teacher_no:t.teacher_no,full_name:fullName(t)})).sort((a,b)=>a.teacher_no.localeCompare(b.teacher_no))}
 const refs=e=>({student_no:lookup(U,e.student_id).student_no,student_id:e.student_id,course:course(e).code,course_id:course(e)._id,offering_id:e.offering_id,enrollment_id:e._id})
 const demos=[]
 function demo(n,title,e,extra={}){
  if(!e)throw Error('Нет примера '+n+' '+title)
  demos.push({n,title,...refs(e),...extra})
 }
 const loads=students.map(s=>{
  const all=E.filter(e=>equalId(s.id,e.student_id)),rows=all.filter(e=>e.initial)
  const sum=(arr,fn)=>arr.reduce((a,x)=>a+fn(x),0)
  const cr=e=>offering(e).credits
  const numeric=rows.filter(e=>e.current.result.score!==undefined)
  const points=k=>sum(rows,e=>{
   const o=e[k].result
   return cr(e)*(okResult(o)?o.score??4:0)
  })
  return {s,rows,avg:sum(numeric,e=>e.current.result.score)/numeric.length,debt:rows.filter(e=>e.status==='debt').length,
   L:sum(rows,cr),annual:sum(all,cr),earned:sum(rows.filter(e=>e.status==='passed'),cr),before:points('calculated'),after:points('current')}
 })
 const modes={}
 for(const p of d.programs){
  const group=loads.filter(x=>x.s.code===p.code)
  const freq=tally(group.map(x=>x.L))
  const M=Math.min(...Object.keys(freq).filter(k=>freq[k]===Math.max(...Object.values(freq))))
  modes[p.code]={M,freq}
  for(const x of group){
   x.M=M
   x.metric=['before','after'].map(k=>({K:x[k],num:x[k]*Math.min(M,x.L),den:x.L}))
  }
  // Сравнение рациональных чисел без округления. Только диагностика примеров.
  for(const x of group)x.metric.forEach((m,i)=>{
   const delta=y=>y.metric[i].num*m.den-m.num*y.metric[i].den
   m.start=1+group.filter(y=>delta(y)>0).length
   m.end=group.filter(y=>delta(y)>=0).length
   if(i===1)x.peer=group.find(y=>y!==x&&delta(y)===0)
  })
 }
 const studentCase=(n,label,pred)=>{
  const x=loads.find(pred)
  if(!x)throw Error(label)
  const witness=x.rows.filter(e=>e.retakes.length||e.status==='debt')
  demo(n,label,witness[0]||x.rows[0],{average:x.avg,debts:x.debt,credits:x.L,mode:x.M,metrics:x.metric,rows:x.rows.map(refs),...(n===21?{peer:x.peer.s.student_no,peer_rows:x.peer.rows.map(refs),peer_metrics:x.peer.metric}:{})})
 }
 studentCase(1,'Высокая средняя оценка',x=>x.avg>=8)
 studentCase(2,'Средняя успеваемость',x=>x.avg>=5&&x.avg<7)
 studentCase(3,'Нет долгов',x=>!x.debt)
 studentCase(4,'Один долг',x=>x.debt===1)
 studentCase(5,'Несколько долгов',x=>x.debt>=2)
 demo(6,'Успех с первой попытки',E.find(e=>e.retakes.length===1&&e.status==='passed'))
 demo(7,'Успех со второй попытки',E.find(e=>e.retakes.length===2&&e.status==='passed'))
 demo(8,'Обе попытки неуспешны',E.find(e=>e.retakes.length===2&&e.status==='debt'))
 demo(9,'Правка до утверждения',E.find(e=>e.corrections.some(a=>a.at<e.initial.at)))
 demo(10,'Правка с разрешением',E.find(e=>e.corrections.some(a=>a.approval_ref)))
 demo(11,'Блокировка',closed.find(e=>Number(e.calculated.raw.toString())>=3.5&&!okResult(e.calculated.result)))
 demo(12,'Долг при пройденном минимуме',closed.find(e=>e.results[3].score>=4&&!okResult(e.calculated.result)))
 for(const [i,state] of ['zero','excused','unexcused','review','planned'].entries()){
  const match=x=>state==='zero'?x.score===0:x.state===state
  const e=E.find(e=>e.results.some(match))
  demo(13+i,state,e,{control_id:e.results.find(match).control_id})
 }
 demo(18,'Зачёт',closed.find(e=>offering(e).form==='pass_fail'))
 demo(19,'Дифференцированный зачёт',closed.find(e=>offering(e).form==='graded_credit'))
 demo(20,'Два модуля',closed.find(e=>offering(e).modules.length===2))
 studentCase(21,'Совпали нормированные КРО',x=>x.peer)
 studentCase(22,'Повышенная нагрузка',x=>x.L>x.M)
 studentCase(23,'Смена места после пересдачи',x=>x.metric[0].start!==x.metric[1].start&&x.rows.some(e=>e.retakes.length))
 const electives=E.filter(e=>['C09','C10','C11','C12'].includes(course(e).code))
 const choices=tally(electives.map(e=>lookup(P,offering(e).program_id).code+'_'+course(e).code))
 const pair=['C09','C10'].map(k=>electives.find(e=>course(e).code===k&&lookup(P,offering(e).program_id).code==='DE'))
 if(choices.DE_C09===choices.DE_C10)throw Error('demand')
 demo(24,'Спрос на элективы',pair[0],{other:refs(pair[1]),choices})
 const marks=results.filter(x=>x.state==='graded')
 const summary={documents:counts(d),programs:tally(students.map(x=>x.code)),groups:tally(students.map(x=>x.group)),international:students.filter(x=>x.is_international).length,
  elements:results.length,due:E.reduce((a,e)=>a+offering(e).controls.filter(x=>x.due_at<d.academic_years[0].cutoff).length,0),
  states:tally(results.map(x=>x.state)),numeric:marks.length,missing:results.length-marks.length,grades:{...Object.fromEntries(series(11).map(i=>[i,0])),...tally(marks.map(x=>x.score))},
  approved:closed.length,approved_forms:tally(closed.map(e=>offering(e).form)),all_forms:tally(E.map(e=>offering(e).form)),
  initial_debt:closed.filter(e=>!okResult(e.initial.result)).length,before_retake_debt:closed.filter(e=>!okResult(e.calculated.result)).length,
  open_debt:E.filter(e=>e.status==='debt').length,debts_per_student:tally(loads.map(x=>x.debt)),
  attempts:attempts.length,attempt_breakdown:tally(attempts.map(a=>a.number+(okResult(a.calculated.result)?'_passed':'_failed'))),
  corrections:tally(E.flatMap(e=>e.corrections.map(a=>a.approval_ref?'after':'before'))),
  credits:{semester1:modes,annual:tally(loads.map(x=>x.annual)),earned:tally(loads.map(x=>x.earned))},choices}
 return {summary,people,demos:demos.sort((a,b)=>a.n-b.n)}
}
