const correctAction=p=>({e,at,f,control,teacher_id,window})=>{
 need(control&&validScore(p.score)&&typeof p.reason==='string'&&p.reason.trim()&&p.reason.length<=128,'reason or score')
 need(!e.retakes.length&&e.corrections.length<20&&at<window.start,'locked')
 const x=need(e.results.find(r=>r.control_id.equals(control.control_id)),'control')
 need(x.state==='graded'&&x.score!==p.score&&at>=x.at&&(!e.corrections.length||at>=e.corrections.at(-1).at),'invalid change')
 if(e.initial)need(typeof p.approval_ref==='string'&&p.approval_ref.trim()&&at>e.current.at&&teacher_id.equals(e.initial.teacher_id),'permission')
 const edit={control_id:x.control_id,old_score:x.score,new_score:p.score,reason:p.reason,teacher_id,at,...(e.initial?{approval_ref:p.approval_ref}:{})}
 Object.assign(x,{score:p.score,at,teacher_id})
 const calculated=calculate(f,e.results)
 return {results:e.results,corrections:[...e.corrections,edit],...(calculated?{calculated}:{}),
  ...(e.initial?{current:{result:calculated.result,at,teacher_id},status:statusOf(calculated)}:{})}
}
Q[11]=(p,n)=>mutation(p,n,correctAction(p))
