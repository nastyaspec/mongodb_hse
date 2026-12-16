function scratch(fn){
 const n='demo_'+new ObjectId().toHexString()
 const options=base.getCollectionInfos({name:'enrollments'})[0].options
 base.createCollection(n,options)
 try{
  for(const {v,key,...opts} of base.enrollments.getIndexes()){
   if(opts.name!=='_id_')base[n].createIndex(key,opts)
  }
  const value=fn(n);return value
 }finally{base[n].drop()}
}
function calculate(f,rows){
 if(!rows.every(x=>['graded','unexcused'].includes(x.state)))return null
 let sum=0,blocked=false
 for(const c of f.controls){
  const x=need(rows.find(v=>v.control_id.equals(c.control_id)),'control')
  sum+=(x.score??0)*c.weight
  if((x.score??0)<(c.minimum??0)||c.final&&x.state==='unexcused')blocked=true
 }
 const score=Math.min(blocked?3:10,Math.floor((sum+50)/100))
 return {raw:Decimal128((sum/100).toFixed(2)),result:f.form==='pass_fail'?{passed:score>=4}:{score}}
}
const passed=x=>x.passed??x.score>=4
const statusOf=x=>passed(x.result)?'passed':'debt'
const stamp=x=>EJSON.stringify(x)
const validScore=x=>Number.isInteger(x)&&x>=0&&x<=10
function prepareMutation(p,n,action){
 need(n.startsWith('demo_'),'sandbox only')
 const a=courseContext(p),{u,t,f,y}=a
 need(t&&u&&Number.isInteger(p.version)&&p.version>0,'parameters')
 const e=lookupOne(n,{student_id:u._id,offering_id:f._id})
 need(e.version===p.version,'stale version')
 const at=new Date(p.at)
 need(typeof p.at==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(p.at)&&at>=e.enrolled_at&&at<y.cutoff,'date')
 const session=y.modules[f.modules.at(-1)-1].session,window=y.windows[Math.ceil(f.modules.at(-1)/2)-1].period
 const changes=action({...a,e,at,session,window,teacher_id:t._id})
 // Одна команда защищает пересчёт, подпись, историю и счётчик от потерянного обновления.
 const filter={_id:e._id,version:p.version,status:e.status}
 const update={$set:changes,$inc:{version:1}}
 return {collection:n,operation:"updateOne",filter,update}
}
function mutation(p,n,action){
 const {filter,update}=prepareMutation(p,n,action)
 const result=base[n].updateOne(filter,update)
 need(result.matchedCount===1,'stale version')
 return {command:{collection:n,operation:'updateOne',filter,update},result}
}
function attempt(fn){
 try{const value=fn();return value}catch(err){return {error:err.message}}
}
function writeDemo(q,p){
 return scratch(n=>{
  need(p.student==='S001'&&p.course==='C01'&&p.program==='DE','demo fixture S001 C01')
  const {u,f}=courseContext(p)
  const e=lookupOne('enrollments',{student_id:u._id,offering_id:f._id})
  // Восстановить изолированную строку в момент перед действием.
  e.current=e.initial;e.retakes=[];e.status=statusOf(e.initial);e.version=6
  if([10,21].includes(q)){delete e.initial;delete e.current;e.status='active';e.version=5}
  if(q===10){
   e.results[3]={control_id:f.controls[3].control_id,state:'review',at:f.controls[3].due_at}
   delete e.calculated
  }
  base[n].insertOne(e)
  const read=()=>lookupOne(n,{_id:e._id})
  const before=read()
  const wrong=attempt(()=>Q[q]({...p,teacher:'T020'},n))
  const invalid=attempt(()=>Q[q]({...p,at:'2027-04-01T10:00:00Z'},n))
  const bad=attempt(()=>Q[q]({...p,...({10:{score:11},11:{reason:''},12:{number:2},21:{expected:{score:10}}})[q]},n))
  const intact=stamp(read())===stamp(before)
  const operation=Q[q](p,n),after=read(),repeat=attempt(()=>Q[q](p,n))
  const again=attempt(()=>Q[q]({...p,version:after.version},n))
  const unchanged=stamp(read())===stamp(after)
  return [{before,...operation,after,wrong,invalid,bad,intact,repeat,again,unchanged}]
 })
}
