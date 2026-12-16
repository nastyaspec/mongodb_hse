// Конструкторы закрытых BSON-схем. Необязательные поля перечисляем отдельно.
const O={bsonType:'objectId'}, D={bsonType:'date'}, B={bsonType:'bool'}
const S={bsonType:'string',minLength:1,maxLength:128,pattern:'\\S'}
const int=(minimum=1,maximum=2147483647)=>({bsonType:'int',minimum,maximum})
const choice=s=>({enum:s.split(' ')})
const obj=(properties,opt=[])=>({bsonType:'object',properties,
  required:Object.keys(properties).filter(k=>!opt.includes(k)),additionalProperties:false})
const arr=(items,minItems=1,maxItems=2147483647)=>({bsonType:'array',items,minItems,maxItems,uniqueItems:true})
const idScore=int(0,10), modNo=int(1,4), half=int(1,2)
const nameSchema=obj({family:S,given:S,patronymic:S},['patronymic'])
const period=obj({start:D,end:D})
const outcome={oneOf:[obj({score:idScore}),obj({passed:B})]}
const calc=obj({raw:{bsonType:'decimal',minimum:0,maximum:10},result:outcome})
const signed=obj({result:outcome,at:D,teacher_id:O})
const mark=obj({control_id:O,state:choice('graded'),score:idScore,at:D,teacher_id:O,excused_at:D},['excused_at'])
const missingEntry=state=>obj({control_id:O,state:choice(state),at:D,teacher_id:O,excused_at:D},['teacher_id','excused_at'])
const entry={oneOf:[mark,missingEntry('review excused unexcused'),obj({control_id:O,state:choice('planned')})]}
const attempt=obj({number:half,at:D,examiner_ids:arr(O,1,20),
  replacements:arr({oneOf:[mark,missingEntry('unexcused')]},1,12),calculated:calc})
const correction=obj({control_id:O,old_score:idScore,new_score:idScore,at:D,teacher_id:O,reason:S,approval_ref:S},['approval_ref'])
const control=obj({control_id:O,kind:choice('homework independent test_paper quiz lab project oral exam credit'),
  module:modNo,due_at:D,weight:int(1,100),minimum:int(1,10),final:B},['minimum'])
const schemas={
 academic_years:{label:{...S,pattern:'^[0-9]{4}/[0-9]{4}$'},cutoff:D,
  modules:arr(obj({number:modNo,teaching:period,session:period}),4,4),
  windows:arr(obj({half,period}),2,2)},
 programs:{code:S,name:S,year_id:O,study_year:int(),groups:arr(obj({group_id:O,code:S})),
  plan:arr({oneOf:[obj({course_id:O,kind:choice('required')}),obj({course_id:O,kind:choice('elective'),block_id:O})]}),
  blocks:arr(obj({block_id:O,half,count:int(),min_credits:int(),max_credits:int()}),0)},
 students:{student_no:S,name:nameSchema,program_id:O,group_id:O,is_international:B},
 teachers:{teacher_no:S,name:nameSchema},
 courses:{code:S,title:S},
 course_offerings:{program_id:O,year_id:O,course_id:O,modules:arr(modNo,1,4),teacher_ids:arr(O,1,6),
  credits:int(1,12),form:choice('exam graded_credit pass_fail'),formula:choice('weighted_sum'),
  rounding:choice('half_up'),pass_min:int(4,4),controls:arr(control,1,12),
  retake_policy:obj({mode:choice('replace_controls'),control_ids:arr(O,1,12)})},
 enrollments:{student_id:O,offering_id:O,enrolled_at:D,results:arr(entry,1,12),
  calculated:calc,initial:signed,current:signed,status:choice('active passed debt'),
  retakes:arr(attempt,0,2),corrections:arr(correction,0,20),version:int()}
}
const eq=(a,b)=>({$eq:[a,b]}), and=(...a)=>({$and:a}), size=a=>({$size:a})
const distinct=a=>eq(size(a),size({$setUnion:[a,[]]}))
const every=(input,condition)=>({$allElementsTrue:[{$map:{input,as:'x',in:condition}}]})
const exists=a=>({$ne:[{$type:a},'missing']})
const validPeriod=p=>({$lt:[p+'.start',p+'.end']})
const nextYear=i=>({$convert:{input:{$substrCP:['$label',i,4]},to:'int',onError:-1}})
const policy='$retake_policy.control_ids'
const selected={$in:['$$x.control_id',policy]}
const ordered=(a,b)=>every({$range:[1,size(a)]},{$lte:[{$arrayElemAt:[b,{$subtract:['$$x',1]}]},{$arrayElemAt:[a,'$$x']}]})
const closed={$ne:['$status','active']}
const rules={
 academic_years:and(eq(nextYear(5),{$add:[nextYear(0),1]}),eq('$modules.number',[1,2,3,4]),
   eq('$windows.half',[1,2]),ordered('$modules.teaching.start','$modules.session.end'),
   ordered('$windows.period.start','$windows.period.end'),
   every('$modules',and(validPeriod('$$x.teaching'),validPeriod('$$x.session'),{$lte:['$$x.teaching.end','$$x.session.start']})),
   every('$windows',validPeriod('$$x.period'))),
 programs:and(...['$groups.group_id','$groups.code','$plan.course_id','$blocks.block_id'].map(distinct),
   {$setIsSubset:['$plan.block_id','$blocks.block_id']},every('$blocks',{$lte:['$$x.min_credits','$$x.max_credits']})),
 course_offerings:and(distinct('$controls.control_id'),ordered('$modules','$modules'),
   eq({$sum:'$controls.weight'},100),eq(size({$filter:{input:'$controls',as:'x',cond:'$$x.final'}}),1),
   {$setIsSubset:['$controls.module','$modules']},{$setIsSubset:[policy,'$controls.control_id']},
   every('$controls',and({$or:[selected,{$not:[{$or:['$$x.final',exists('$$x.minimum')]}]}]},
     {$or:[{$not:['$$x.final']},eq('$$x.module',{$max:'$modules'})]})),
   {$gte:[{$sum:{$map:{input:'$controls',as:'x',in:{$cond:[selected,'$$x.weight',0]}}}},35]}),
 enrollments:and(distinct('$results.control_id'),eq(exists('$initial'),closed),eq(exists('$current'),closed),
   {$or:[eq('$status','active'),and(exists('$calculated'),eq(eq('$status','passed'),
      {$ifNull:['$current.result.passed',{$gte:['$current.result.score',4]}]}))]},
   {$or:[closed,eq(size('$retakes'),0)]},
   eq('$retakes.number',{$range:[1,{$add:[size('$retakes'),1]}]}),
   every('$retakes',and(distinct('$$x.replacements.control_id'),
     {$setIsSubset:['$$x.replacements.control_id','$results.control_id']},
     {$in:['$initial.teacher_id','$$x.examiner_ids']},
     {$cond:[eq('$$x.number',1),eq(size('$$x.examiner_ids'),1),{$gte:[size('$$x.examiner_ids'),3]}]})),
   every('$corrections',and({$ne:['$$x.old_score','$$x.new_score']},{$in:['$$x.control_id','$results.control_id']})))
}
function validator(n){
 const schema={$jsonSchema:obj({_id:O,...schemas[n]},n==='enrollments'?['calculated','initial','current']:[])}
 // Сначала проверяем типы, чтобы выражения над массивами были определены.
 return rules[n]?{$and:[schema,{$expr:{$cond:[{$and:Object.entries(schemas[n]).filter(([,v])=>v.bsonType==="array").map(([k])=>({$isArray:"$"+k}))},rules[n],false]}}]}:schema
}
