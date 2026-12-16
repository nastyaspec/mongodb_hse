function sheet(p){
 const {program,f,t}=courseContext(p)
 need(t,'teacher')
 const group=p.group?need(program.groups.find(g=>g.code===p.group),'group').group_id:null
 return [match({offering_id:f._id}),...one('students','student_id','s'),...(group?[match({'s.group_id':group})]:[])]
}
Q[8]=p=>run('enrollments',[...sheet(p),project({student:'$s.student_no',name:'$s.name',results:1,current:'$current.result',status:1,version:1}),sort({student:1})])
