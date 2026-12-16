Q[13]=p=>run('enrollments',[...sheet(p),match({current:{$exists:true}}),
 {$group:{_id:'$current.result',n:{$sum:1}}},{$setWindowFields:{output:{total:{$sum:'$n'}}}},
 set({share:ratio('$n','$total')}),sort({_id:1})])
