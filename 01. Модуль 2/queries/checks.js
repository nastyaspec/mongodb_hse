// Независимые контрольные срезы. Вычисления по коллекциям выполняет сервер.
function indicators(){
 const [x]=run('enrollments',[{$group:{_id:null,enrollments:{$sum:1},
  grades:{$sum:{$size:filter('$results',eq('$$x.state','graded'))}},
  approved:countIf(ne('$status','active')),current:countIf(eq('$status','debt')),
  initial:countIf({$or:[eq('$initial.result.passed',false),{$in:['$initial.result.score',[0,1,2,3]]}]}),
  first:countIf({$gt:[{$size:'$retakes'},0]}),second:countIf(eq({$size:'$retakes'},2)),
  attempts:{$sum:{$size:'$retakes'}},edits:{$sum:{$size:'$corrections'}}}}])
 delete x._id
 const attempts=run('enrollments',[{$unwind:'$retakes'},match({$or:[{'retakes.calculated.result.score':{$gte:4}},{'retakes.calculated.result.passed':true}]}),
 {$group:{_id:'$retakes.number',n:{$sum:1}}},sort({_id:1})])
 const [debt]=run('enrollments',[match({status:'debt'}),{$group:{_id:'$student_id',n:{$sum:1}}},
 {$group:{_id:null,students:{$sum:1},multiple:countIf({$gte:['$n',2]})}}])
 return {...x,students:base.students.countDocuments({}),debtors:debt.students,multiple:debt.multiple,first_success:attempts[0].n,second_success:attempts[1].n,
 resolved:x.initial-x.current,efficiency:(x.initial-x.current)/x.initial}
}
function conflicts(){
 // Совместная сессия определяется курсом, временем и множеством экзаменаторов.
 return run('enrollments',[match({'retakes.1':{$exists:true}}),set({a:{$last:'$retakes'}}),
 ...one('course_offerings','offering_id','f'),set({panel:{$sortArray:{input:'$a.examiner_ids',sortBy:1}}}),
 {$unwind:'$a.examiner_ids'},{$group:{_id:{time:'$a.at',teacher:'$a.examiner_ids'},sessions:{$addToSet:{course:'$f.course_id',panel:'$panel'}}}},
 match({'sessions.1':{$exists:true}})])
}
function controlRating(rows){
 // Проверяем только готовые позиции, без повторного ранжирования на клиенте.
 return {mode:rows[0].M,changed:rows.filter(x=>x.before.start!==x.after.start||x.before.end!==x.after.end).length,
  tied:rows.filter(x=>x.after.start!==x.after.end).length}
}
const uniqueRows=(rows,field)=>new Set(rows.map(x=>x[field])).size===rows.length
function validate(q,r,c,all){
 const tests=[]
 const test=(rule,expected,actual)=>tests.push({rule,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)})
 const a=r.rows,x=a[0]
 if(q===1){test('courses',10,a.length);test('unique',true,uniqueRows(a,'course'))}
 if(q===2){test('weights',[10,20,30,40],x.controls.map(y=>y.weight));test('replacement',[2,7],[x.controls[3].original.score,x.controls[3].effective.score])}
 if(q===3){
  test('5×0.2+7×0.2',2.4,Number(x.accumulated.toString()))
  test('no graded entries',null,Q[3]({...r.parameters,course:'C12'})[0].accumulated)
 }
 if(q===4){test('debts',2,a.length);test('no debt',0,Q[4]({...r.parameters,student:'S001'}).length)}
 if(q===5){test('panel',[1,3],x.attempts.map(t=>t.examiners.length));test('no attempts',0,Q[5]({...r.parameters,student:'S001',course:'C12'})[0].attempts.length)}
 if(q===6){test('whole cohort',40,x.size);test('matches Q14',true,stamp(x)===stamp(all[14].rows.find(y=>y._id===x._id)))}
 if(q===7){
  r.isolated=optionsDemo(r.parameters)
  const y=r.isolated
  test('full plan',0,a.length);test('choice',[2,0,1,'block filled','block filled'],[y.before.length,y.after.length,y.count,y.repeat.error,y.other.error])
 }
 if(q===8){test('group',20,a.length);test('unique',true,uniqueRows(a,'student'))}
 if(q===9){test('missing',9,a.length);test('unique',true,uniqueRows(a,'student'));test('graded excluded',true,a.every(y=>y.state!=='graded'))}
 if(writes.includes(q)){
  test('fresh version repeat rejected',true,!!x.again.error)
  test('atomic',[1,1,true,true],[x.result.modifiedCount,x.after.version-x.before.version,x.intact,x.unchanged])
  test('rejections',['unauthorized','date','stale version',true],[x.wrong.error,x.invalid.error,x.repeat.error,!!x.bad.error])
  if(q===10)test('calculation',[2,3,'active'],[x.after.results[3].score,x.after.calculated.result.score,x.after.status])
  if(q===11)test('edit',[3,7,1,'passed'],[x.after.initial.result.score,x.after.current.result.score,x.after.corrections.length,x.after.status])
  if(q===12){
   const demo=retakeDemo()
   r.second_attempt=demo
   test('commission and dates',['interval','commission',2,'passed'],[demo.early.error,demo.duplicate.error,demo.after.retakes.length,demo.after.status])
  }
  if(q===12)test('retake',[3,8,1,'passed'],[x.after.initial.result.score,x.after.current.result.score,x.after.retakes.length,x.after.status])
  if(q===21)test('approval',[3,3,'debt'],[x.after.initial.result.score,x.after.current.result.score,x.after.status])
 }
 if(q===13){
  const f=courseContext(r.parameters).f
  const ref=run('enrollments',[match({offering_id:f._id}),{$sortByCount:'$current.result.score'},sort({_id:1})])
  test('frequency',ref.map(v=>[v._id,v.count]),a.map(v=>[v._id.score,v.n]))
  test('empty sheet',0,Q[13]({...r.parameters,course:'C06',teacher:'T006'}).length)
 }
 if(q===14){
  r.controls={}
  for(const [program,changed,tied] of [['DE',31,4],['DS',35,11],['SE',29,4]]){
   const rows=program==='DE'?a:Q[14]({...r.parameters,program})
   const ref=reference(program)
   test(program+' pairwise exact K and intervals',40,ref.filter(v=>{
    const result=rows.find(y=>y._id===v.student)
    return result&&['before','after'].every(k=>String(v[k])===String([result[k].K,result[k].start,result[k].end]))
   }).length)
   r.controls[program]=controlRating(rows)
   test(program,{mode:29,changed,tied},r.controls[program]);test(program+' size',true,rows.length===40&&uniqueRows(rows,'_id'))
   if(program!=='DE')output('rating_'+program.toLowerCase(),rows)
  }
  const partial=Q[14]({...r.parameters,half:2})[0]
  test('incomplete',40,partial.issues.length)
 }
 if(q===15){
  r.programs=Q[15]({...r.parameters,level:'program'})
  r.university=Q[15]({...r.parameters,level:'all'})
  for(const rows of [a,r.programs,r.university]){
   test('coverage',120,rows.reduce((s,v)=>s+v.students,0))
   test('privacy',true,rows.every(v=>v._id.international===null?v.suppressed:v.students>=5))
   test('approved',c.approved,rows.reduce((s,v)=>s+v.approved,0))
  }
  const means=compareAverages()
  test('numeric averages',true,means.length===2&&means.every(m=>Math.abs(m.mean-r.university.find(v=>v._id.international===m._id).average)<1e-10))
  test('small subgroups',true,[a,r.programs].every(rows=>rows.some(v=>v.suppressed)&&rows.some(v=>!v.suppressed)))
  test('international',12,r.university.find(v=>v._id.international).students)
  test('no closed rows',null,Q[15]({...r.parameters,level:'all',half:2,split:false})[0].success)
 }
 if(q===16){test('multiple',c.multiple,a.length);test('unique',true,uniqueRows(a,'student'))}
 if(q===17){test('denominator',c.approved,a.reduce((s,v)=>s+v.total,0));test('initial',c.initial,a.reduce((s,v)=>s+v.failed,0))}
 if(q===18){
  test('recovery',[c.initial,c.first,c.first_success,c.second,c.second_success,c.attempts,c.resolved,c.current,c.efficiency],
   [x.debts,x.participants,x.first_success,x.second,x.second_success,x.attempts,x.resolved,x.remaining,x.overall])
  r.no_attempts=noAttempts(r.parameters)
  const z=r.no_attempts[0]
  test('no participants',[1,0,0,null],[z.debts,z.attempts,z.overall,z.among_participants])
 }
 if(q===19){test('size',120,a.length);test('plan',true,a.every(v=>v.valid&&[58,60,62].includes(v.load))&&uniqueRows(a,'student'))}
 if(q===20){
  const ref=demandReference()
  test('elective counts',12,ref.filter(y=>a.some(v=>v.program===y._id.program&&v.course===y._id.course&&v.chosen===y.n)).length)
  test('choices',240,a.reduce((s,v)=>s+v.chosen,0));test('positions',12,a.length);test('eligible',true,a.every(v=>v.eligible===40))}
 if(q===22){test('edits',c.edits,a.length);test('optional approval',12,a.filter(v=>v.change.approval_ref).length);test('empty history',0,Q[22]({...r.parameters,student:'S001',course:'C01'}).length)}
 r.tests=tests;r.discrepancies=tests.filter(t=>!t.pass);r.status=r.discrepancies.length?'failed':'ok'
 return tests.map(t=>({q,...t}))
}
