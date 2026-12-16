// Проверка начинается с когорты, чтобы не потерять студента с пустой книжкой.
function planStages(p){
 return [...roster(p),join('course_offerings','_id','catalog','program_id'),
  set({expected:map(filter('$catalog',{$in:[halfExpr('$$x'),halves(p)]}),'$$x.course_id'),
   actual:'$period.f.course_id',required:map(filter('$plan',eq('$$x.kind','required')),'$$x.course_id'),
   load:{$sum:'$period.f.credits'},earned:{$sum:map('$period',{$cond:[eq('$$x.status','passed'),'$$x.f.credits',0]})}}),
  set({missing:{$setDifference:[{$setIntersection:['$expected','$required']},'$actual']},
   extra:{$setDifference:['$actual',{$setIntersection:['$expected','$plan.course_id']}]},
   violations:filter(filter('$blocks',{$in:['$$x.half',halves(p)]}),{$let:{
    vars:{selected:{$filter:{input:'$period',as:'a',cond:{$in:['$$a.f.course_id',{$map:{input:{$filter:{input:'$plan',as:'b',cond:eq('$$b.block_id','$$x.block_id')}},as:'b',in:'$$b.course_id'}}]}}}},
    in:{$or:[ne({$size:'$$selected'},'$$x.count'),{$lt:[{$sum:'$$selected.f.credits'},'$$x.min_credits']},{$gt:[{$sum:'$$selected.f.credits'},'$$x.max_credits']}]}}}),
   unfinished:{$size:filter('$period',eq('$$x.status','active'))}}),
  set({valid:{$and:[eq({$size:'$missing'},0),eq({$size:'$extra'},0),eq({$size:'$violations'},0),
   eq({$size:'$rows'},{$size:'$fs'}),eq({$size:'$period'},{$size:{$setUnion:['$actual',[]]}}),
   eq({$size:filter('$items',ne('$$x.f.program_id','$_id'))},0),{$gt:['$load',0]}]}})]
}
function ratingPipeline(p,personal){
 const total=k=>({$sum:map('$period',{$multiply:['$$x.f.credits',points('$$x.'+k+'.result')]})})
 // Сначала одна строка на студента. Частоты нагрузок вычисляются до разворота двух версий.
 return [...planStages({...p,scope:'program',halves:[p.half]}),
  project({student:'$s.student_no',load:1,valid:1,unfinished:1,missing:1,violations:1,extra:1,
   versions:[{kind:'before',K:total('calculated')},{kind:'after',K:total('current')}]}),
  {$facet:{issues:[match({$or:[{valid:false},{unfinished:{$gt:0}}]}),{$unset:'versions'}],
   rows:[{$group:{_id:'$load',frequency:{$sum:1},people:{$push:'$$ROOT'}}},sort({_id:1}),
    {$group:{_id:null,peak:{$max:'$frequency'},buckets:{$push:'$$ROOT'}}},
    set({modes:map(filter('$buckets',eq('$$x.frequency','$peak')),'$$x._id')}),
    {$unwind:'$buckets'},{$unwind:'$buckets.people'},
    {$replaceWith:{$mergeObjects:['$buckets.people',{M:{$min:'$modes'},modes:'$modes',multimodal:{$gt:[{$size:'$modes'},1]}}]}},
    {$unwind:'$versions'},
    set({kind:'$versions.kind',K:'$versions.K',coefficient:{$divide:[{$toDecimal:{$min:['$load','$M']}},'$load']},
     score:{$divide:[{$toDecimal:{$multiply:['$versions.K',{$min:['$load','$M']}]}},'$load']}}),
    {$setWindowFields:{partitionBy:'$kind',sortBy:{score:-1},output:{start:{$rank:{}},size:{$count:{},window:{documents:['unbounded','unbounded']}}}}},
    {$setWindowFields:{partitionBy:{v:'$kind',s:'$score'},output:{ties:{$count:{}}}}},
    set({end:{$subtract:[{$add:['$start','$ties']},1]}}),
    ...(personal?[match({student:p.student})]:[]),
    {$group:{_id:'$student',size:{$first:'$size'},M:{$first:'$M'},modes:{$first:'$modes'},multimodal:{$first:'$multimodal'},load:{$first:'$load'},coefficient:{$first:'$coefficient'},
     pairs:{$push:{k:'$kind',v:{K:'$K',score:'$score',start:'$start',end:'$end'}}}}},
    {$replaceWith:{$mergeObjects:['$$ROOT',{$arrayToObject:'$pairs'}]}},{$unset:'pairs'},
    sort({'after.start':1,_id:1})]}}]
}
function rating(p,personal){
 const {program}=context(p)
 const data=run('programs',ratingPipeline(p,personal))[0]
 if(data.issues.length)return [{error:'incomplete',program:program.code,issues:data.issues}]
 return data.rows
}
