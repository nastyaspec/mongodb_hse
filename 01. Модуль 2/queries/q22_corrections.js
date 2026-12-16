Q[22]=p=>{
 const {program,u}=context(p)
 return run('enrollments',[match(u?{student_id:u._id}:{'corrections.0':{$exists:true}}),...withCourse,
 ...(p.scope==='all'?[]:[match({'f.program_id':program._id})]),...(p.course?[match({'c.code':p.course})]:[]),
 {$unwind:{path:'$corrections',includeArrayIndex:'position'}},
 ...(p.from||p.to?[match({'corrections.at':{...(p.from?{$gte:new Date(p.from)}:{}),...(p.to?{$lt:new Date(p.to)}:{})}})]:[]),
 ...one('teachers','corrections.teacher_id','t'),...one('students','student_id','s'),
 set({control:{$first:filter('$f.controls',eq('$$x.control_id','$corrections.control_id'))}}),
 sort({'corrections.at':1,_id:1,position:1}),project({student:'$s.student_no',course:'$c.code',kind:'$control.kind',teacher:'$t.name',teacher_no:'$t.teacher_no',change:'$corrections'})])
}
