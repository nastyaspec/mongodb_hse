const target='hse_academic', adminDB=db.getSiblingDB('admin')
const names=Object.keys(schemas)
const requireOk=(v,msg)=>{if(!v)throw Error(msg)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function provision(base){
 const report={}
 for(const n of names){
   const filter={name:n}, v=validator(n)
   const created=!base.getCollectionInfos(filter).length
   if(created)base.createCollection(n,{validator:v,validationLevel:'strict',validationAction:'error'})
   const options=base.getCollectionInfos(filter)[0].options
   requireOk(options.validationLevel==='strict'&&options.validationAction==='error'&&same(options.validator,v),'Validator mismatch: '+n)
   const c=base.getCollection(n)
   for(const {key,...opt} of specs(n)) c.createIndex(key,opt)
   const actual=c.getIndexes().map(({v,...spec})=>spec)
   for(const spec of specs(n)){
     const found=actual.find(i=>i.name===spec.name)
     requireOk(found&&Object.keys(spec).every(k=>same(found[k],spec[k])),'Index mismatch: '+spec.name)
   }
   report[n]={created,validator_match:true,level:options.validationLevel,action:options.validationAction,indexes:actual,documents:c.countDocuments({})}
 }
 return report
}
requireOk(adminDB.auth(process.env.MONGO_INITDB_ROOT_USERNAME,process.env.MONGO_INITDB_ROOT_PASSWORD).ok,'admin auth')
const mainDB=db.getSiblingDB(target)
const roles=[{role:'readWrite',db:target}]
if(!mainDB.getUser('hse_user')) mainDB.createUser({user:'hse_user',pwd:process.env.HSE_PASSWORD,roles})
requireOk(same(mainDB.getUser('hse_user').roles,roles),'unexpected roles')
adminDB.logout()
requireOk(mainDB.auth('hse_user',process.env.HSE_PASSWORD).ok,'project auth')
const output={at:new Date(),database:target,server:mainDB.version(),roles,collections:provision(mainDB)}
