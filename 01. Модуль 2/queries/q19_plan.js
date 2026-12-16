Q[19]=p=>run('programs',[...planStages(p),...(p.student?[match({'s.student_no':p.student})]:[]),
 project({student:'$s.student_no',program:'$code',valid:1,missing:1,extra:1,violations:1,load:1,earned:1,unfinished:1}),sort({student:1})])
