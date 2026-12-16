const seed=20270301
const hash=x=>require('crypto').createHash('sha256').update(x).digest('hex')
const key=x=>new ObjectId(hash(seed+':'+x).slice(0,24))
const random=(channel,...ids)=>parseInt(hash([seed,channel,...ids].join(':')).slice(0,8),16)/4294967296
const series=n=>Array.from({length:n},(_,i)=>i)
const shuffle=(a,k)=>a.map((v,i)=>[random(k,i),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])
const words=x=>x.split(' ')
function identities(){
 const stems=words('Аверин Белозёров Верещагин Лобанов Демидов Елизаров Журавлёв Зимин Ильин Руднев Ларионов Матвеев Нестеров Осипов Панкратов Рябов Селиванов Тихонов Устинов Федосеев Харитонов Цветков Чистяков Шилов Юдин Яров Мельников Крылов Воронцов Сафонов Барсуков Ермаков Лыткин Гусев Горшков Логинов Сазонов Зуев Суханов Королёв Баранов Киселёв Котов Кудрявцев Прохоров Третьяков Киреев Дорофеев Жданов Мартынов Макаров Сорокин Игнатов Никифоров Волков Тарасов Фомин Ситников Куликов Князев Борисов Голубев Захаров Зорин')
 function pool(f,n){
  const given=words(f?'Алина Ксения Арина Варвара Дарья Елизавета Софья Екатерина Виктория Вероника Полина Евгения Мария Анастасия Татьяна Яна Ирина Ольга Валерия Ульяна Александра Марина Надежда Светлана Елена Кира Алёна Наталья Василиса Людмила':'Даниил Никита Егор Максим Артём Кирилл Павел Матвей Михаил Константин Илья Олег Дмитрий Александр Роман Николай Семён Антон Денис Григорий Андрей Ярослав Лев Иван Вадим Виктор Сергей Владислав Степан Алексей')
  const middle=words(f?'Ильинична Сергеевна Павловна Романовна Олеговна Андреевна Максимовна Дмитриевна Евгеньевна Вадимовна Игоревна Николаевна Алексеевна Владимировна Аркадьевна Константиновна':'Ильич Сергеевич Павлович Романович Олегович Андреевич Максимович Дмитриевич Евгеньевич Вадимович Игоревич Николаевич Алексеевич Владимирович Аркадьевич Константинович')
  const surnames=shuffle(stems,'family'+f)
  return series(n).map(i=>({family:surnames[i]+(f?'а':''),given:given[i%given.length],patronymic:middle[Math.floor(random('middle',f,i)*middle.length)]}))
 }
 // Фамилия идёт первой. Двухчастные имена и региональные ФИО задаются целиком.
 const fixed='Чэнь Юйхань|Линь Цзяи|Чжао Минсюань|Фарид Юсеф|Наср Карим|Аветисян Нарине|Саркисян Ваган|Керимова Лейла|Рзаев Эльдар|Беридзе Тамар|Кобахидзе Гиорги|Сафина Амина Ринатовна|Галимов Тимур Ильдарович|Сулейманова Лилия Маратовна|Юсупов Айдар Рустемович|Хасанова Дина Азатовна|Магомедов Руслан Шамилевич|Ким Виктория Олеговна|Алиева Зарина Эльдаровна|Ахметов Рамиль Рафаэлевич'.split('|').map(x=>{
  const [family,given,patronymic]=words(x)
  return {family,given,...(patronymic?{patronymic}:{})}
 })
 const a=pool(false,60),b=pool(true,60)
 return [...shuffle([...a.slice(0,50),...b.slice(0,50),...fixed],'names'),...shuffle([...a.slice(50),...b.slice(50)],'staff')]
}
const at=(s,h=12)=>new Date((s.length===5?(s<'09-01'?'2027-':'2026-'):'')+s+'T'+String(h).padStart(2,'0')+':00:00+03:00')
const day=86400000
function generate(){
 const period=(a,b)=>({start:at(a,0),end:at(b,0)})
 const year={_id:key('Y'),label:'2026/2027',cutoff:at('03-02',0),
  modules:['09-01 10-26 11-01','11-01 12-21 12-31','01-09 03-25 04-01','04-01 06-21 07-01'].map((s,i)=>{
   const [a,b,c]=words(s);return {number:i+1,teaching:period(a,b),session:period(b,c)}
  }),windows:[{half:1,period:period('01-10','02-16')},{half:2,period:period('2027-09-01','2027-10-16')}]}
 const people=identities(),foreign=new Set(shuffle(series(120),'international').slice(0,12))
 const no=(x,i)=>x+String(i+1).padStart(3,'0')
 const teachers=series(20).map(i=>({_id:key('T'+i),teacher_no:no('T',i),name:people[120+i]}))
 const courses='Алгоритмический инструментарий|Python для инженерии данных|Нереляционные базы данных|Продвинутый SQL|ETL-процессы|Системы хранения данных|Java и объектно-ориентированное программирование|SQL: моделирование и управление базами данных|Облачные вычисления|MLOps|Семинар наставника|Проект «Дата-хакатон»|Статистическое обучение|Теория вероятностей|Архитектура программных систем|Тестирование программного обеспечения|Глубокое обучение|Анализ требований|Распределённая обработка данных|Командная разработка'.split('|').map((title,i)=>({_id:key('C'+i),code:'C'+String(i+1).padStart(2,'0'),title}))
 const programs=[],students=[],course_offerings=[],enrollments=[]
 const dates=['09-10 09-24 10-14 10-26','11-10 11-20 12-11 12-21','01-20 02-24 03-15 03-25','04-12 04-22 06-10 06-21'].map(words)
 for(const [p,code] of ['DE','DS','SE'].entries()){
  const program_id=key(code),groups=[1,2].map(k=>({group_id:key(code+k),code:code+'-26-'+k}))
  const blocks=[1,2].map(half=>({block_id:key(code+'b'+half),half,count:1,min_credits:3,max_credits:5}))
  const plan=[],local=[]
  programs.push({_id:program_id,code,name:['Инженерия данных','Науки о данных (Data Science)','Системная и программная инженерия'][p],year_id:year._id,study_year:1,groups,plan,blocks})
  const ids=[...[ [1,2,3,4,5,6,8,19],[1,14,3,13,2,6,5,17],[1,7,3,15,16,18,4,20] ][p],9,10,11,12]
  for(const [j,c] of ids.entries()){
   const course_id=courses[c-1]._id, tag=code+'-'+c
   plan.push({course_id,...(j<8?{kind:'required'}:{kind:'elective',block_id:blocks[j<10?0:1].block_id})})
   const m=[1,1,2,2,2,3,3,4,2,2,4,4][j],multi=[5,13,15,17,19,20].includes(c)&&[4,3,7].includes(j)
   const form=c===9||c===11?'pass_fail':j===9||j===11||j===1?'graded_credit':'exam'
   const controls=series(4).map(k=>{
    const module=multi&&k<2?m-1:m,final=k===3
    const kind=final?(form==='exam'?'exam':form==='pass_fail'?'credit':'project'):[['homework','independent','quiz'][c%3],['lab','oral','quiz'][c%3],c%2?'project':'test_paper'][k]
    const offset=final?(m===2?[0,1,2,3,4,4,4,4,7,7][j]:j%2):0
    return {control_id:key(tag+'x'+k),module,kind,weight:(c%2?[10,20,30,40]:[20,20,20,40])[k],final,...(final?{minimum:4}:{}),due_at:new Date(+at(dates[module-1][k],10+j%9)+offset*day)}
   })
   const f={_id:key(tag),course_id,program_id,year_id:year._id,modules:multi?[m-1,m]:[m],teacher_ids:[teachers[c-1]._id],credits:multi&&m===2?7:j===4?5:[4,5,5,5,7,7,7,12,3,5,3,5][j],form,formula:'weighted_sum',rounding:'half_up',pass_min:4,controls,retake_policy:{mode:'replace_controls',control_ids:[controls[3].control_id]}}
   local.push(f);course_offerings.push(f)
  }
  for(let i=p*40;i<p*40+40;i++){
   const u={_id:key('S'+i),student_no:no('S',i),name:people[i],program_id,group_id:groups[Math.floor(i%40/20)].group_id,is_international:foreign.has(i)}
   students.push(u)
   const selected=[...series(8),random('choice',i,1)<.63?8:9,random('choice',i,2)<.44?10:11]
   for(const j of selected) enrollments.push(record(u,local[j],i,j,teachers,year))
  }
 }
 return {academic_years:[year],programs,students,teachers,courses,course_offerings,enrollments}
}
function record(u,f,i,j,teachers,year){
 const teacher_id=f.teacher_ids[0], id=String(f._id), r=(k,t=0)=>random(k,i,id,t)
 const ability=3.3+5.8*Math.sqrt(random('ability',i)),spread=1+random('spread',i)*2.3
 const clip=x=>Math.max(0,Math.min(10,Math.round(x)))
 const preset=i===8&&j===0?[5,4,4,2]:j===0?[[8,7,9,2],[6,7,6,2],[4,4,4,1],[0,0,0,5],[8,7,9,6],[8,7,9,6]][i]:i===2&&j===1?[3,4,4,1]:null
 const results=f.controls.map(({control_id,due_at},k)=>{
  if(due_at>=year.cutoff)return {control_id,state:'planned'}
  const a=r('attendance',k),open=f.modules.at(-1)>2
  const state=preset?'graded':open&&k===1&&(i===6||a<.14)?'review':
   open&&(i===7&&j===5||a<.17&&a>=.14)?'excused':a<.014?'unexcused':'graded'
  const score=preset?preset[k]:clip(ability+1.4*(random('difficulty',id)-.5)+(.7-.42*k)+spread*(r('scores',k)+r('noise',k)-1))
  return {control_id,state,at:due_at,teacher_id,...(state==='graded'?{score}:{})}
 })
 const e={_id:key(i+'@'+id),student_id:u._id,offering_id:f._id,enrolled_at:at('09-01',8),results,status:'active',version:1+results.filter(x=>x.at).length,retakes:[],corrections:[]}
 if(f.modules.at(-1)>2)return e
 function calculate(rows){
  const sum=rows.reduce((a,x,k)=>a+(x.score??0)*f.controls[k].weight,0)
  const blocked=rows.some((x,k)=>(x.score??0)<(f.controls[k].minimum??0))
  const score=Math.min(blocked?3:10,Math.floor((sum+50)/100))
  return {raw:Decimal128((sum/100).toFixed(2)),result:f.form==='pass_fail'?{passed:score>=4}:{score}}
 }
 const signed=new Date(+results[3].at+3600000)
 const sign=(c,at)=>({result:c.result,at,teacher_id})
 const before=calculate(results)
 e.initial=sign(before,signed);e.version++
 let stamp=signed
 if(j===0&&(i===4||i===5)||!preset&&r('fix')<.042&&results[1].state==='graded'){
  const late=i===5||i!==4&&r('late')<.35,k=late?3:1,x=results[k]
  if(x.state==='graded'){
   const old_score=x.score
   x.score+=old_score===10?-1:1
   x.at=new Date(+(late?signed:x.at)+7200000)
   e.corrections.push({control_id:x.control_id,old_score,new_score:x.score,at:x.at,teacher_id,reason:late?'Ошибка переноса в ведомость':'Повторная проверка решения',...(late?{approval_ref:'УО-'+u.student_no+'-'+j}:{})})
   if(late)stamp=x.at
   else e.initial=sign(calculate(results),signed)
   e.version++
  }
 }
 e.calculated=calculate(results);e.current=sign(e.calculated,stamp)
 const pass=()=>e.current.result.passed??(e.current.result.score>=4)
 for(let n=1;n<=2&&!pass();n++){
  const score=preset?(i===2||i===8?2:i===1&&n===1?3:i===3?9:7):clip(ability-1+0.7*n+6*(r('retry',n)-.5))
  const when=new Date(+at(n===1?'01-11':'02-01',9+j%10)+[0,1,2,3,4,0,0,0,7,7][j]*day)
  const x={control_id:results[3].control_id,state:'graded',score,teacher_id,at:when}
  const calculated=calculate([...results.slice(0,3),x])
  const lead=teachers.findIndex(t=>t._id.equals(teacher_id))+1
  const panel={7:[8,9],14:[15,16],13:[11,12],15:[16,17],5:[6,7]}[lead]||series(3).map(v=>v+1).filter(v=>v!==lead).slice(0,2)
  const examiner_ids=[teacher_id,...(n===2?panel.map(v=>teachers[v-1]._id):[])]
  e.retakes.push({number:n,at:when,examiner_ids,replacements:[x],calculated})
  e.current=sign(calculated,when);e.version++
 }
 e.status=pass()?'passed':'debt'
 return e
}
