Q[21]=(p,n)=>mutation(p,n,({e,at,f,teacher_id,session,window})=>{
 const deferred=e.results.some(x=>x.state==="graded"&&x.excused_at instanceof Date&&x.excused_at<session.end&&x.excused_at<=x.at)
 need(!e.initial&&!e.current&&e.status==='active'&&at>=session.start&&at<(deferred?window.start:session.end),'closed or outside session')
 need(e.results.length===f.controls.length&&e.results.every(x=>x.at<=at&&["graded","unexcused"].includes(x.state)),'incomplete')
 const c=calculate(f,e.results)
 need(c&&stamp(c)===stamp(e.calculated)&&stamp(c.result)===stamp(p.expected),'unexpected result')
 const initial={result:c.result,at,teacher_id}
 return {initial,current:initial,status:statusOf(c)}
})
