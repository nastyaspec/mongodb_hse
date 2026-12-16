if(process.env.ONLY){
 const q=Number(process.env.ONLY.replace(/^q/i,''))
 need(Q[q],'Q01–Q22')
 const p={...defaults(q),...JSON.parse(process.env.PARAMS||'{}')}
 const single=execute(q,p)
 if(q===7)single.isolated=optionsDemo(p)
 if(q===18)single.no_attempts=noAttempts(p)
 print(EJSON.stringify(single,null,2))
}else{
 const observed=indicators()
 const expected={students:120,enrollments:1200,grades:3464,approved:720,initial:56,current:7,debtors:4,multiple:3,
 first:56,first_success:34,second:22,second_success:15,attempts:78,resolved:49,efficiency:.875,edits:32}
 const tests=Object.entries(expected).map(([rule,v])=>({rule,expected:v,actual:observed[rule],pass:v===observed[rule]}))
 const collisions=conflicts()
 tests.push({rule:'commissions',expected:0,actual:collisions.length,pass:!collisions.length})
 const all={},summary=[]
 for(let q=1;q<=22;q++)all[q]=execute(q,defaults(q))
 for(let q=1;q<=22;q++){
  const r=all[q]
  tests.push(...validate(q,r,observed,all))
  output('q'+String(q).padStart(2,'0'),r)
  summary.push({q,count:r.count,status:r.status})
 }
 const scratchLeft=base.getCollectionNames().filter(n=>n.startsWith('demo_'))
 tests.push({rule:'cleanup',expected:0,actual:scratchLeft.length,pass:!scratchLeft.length})
 output('checks',{observed,collisions,summary,passed:tests.filter(t=>t.pass).length,failed:tests.filter(t=>!t.pass),tests})
}
