// Негативные пробы после чтения, без операций записи в БД.
function probes(source){
 const tests=[]
 function probe(rule,mutate){
  const d=EJSON.parse(EJSON.stringify(source))
  const id=mutate(d)
  const hits=audit(d).errors.filter(x=>x.rule===rule&&x.id===String(id))
  if(!hits.length)throw Error('Missed '+rule)
  tests.push(hits[0])
 }
 const change=(rule,predicate,fn)=>probe(rule,d=>{
  const e=d.enrollments.find(predicate)
  fn(e,d);return e._id
 })
 const twice=e=>e.retakes.length===2
 change('base raw',e=>e.calculated,e=>{e.calculated.raw=Decimal128('99')})
 change('five days',twice,e=>{e.retakes[1].at=new Date(+e.retakes[0].at+day)})
 change('commission',twice,e=>{e.retakes[1].examiner_ids.pop()})
 change('failed predecessor',twice,e=>{e.retakes[0].replacements[0].state='graded';e.retakes[0].replacements[0].score=10})
 change('initial signed',e=>e.initial&&e.initial.result.passed!==undefined,e=>{e.initial.result={score:7}})
 change('current',twice,e=>{e.current.result={score:99}})
 change('permission',e=>e.corrections.some(x=>x.approval_ref),e=>{delete e.corrections[0].approval_ref})
 change('last session',e=>e.initial,e=>{e.initial.at=at('09-01')})
 change('event bounds',e=>e.initial,e=>{e.results[0].teacher_id=e.student_id})
 change('enrollment references',e=>e.initial,(e,d)=>{
  const map=indexById(d.students),p=lookup(map,e.student_id).program_id
  e.student_id=d.students.find(s=>!equalId(s.program_id,p))._id
 })
 return {source:'in-memory copies',detected:tests.length,expected_violations:tests}
}
