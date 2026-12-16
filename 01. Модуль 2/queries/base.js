const base=db.getSiblingDB('hse_academic')
if(!base.auth('hse_user',process.env.HSE_PASSWORD).ok)throw Error('auth')
const Q={}, eq=(a,b)=>({$eq:[a,b]}), ne=(a,b)=>({$ne:[a,b]})
const match=x=>({$match:x}),set=x=>({$set:x}),project=x=>({$project:{_id:0,...x}}),sort=x=>({$sort:x})
const join=(from,localField,as,foreignField='_id')=>({$lookup:{from,localField,foreignField,as}})
const one=(...args)=>[join(...args),{$unwind:'$'+args[2]}]
const filter=(input,cond)=>({$filter:{input,as:'x',cond}})
const map=(input,v)=>({$map:{input,as:'x',in:v}})
const countIf=c=>({$sum:{$cond:[c,1,0]}})
const ratio=(a,b)=>({$cond:[{$gt:[b,0]},{$divide:[a,b]},null]})
const pass=o=>({$ifNull:[o+'.passed',{$gte:[o+'.score',4]}]})
const points=o=>({$switch:{branches:[{case:eq(o+'.passed',true),then:4},{case:{$gte:[o+'.score',4]},then:o+'.score'}],default:0}})
const run=(n,pipeline)=>base[n].aggregate(pipeline).toArray()
const need=(v,msg)=>{if(!v)throw Error(msg);return v}
const lookupOne=(n,query)=>need(base[n].findOne(query),n+' missing')
function context(p){
 const y=lookupOne('academic_years',{label:p.year})
 const program=lookupOne('programs',{year_id:y._id,code:p.program,study_year:p.study_year})
 const u=p.student?lookupOne('students',{student_no:p.student,program_id:program._id}):null
 need([1,2].includes(p.half),'half')
 return {y,program,u}
}
function courseContext(p){
 const a=context(p),c=lookupOne('courses',{code:p.course})
 const f=lookupOne('course_offerings',{program_id:a.program._id,course_id:c._id})
 if(p.teacher){
  const t=lookupOne('teachers',{teacher_no:p.teacher})
  need(f.teacher_ids.some(x=>x.equals(t._id)),'unauthorized')
  a.t=t
 }
 const control=f.controls[p.element-1]
 return {...a,c,f,control}
}
const halfExpr=x=>({$cond:[{$lte:[{$max:x+'.modules'},2]},1,2]})
const halves=p=>p.halves||[p.half]
const withCourse=[...one('course_offerings','offering_id','f'),...one('courses','f.course_id','c')]
function population(p,n='enrollments'){
 const {program,y}=context(p)
 const ids=p.scope==='all'?base.programs.distinct('_id',{year_id:y._id,study_year:p.study_year}):[program._id]
 return [match({program_id:{$in:ids}}),match({$expr:{$in:[halfExpr('$$ROOT'),halves(p)]}}),
  ...one('courses','course_id','course'),...one(n,'_id','e','offering_id')]
}
function roster(p){
 const {program,y}=context(p)
 return [match(p.scope==='all'?{year_id:y._id,study_year:p.study_year}:{_id:program._id}),
  ...one('students','_id','s','program_id'),join('enrollments','s._id','rows','student_id'),
  join('course_offerings','rows.offering_id','fs'),
  set({items:map('$rows',{$mergeObjects:['$$x',{f:{$first:{$filter:{input:'$fs',as:'f',cond:eq('$$f._id','$$x.offering_id')}}}}]})}),
  set({period:filter('$items',{$in:[halfExpr('$$x.f'),halves(p)]}),group:{$first:filter('$groups',eq('$$x.group_id','$s.group_id'))}})]
}
const output=(file,x)=>{print('@@'+file+'.json');print(EJSON.stringify(x,null,2,{relaxed:true}))}
