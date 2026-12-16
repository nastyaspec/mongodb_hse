Q[15]=p=>{
 const level=need(({group:'$group.code',program:'$code',all:{$literal:'all'}})[p.level],'level')
 // Сначала среднее каждого студента. Скрываем обе малые категории вместе.
 return run('programs',[...roster({...p,scope:p.level==='all'?'all':p.scope}),
 set({closed:filter('$period',ne('$$x.status','active'))}),
 project({unit:level,flag:'$s.is_international',average:{$avg:'$closed.current.result.score'},n:{$size:'$closed'},passed:{$size:filter('$closed',eq('$$x.status','passed'))}}),
 {$setWindowFields:{partitionBy:'$unit',output:{foreign:{$sum:{$cond:['$flag',1,0]}},size:{$count:{}}}}},
 set({hidden:{$or:[{$lt:['$foreign',5]},{$lt:[{$subtract:['$size','$foreign']},5]}]}}),
 {$group:{_id:{unit:'$unit',international:{$cond:[{$and:[!!p.split,{$not:['$hidden']}]},'$flag',null]}},
 students:{$sum:1},average:{$avg:'$average'},passed:{$sum:'$passed'},approved:{$sum:'$n'},suppressed:{$first:{$and:[!!p.split,'$hidden']}}}},
 set({success:ratio('$passed','$approved')}),sort({_id:1})])
}
