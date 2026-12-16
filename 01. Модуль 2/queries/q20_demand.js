Q[20]=p=>{
 const {y,program}=context(p)
 return run('programs',[match(p.scope==='all'?{study_year:p.study_year,year_id:y._id}:{_id:program._id}),
 join('students','_id','eligible','program_id'),{$unwind:'$plan'},match({'plan.kind':'elective'}),
 ...one('course_offerings','_id','f','program_id'),match({$expr:{$and:[eq('$f.course_id','$plan.course_id'),{$in:[halfExpr('$f'),halves(p)]}]}}),
 join('enrollments','f._id','chosen','offering_id'),...one('courses','f.course_id','c'),
 project({program:'$code',course:'$c.code',eligible:{$size:'$eligible'},chosen:{$size:{$setIntersection:['$chosen.student_id','$eligible._id']}}}),
 set({share:ratio('$chosen','$eligible')}),sort({program:1,chosen:-1,course:1})])
}
