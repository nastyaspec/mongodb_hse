Q[10]=(p,n)=>mutation(p,n,({e,at,f,control,teacher_id,session,window})=>{
 need(e.status==='active'&&control&&validScore(p.score),'state or score')
 const x=need(e.results.find(r=>r.control_id.equals(control.control_id)),'control')
 const deferred=x.state==="excused"||x.state==="review"&&x.excused_at instanceof Date
 if(deferred)need((x.excused_at||x.at)<session.end&&(x.excused_at||x.at)<=at,"absence date")
 need(['review','planned','excused'].includes(x.state)&&at>=control.due_at&&at>=(x.at||control.due_at)&&at<(deferred?window.start:session.end),'not open')
 if(x.state==='excused')x.excused_at=x.at
 Object.assign(x,{state:'graded',score:p.score,teacher_id,at})
 const calculated=calculate(f,e.results)
 return {results:e.results,...(calculated?{calculated}:{})}
})
