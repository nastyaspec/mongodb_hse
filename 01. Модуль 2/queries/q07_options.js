Q[7]=(p,n='enrollments')=>{
 const {program,u}=context(p),b=need(program.blocks.find(x=>x.half===p.half),'block')
 return run('programs',[match({_id:program._id}),set({choices:map(filter('$plan',eq('$$x.block_id',b.block_id)),'$$x.course_id')}),
  join('course_offerings','_id','catalog','program_id'),
  {$lookup:{from:n,pipeline:[match({student_id:u._id}),project({offering_id:1})],as:'taken'}},
  set({pool:filter('$catalog',{$in:['$$x.course_id','$choices']})}),
  set({used:filter('$pool',{$in:['$$x._id','$taken.offering_id']})}),
  {$unwind:'$pool'},match({$expr:{$and:[{$lt:[{$size:'$used'},b.count]},{$not:[{$in:['$pool._id','$taken.offering_id']}]},
   {$lte:[{$add:[{$sum:'$used.credits'},'$pool.credits']},b.max_credits]},
   {$gte:[{$add:[{$sum:'$used.credits'},'$pool.credits']},b.min_credits]}]}}),
  ...one('courses','pool.course_id','c'),project({offering:'$pool._id',course:'$c.code',title:'$c.title',credits:'$pool.credits',slots:{$subtract:[b.count,{$size:'$used'}]}}),sort({course:1})])
}
