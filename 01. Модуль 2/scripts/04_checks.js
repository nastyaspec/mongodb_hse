// Новые коллекции с уникальным префиксом. Удаляются только созданные этим запуском.
const prefix='check_'+new ObjectId().toHexString()+'_', owned=[], checks=[]
const testCollection=n=>mainDB.getCollection(prefix+n)
const oid=()=>new ObjectId()
const Y=oid(),P=oid(),G=oid(),T=oid(),U=oid(),C=oid(),F=oid(),X=oid(),Z=oid()
const day=i=>new Date(Date.UTC(2026,8,1+i))
const span=i=>({start:day(i),end:day(i+1)})
const person={family:'Орлова',given:'Анна'}
const ctrl=(control_id,weight,final)=>({control_id,kind:final?'exam':'lab',module:final?2:1,
 due_at:day(final?3:0),weight,final,...(final?{minimum:4}:{})})
const makePolicy=ids=>({mode:'replace_controls',control_ids:ids})
const samples={
 academic_years:{_id:Y,label:'2026/2027',cutoff:day(180),modules:[1,2,3,4].map(number=>({number,
  teaching:span(2*number-2),session:span(2*number-1)})),windows:[{half:1,period:span(10)},{half:2,period:span(20)}]},
 programs:{_id:P,code:'QA',name:'Проверка',year_id:Y,study_year:2,groups:[{group_id:G,code:'A'}],
  plan:[{course_id:C,kind:'required'}],blocks:[]},
 students:{_id:U,student_no:'S',name:person,program_id:P,group_id:G,is_international:false},
 teachers:{_id:T,teacher_no:'T',name:person},courses:{_id:C,code:'C',title:'Практикум'},
 course_offerings:{_id:F,program_id:P,year_id:Y,course_id:C,modules:[1,2],teacher_ids:[T],credits:12,
  form:'exam',formula:'weighted_sum',rounding:'half_up',pass_min:4,controls:[ctrl(X,65,false),ctrl(Z,35,true)],retake_policy:makePolicy([Z])},
 enrollments:{_id:oid(),student_id:U,offering_id:F,enrolled_at:day(0),
  results:[{control_id:X,state:'graded',score:0,teacher_id:T,at:day(0)},{control_id:Z,state:'review',at:day(3)}],
  status:'active',retakes:[],corrections:[],version:1}
}
function test(label,expected,op){
 let actual=0
 try{requireOk(op().acknowledged,label)}catch(e){if(!e.code)throw e;actual=e.code}
 checks.push({label,expected,actual,pass:expected===actual})
}
try{
 for(const n of names){
  mainDB.createCollection(prefix+n,{validator:validator(n),validationLevel:'strict',validationAction:'error'})
  owned.push(n)
  const c=testCollection(n)
  for(const {key,...opt} of specs(n))c.createIndex(key,opt)
  test(n+' valid',0,()=>c.insertOne(samples[n]))
  test(n+' duplicate',11000,()=>c.insertOne({...samples[n],_id:oid()}))
  test(n+' unknown field',121,()=>c.updateOne({},{ $set:{unknown:true}}))
 }
 const reject=(n,k,fields)=>test(k,121,()=>testCollection(n).updateOne({},{$set:fields}))
 reject('academic_years','year gap',{label:'2026/2028'})
 reject('academic_years','overlap',{'modules.1.teaching.start':day(0)})
 reject('programs','duplicate group',{groups:[...samples.programs.groups,{group_id:G,code:'B'}]})
 reject('programs','missing block',{plan:[{course_id:C,kind:'elective',block_id:oid()}]})
 reject('students','boolean type',{is_international:1})
 reject('courses','blank title',{title:' '})
 reject('teachers','null patronymic',{'name.patronymic':null})
 const offer=(k,v)=>reject('course_offerings',k,v)
 offer('weight sum',{'controls.0.weight':64})
 offer('unreachable 34%',{controls:[ctrl(X,66,false),ctrl(Z,34,true)]})
 offer('missing final in policy',{retake_policy:makePolicy([X])})
 offer('foreign control',{retake_policy:makePolicy([Z,oid()])})
 offer('module outside course',{'controls.0.module':3})
 offer('duplicate control',{'controls.0.control_id':Z})
 const bad=(k,v)=>reject('enrollments',k,v)
 for(const value of [-1,11,2.5,'7',null]) bad('invalid score '+JSON.stringify(value),{'results.0.score':value})
 const e=testCollection('enrollments')
 test('missing student',121,()=>e.updateOne({},{$unset:{student_id:1}}))
 bad('review with score',{'results.1.score':2})
 bad('duplicate result',{'results.1.control_id':X})
 bad('unsigned debt',{status:'debt'})
 const calculation=result=>({raw:Decimal128('3.5'),result})
 bad('mixed outcome',{calculated:calculation({score:4,passed:true})})
 bad('empty outcome',{calculated:calculation({})})
 const change={control_id:X,old_score:1,new_score:0,teacher_id:T,at:day(1),reason:'Проверка'}
 bad('no change',{corrections:[{...change,old_score:0}]})
 bad('history limit',{corrections:Array.from({length:21},(_,i)=>({...change,reason:'Правка '+i}))})
 requireOk(same(e.findOne(),samples.enrollments),'mutation after rejection')
 const sign=result=>({result,at:day(3),teacher_id:T})
 const result={score:4}
 const graded={control_id:Z,state:'graded',score:10,at:day(3),teacher_id:T}
 const complete={results:[samples.enrollments.results[0],graded],initial:sign(result),current:sign(result),
   status:'passed',calculated:calculation(result),version:2}
 test('decimal and numeric outcome',0,()=>e.updateOne({},{$set:complete}))
 bad('status conflict',{status:'debt'})
 const binary={passed:true}
 test('binary outcome shape',0,()=>e.updateOne({},{$set:{initial:sign(binary),current:sign(binary),calculated:calculation(binary)}}))
 const retry={number:1,at:day(10),examiner_ids:[T],replacements:[graded],calculated:calculation(result)}
 bad('attempt gap',{retakes:[{...retry,number:2,examiner_ids:[T,oid(),oid()]}]})
 bad('small commission',{retakes:[retry,{...retry,number:2,examiner_ids:[T,oid()]}]})
 const failScore={score:2}
 const failedExam={...graded,score:5}
 const failedCalc={raw:Decimal128('1.75'),result:failScore}
 const first={...retry,replacements:[{...failedExam,at:day(10)}],calculated:failedCalc}
 const second={...retry,number:2,examiner_ids:[T,oid(),oid()],at:day(15),replacements:[{...graded,at:day(15)}]}
 test('two attempts and correction shape',0,()=>e.updateOne({},{$set:{
   ...complete,initial:sign(failScore),current:{...sign(result),at:day(15)},calculated:failedCalc,
   results:[complete.results[0],failedExam],corrections:[change],retakes:[first,second],version:5}}))
 const alternate={...samples.programs,_id:oid(),study_year:3,groups:['A','B','C'].map(code=>({code,group_id:oid()})),
   blocks:[{block_id:oid(),half:1,count:1,min_credits:3,max_credits:5}]}
 alternate.plan=[...alternate.plan,{kind:'elective',course_id:oid(),block_id:alternate.blocks[0].block_id}]
 test('three groups and one block',0,()=>testCollection('programs').insertOne(alternate))
 test('another year label',0,()=>testCollection('academic_years').updateOne({},{$set:{label:'2027/2028'}}))
 output.tests=checks
 output.failed=checks.filter(t=>!t.pass).length
 output.passed=checks.length-output.failed
}finally{
 for(const n of owned)testCollection(n).drop()
}
output.remaining_scratch=mainDB.getCollectionNames().filter(s=>s.startsWith(prefix))
output.after=Object.fromEntries(names.map(n=>[n,mainDB.getCollection(n).countDocuments({})]))
print(JSON.stringify(output,null,2))
if(output.failed||output.remaining_scratch.length)quit(1)
