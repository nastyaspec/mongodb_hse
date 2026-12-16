Q[18]=(p,n='enrollments')=>run('course_offerings',[...population(p,n),
 ...(p.course?[match({'course.code':p.course})]:[]),match({'e.initial':{$exists:true},$expr:{$not:[pass('$e.calculated.result')]}}),
 set({tries:{$size:'$e.retakes'},success:eq('$e.status','passed')}),
 {$group:{_id:null,debts:{$sum:1},participants:countIf({$gt:['$tries',0]}),second:countIf(eq('$tries',2)),
 first_success:countIf({$and:['$success',eq('$tries',1)]}),second_success:countIf({$and:['$success',eq('$tries',2)]}),
 attempts:{$sum:'$tries'},resolved:countIf('$success'),remaining:countIf({$not:['$success']})}},
 project({debts:1,participants:1,second:1,first_success:1,second_success:1,attempts:1,resolved:1,remaining:1,
 overall:ratio('$resolved','$debts'),among_participants:ratio('$resolved','$participants')})])
