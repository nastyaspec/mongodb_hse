// Для каждого элемента последняя замена имеет приоритет над исходной работой.
function details(p){
 const {u,f}=courseContext(p)
 return [match({student_id:u._id,offering_id:f._id}),...withCourse,
 set({history:{$reduce:{input:'$retakes',initialValue:'$results',in:{$concatArrays:['$$value','$$this.replacements']}}}}),
 project({course:'$c.title',controls:{$map:{input:'$f.controls',as:'c',in:{$mergeObjects:['$$c',{
   original:{$first:filter('$results',eq('$$x.control_id','$$c.control_id'))},
   effective:{$last:filter('$history',eq('$$x.control_id','$$c.control_id'))}}]}}}})]
}
Q[2]=p=>run('enrollments',details(p))
