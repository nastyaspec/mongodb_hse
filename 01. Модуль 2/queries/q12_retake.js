Q[12]=(p,n)=>mutation(p,n,({e,at,f,teacher_id,window})=>{
 need(e.status==='debt'&&!passed(e.current.result)&&teacher_id.equals(e.initial.teacher_id),'no debt')
 need(p.number===e.retakes.length+1&&p.number<=2&&at>e.current.at&&at>=window.start&&at<window.end,'attempt')
 const localDay=d=>Math.floor((+d+10800000)/86400000)
 if(p.number===2)need(localDay(at)-localDay(e.current.at)>=5,'interval')
 const examiner_ids=p.examiners.map(teacher_no=>lookupOne('teachers',{teacher_no})._id)
 need(new Set(examiner_ids.map(String)).size===examiner_ids.length&&examiner_ids.some(x=>x.equals(teacher_id))&&
   (p.number===1?examiner_ids.length===1:examiner_ids.length>=3),'commission')
 const keys=f.retake_policy.control_ids
 need(Array.isArray(p.scores)&&p.scores.length===keys.length&&p.scores.every(x=>x==='unexcused'||validScore(x)),'scores')
 const replacements=keys.map((control_id,i)=>({control_id,at,teacher_id,...(p.scores[i]==='unexcused'?{state:'unexcused'}:{state:'graded',score:p.scores[i]})}))
 const history=[...e.results,...e.retakes.flatMap(x=>x.replacements),...replacements]
 const calculated=calculate(f,f.controls.map(c=>history.filter(x=>x.control_id.equals(c.control_id)).at(-1)))
 return {retakes:[...e.retakes,{number:p.number,at,examiner_ids,replacements,calculated}],
  current:{result:calculated.result,at,teacher_id},status:statusOf(calculated)}
})
