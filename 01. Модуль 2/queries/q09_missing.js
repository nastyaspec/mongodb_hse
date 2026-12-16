Q[9]=p=>{
 const {control:c,y}=courseContext(p)
 need(c,'element')
 const stamp=p.date?new Date(p.date):new Date(+y.cutoff-1)
 need(stamp<y.cutoff&&stamp>=y.modules[0].teaching.start,'date')
 return run('enrollments',[...sheet(p),match({results:{$elemMatch:{control_id:c.control_id,state:{$ne:'graded'}}}}),
 set({entry:{$first:filter('$results',eq('$$x.control_id',c.control_id))}}),
 project({student:'$s.student_no',state:'$entry.state',deadline:{$literal:c.due_at},overdue:{$literal:c.due_at<stamp}}),sort({student:1})])
}
