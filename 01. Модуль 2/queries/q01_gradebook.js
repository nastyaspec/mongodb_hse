Q[1]=p=>run('enrollments',[match({student_id:context(p).u._id}),...withCourse,
 project({course:'$c.code',title:'$c.title',modules:'$f.modules',credits:'$f.credits',form:'$f.form',current:'$current.result',status:1}),
 sort({modules:1,course:1})])
