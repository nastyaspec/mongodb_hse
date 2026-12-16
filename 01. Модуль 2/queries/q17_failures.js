Q[17]=p=>run('course_offerings',[...population(p),match({'e.initial':{$exists:true}}),
 {$group:{_id:'$course.code',total:{$sum:1},failed:countIf({$not:[pass('$e.calculated.result')]})}},
 match({total:{$gte:p.min_rows||1}}),set({share:ratio('$failed','$total')}),
 {$setWindowFields:{sortBy:{share:-1},output:{place:{$rank:{}}}}},match({place:{$lte:p.limit||20}}),sort({place:1,_id:1})])
