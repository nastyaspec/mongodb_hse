Q[3]=p=>run('enrollments',[...details(p),set({done:filter('$controls',{$in:['$$x.effective.state',['graded','unexcused']]})}),
 set({weight:{$sum:'$done.weight'},blocked:map(filter('$done',{$or:[
  {$lt:[{$ifNull:['$$x.effective.score',0]},{$ifNull:['$$x.minimum',0]}]},
  {$and:['$$x.final',eq('$$x.effective.state','unexcused')]}]}),'$$x.control_id')}),
 project({course:1,weight:1,blocked:1,ready:eq('$weight',100),
  accumulated:{$cond:['$weight',{$divide:[{$toDecimal:{$sum:map('$done',{$multiply:['$$x.weight',{$ifNull:['$$x.effective.score',0]}]})}},100]},null]}})])
