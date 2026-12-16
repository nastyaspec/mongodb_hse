const base=db.getSiblingDB('hse_academic')
if(!base.auth('hse_user',process.env.HSE_PASSWORD).ok)throw Error('authentication')
const names4=Object.keys(expectedCounts)
const emit=(file,x)=>{print('@@'+file+'.json');print(EJSON.stringify(x,null,2,{relaxed:true}))}
function sorted(d){
 for(const n of names4)d[n].sort((a,b)=>String(a._id).localeCompare(String(b._id)))
 return d
}
const serialize=x=>EJSON.stringify(x,{relaxed:false})
const digest=d=>hash(serialize(sorted(d)))
const data=sorted(generate()),first=digest(data),second=digest(generate())
if(first!==second)throw Error('generator mismatch')
const pre=audit(data)
if(pre.errors.length)throw Error(JSON.stringify(pre.errors.slice(0,10)))
const preview=statistics(data)
const readAll=()=>sorted(Object.fromEntries(names4.map(n=>[n,base[n].find({}).toArray()])))
const existing=readAll(),pending={}
for(const n of names4){
 const info=base.getCollectionInfos({name:n})[0]
 if(!info||!info.options.validator||info.options.validationLevel!=='strict'||info.options.validationAction!=='error')throw Error(n+' validator')
 const target=indexById(data[n]),present=indexById(existing[n])
 for(const x of existing[n]){
  const expected=lookup(target,x._id)
  if(!expected||serialize(expected)!==serialize(x))throw Error('Conflict, no writes: '+n+' '+x._id)
 }
 pending[n]=data[n].filter(x=>!lookup(present,x._id))
}
if(process.env.PREVIEW==='1'){
 emit('audit',pre);emit('summary',preview.summary)
}else{
 const inserted={}
 for(const n of names4){
  inserted[n]=pending[n].length
  if(inserted[n])base[n].insertMany(pending[n],{ordered:true})
 }
 const actual=readAll(),post=audit(actual),stored=digest(actual)
 if(post.errors.length||stored!==first)throw Error(JSON.stringify({stored,first,errors:post.errors.slice(0,10)}))
 const {summary,people,demos}=statistics(actual)
 summary.bson_bytes={}
 for(const n of names4)summary.bson_bytes[n]=base[n].aggregate([
  {$group:{_id:null,average:{$avg:{$bsonSize:'$$ROOT'}},maximum:{$max:{$bsonSize:'$$ROOT'}}}},{$unset:'_id'}
 ]).toArray()[0]
 const protocol={seed,server:base.version(),database:base.getName(),inserted,sha256:{first,second,stored},pre_checks:pre.total_checks,...post}
 emit('audit',protocol)
 emit("probes",probes(actual))
 emit('summary',summary);emit('people',people);emit('cases',demos)
 const examples=Object.fromEntries(names4.map(n=>[n,actual[n].slice(0,3)]))
 examples.enrollments.push(...[7,10,18,16].map(k=>lookup(indexById(actual.enrollments),demos[k-1].enrollment_id)))
 emit('examples',examples)
 emit('data',actual)
}
