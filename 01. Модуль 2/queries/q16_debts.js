Q[16]=p=>run('course_offerings',[...population(p),match({'e.status':'debt'}),
 {$group:{_id:'$e.student_id',courses:{$addToSet:'$course.code'}}},set({n:{$size:'$courses'}}),match({n:{$gte:p.minimum||2}}),
 ...one('students','_id','s'),project({student:'$s.student_no',courses:1,n:1}),sort({n:-1,student:1})])
