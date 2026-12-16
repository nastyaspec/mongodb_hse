Q[4]=p=>{
 const {u,y}=context(p)
 return run('enrollments',[match({student_id:u._id,status:'debt'}),...withCourse,
 set({window:{$arrayElemAt:[y.windows,{$subtract:[halfExpr('$f'),1]}]},remaining:{$subtract:[2,{$size:'$retakes'}]}}),
 project({course:'$c.code',title:'$c.title',current:'$current.result',remaining:1,period:'$window.period',
 available:{$and:[{$gt:['$remaining',0]},{$lte:['$window.period.start',new Date(+y.cutoff-1)]},{$gte:['$window.period.end',y.cutoff]}]}}),sort({course:1})])
}
