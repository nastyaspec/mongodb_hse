// Независимая сверка через попарное сравнение дробей по всей программе.
// Используется подтверждённая контрольная мода 29, без оконных функций.
function reference(program){
 const id=lookupOne('programs',{code:program,study_year:1,year_id:context(defaults(14)).y._id})._id
 const credit=path=>({$sum:{$multiply:['$credits',{$cond:[{$gte:[path+'.score',4]},path+'.score',{$cond:[path+'.passed',4,0]}]}]}})
 const compare=(k,op)=>({$size:filter('$peers',{[op]:[
  {$multiply:['$$x.'+k,'$self.den']},{$multiply:['$self.'+k,'$$x.den']}]})})
 return run('course_offerings',[match({program_id:id,modules:{$in:[1,2]}}),
 ...one('enrollments','_id','r','offering_id'),
 {$group:{_id:'$r.student_id',load:{$sum:'$credits'},b:credit('$r.calculated.result'),a:credit('$r.current.result')}},
 ...one('students','_id','s'),project({student:'$s.student_no',a:1,b:1,den:{$max:['$load',29]}}),
 {$group:{_id:null,peers:{$push:'$$ROOT'}}},set({self:'$peers'}),{$unwind:'$self'},
 project({student:'$self.student',before:['$self.b',{$add:[1,compare('b','$gt')]},compare('b','$gte')],
 after:['$self.a',{$add:[1,compare('a','$gt')]},compare('a','$gte')]})])
}
function retakeDemo(){
 return scratch(n=>{
  const p=defaults(12),{f,u}=courseContext(p)
  const e=lookupOne('enrollments',{student_id:u._id,offering_id:f._id})
  e.retakes=[];e.status='debt';e.current=e.initial;e.version=6
  base[n].insertOne(e)
  const first=Q[12]({...p,scores:[2]},n)
  const second={...p,version:7,number:2,examiners:['T001','T002','T004'],at:'2027-01-20T12:00:00+03:00'}
  const early=attempt(()=>Q[12]({...second,at:'2027-01-19T12:00:00+03:00'},n))
  const duplicate=attempt(()=>Q[12]({...second,examiners:['T001','T002','T002']},n))
  const accepted=Q[12](second,n)
  const after=lookupOne(n,{_id:e._id})
  return {first,early,duplicate,accepted,after}
 })
}
// Альтернативный путь: от закрытых строк к студентам, без присоединения ИУП.
function compareAverages(){
 return run('enrollments',[match({'current.result.score':{$exists:true}}),
  {$group:{_id:'$student_id',individual:{$avg:'$current.result.score'}}},
  ...one('students','_id','student'),
  {$group:{_id:'$student.is_international',mean:{$avg:'$individual'}}}])
}
function demandReference(){
 return run('enrollments',[...withCourse,match({'c.code':{$in:['C09','C10','C11','C12']}}),
  ...one('programs','f.program_id','p'),
  {$group:{_id:{program:'$p.code',course:'$c.code'},n:{$sum:1}}}])
}
