Q[5]=p=>{
 const {u,f}=courseContext(p)
 return run('enrollments',[match({student_id:u._id,offering_id:f._id}),join('teachers','retakes.examiner_ids','staff'),
 project({initial:1,current:1,attempts:{$map:{input:'$retakes',as:'a',in:{$mergeObjects:['$$a',{examiners:filter('$staff',{$in:['$$x._id','$$a.examiner_ids']})}]}}}})])
}
