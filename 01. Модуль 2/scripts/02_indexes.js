const indexes={
 academic_years:[['uq_year','label']],
 programs:[['uq_program','code year_id study_year']],
 students:[['uq_student','student_no'],['ix_cohort','program_id group_id']],
 teachers:[['uq_teacher','teacher_no']],
 courses:[['uq_course','code']],
 course_offerings:[['uq_delivery','program_id course_id'],['ix_teacher_year','teacher_ids year_id']],
 enrollments:[['uq_enrollment','student_id offering_id'],['ix_sheet','offering_id student_id'],['ix_debt','student_id']]
}
function specs(n){
 return indexes[n].map(([name,fields])=>({name,key:Object.fromEntries(fields.split(' ').map(k=>[k,1])),
   ...(name.startsWith('uq_')?{unique:true}:{}),...(name==='ix_debt'?{partialFilterExpression:{status:'debt'}}:{})}))
}
