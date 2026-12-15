const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),ts=require('typescript'),cache={};
function load(file){const f=path.extname(file)?file:file+'.ts';if(cache[f])return cache[f].exports;const m={exports:{}};cache[f]=m;if(f.endsWith('.json'))return m.exports=JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));new Function('exports','require',ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020}}).outputText)(m.exports,n=>n.startsWith('@/')?load(n.slice(2)):require(n));return m.exports}
const lib=load('lib/levelTest'),out=[],check=(name,ok)=>{assert(ok,name);out.push(name)};
const baseline='5e4c560105ea735af294ab42bab670ae4a666154';
const show=file=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show',baseline+':'+file],{cwd:root,encoding:'utf8'});
const previous={exports:{}};new Function('exports','require',ts.transpileModule(show('lib/levelTest.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020}}).outputText)(previous.exports,n=>n.startsWith('@/')?load(n.slice(2)):require(n));
const old=previous.exports;
for(const g of lib.LEVEL_TEST_GRADES)for(const form of ['A','B']){
 const t=lib.findLevelTest(g.grade,form),items=lib.orderedItems(t),all=Object.fromEntries(items.map(q=>[q.id,q.answer]));
 check(`${g.slug}${form}: 구조`,lib.levelTestProblems(t).length===0);
 check(`${g.slug}${form}: 전부 정답100`,lib.scoreLevelTest(t,all).total===100);
 check(`${g.slug}${form}: 무응답0`,lib.scoreLevelTest(t,{}).total===0);
 if(['e6','h1','h2','h3'].includes(g.slug)) continue; // 개정·과거정의 보존은 test-level-test-high-revision.cjs에서 검증

 if(g.slug!=='m3'){
  check(`${g.slug}${form}: 원본 JSON 보존`,JSON.stringify(JSON.parse(show(`data/level-tests/${g.slug}-${form}.json`)))===JSON.stringify(t));
  for(const a of [all,{},Object.fromEntries(items.filter(q=>q.type==='mc').map(q=>[q.id,q.answer]))]){
   const now=lib.scoreLevelTest(t,a),before=old.scoreLevelTest(t,a);
   check(`${g.slug}${form}: 기존 점수·정오 판정 회귀`,JSON.stringify(now)===JSON.stringify(before));
  }
  for(const p of [0,34,35,59,60,79,80,84,85,100])check(`${g.slug}${form}: ${p}점 기존 추천 유지`,JSON.stringify(lib.recommendLevel(form,p,g.grade))===JSON.stringify(old.recommendLevel(form,p,g.grade)));
  continue;
 }
 check(`${form}: 문항25/100점`,items.length===25&&items.reduce((s,q)=>s+q.points,0)===100);
 check(`${form}: 개정 표시`,t.revision==='2026-12-04');
 for(const q of items){
  if(q.type==='mc')for(let a=0;a<4;a++)check(`${form}${q.id}: 보기${a+1}`,lib.isItemCorrect(q,{[q.id]:a})===(a===q.answer));
  else {
   check(`${form}${q.id}: 부분점수 기준 존재`,q.rubric.length>0);
   for(const a of [q.answer,...(q.accept||[])])check(`${form}${q.id}: 대체답`,lib.isItemCorrect(q,{[q.id]:a}));
   if(q.writingWords)for(const a of [q.answer,...(q.accept||[])])check(`${form}${q.id}: 단어수`,a.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g).length===q.writingWords);
   for(let p=0;p<=4;p++){
    const score=lib.scoreLevelTest(t,{[q.id]:'partial answer'},{[q.id]:p});
    check(`${form}${q.id}: 부분 ${p}점`,score.total===p&&score.itemScores[q.id]===p&&score.correctIds.includes(q.id)===(p===4));
   }
   check(`${form}${q.id}: boolean 레거시`,lib.levelTestItemPoints(q,{}, {[q.id]:true})===4&&lib.levelTestItemPoints(q,{[q.id]:q.answer},{[q.id]:false})===0);
   for(const v of [-1,5,1.5,'2',null,{}])check(`${form}${q.id}: 유효하지 않은 점수`,!lib.validLevelTestOverrides(t,{[q.id]:v}));
   const other=[...t.passages.map(p=>p.text),...items.filter(x=>x.id!==q.id).flatMap(x=>[x.prompt,x.stimulus||'',x.hint||'',...(x.choices||[])])].join(' ').toLowerCase();
   const pattern=new RegExp('(?:^|[^a-z])'+lib.normalizeWritten(q.answer).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z])');
   check(`${form}${q.id}: 다른 문항에 답 원문 없음`,!pattern.test(other));
  }
 }
 check(`${form}: 객관식 부분점수 차단`,!lib.validLevelTestOverrides(t,{v1:2}));
 const reading=items.filter(q=>q.section==='reading');
 for(const p of t.passages){const positions=reading.map((q,i)=>q.passageId===p.id?i:-1).filter(i=>i>=0);check(`${form}${p.id}: 연속된 독해 번호`,positions.at(-1)-positions[0]+1===positions.length)}
 const mc=Object.fromEntries(items.filter(q=>q.type==='mc').map(q=>[q.id,q.answer]));
 const mcScore=lib.scoreLevelTest(t,mc);
 check(`${form}: 쓰기0점 추천 보류`,lib.recommendLevel(form,mcScore.percent,'중3',mcScore).band==='추가 확인 필요');
 const good=lib.scoreLevelTest(t,all);
 check(`${form}: 전체수행 후보 표시`,lib.recommendLevel(form,good.percent,'중3',good).band.endsWith(' 후보'));
}
const b=lib.findLevelTest('중3','B'),vg=Object.fromEntries(b.items.filter(q=>['vocab','grammar'].includes(q.section)).map(q=>[q.id,q.answer]));
const vgScore=lib.scoreLevelTest(b,vg);check('B 어휘문법60점만으로 상위 판정 금지',vgScore.total===60&&lib.recommendLevel('B',60,'중3',vgScore).band==='추가 확인 필요');
check('B24 배열 제거',!b.items.find(q=>q.id==='w3').prompt.includes('배열'));
const allB=Object.fromEntries(b.items.map(q=>[q.id,q.answer]));
for(const [manual,expected] of [[{w1:4,w2:4,w3:0,w4:0},'추가 확인 필요'],[{w1:4,w2:0,w3:2,w4:2},'고급 · 선행 검토 후보'],[{w1:4,w2:0,w3:1,w4:3},'추가 확인 필요']]){
 const s=lib.scoreLevelTest(b,allB,manual);check('B 영작 수행 조건 '+JSON.stringify(manual),lib.recommendLevel('B',s.percent,'중3',s).band===expected);
}
const lowReading={...allB};for(const q of b.items.filter(q=>q.section==='reading').slice(3))delete lowReading[q.id];
const lowReadingScore=lib.scoreLevelTest(b,lowReading);check('B 총점이 높아도 독해12점이면 선행 보류',lowReadingScore.total>=80&&lib.recommendLevel('B',lowReadingScore.percent,'중3',lowReadingScore).band==='추가 확인 필요');


const a2=lib.findLevelTest('중3','A'),onlyForms=Object.fromEntries(a2.items.filter(q=>q.type==='mc'||q.id==='w1'||q.id==='w2').map(q=>[q.id,q.answer])),onlyFormsScore=lib.scoreLevelTest(a2,onlyForms);
check('A 단어·형태변환만으로 문장 영작 충족 불가',onlyFormsScore.total===92&&lib.recommendLevel('A',92,'중3',onlyFormsScore).band==='추가 확인 필요');
const w4=b.items.find(q=>q.id==='w4');
check('B25 네 가지 관사·명사 조합',w4.accept.length===3);
check('A6 정의에 맞는 유해한의 뜻',a2.items.find(q=>q.id==='v6').answer===1&&a2.items.find(q=>q.id==='v6').choices[1]==='harmful');
check('B12 출발 완료 의미 명시',b.items.find(q=>q.id==='g4').prompt.includes('떠난 뒤'));
check('A24 관계절 중복 목적어 거부',!lib.isItemCorrect(a2.items.find(q=>q.id==='w3'),{w3:'This is the bag which my aunt made it.'}));
check('A25 잠들다를 별도 조건으로 구별',!lib.isItemCorrect(a2.items.find(q=>q.id==='w4'),{w4:'I was so tired that I fell asleep early.'}));
check('B23 단순 과거형 거부',!lib.isItemCorrect(b.items.find(q=>q.id==='w2'),{w2:'began'}));
for(const answer of ['The movie made me to cry.','The movie make me cry.','The movie made I cry.'])check('B25 사역동사 문법 오답 거부 '+answer,!lib.isItemCorrect(w4,{w4:answer}));
check('B24 소문자·끝 문장부호 정규화',lib.isItemCorrect(b.items.find(q=>q.id==='w3'),{w3:'if i were you i would change the plan!'}));

async function apiChecks(){
 let stored,changes,unauthorized=false;
 const user={id:'fake-test-owner'};
 const db={auth:{getUser:async()=>({data:{user:unauthorized?null:user},error:null})},from:()=>{
  const chain={select(){return chain},eq(){return chain},maybeSingle:async()=>({data:stored,error:null}),insert(values){changes=values;return chain},update(values){changes=values;return chain},single:async()=>({data:stored?{...stored,...changes}:{id:'fake-test-result'},error:null})};return chain;
 }};
 function route(file){const m={exports:{}};new Function('exports','require',ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText)(m.exports,n=>n==='next/server'?{NextResponse:{json:(body,options)=>({body,status:options?.status||200})}}:n==='@/lib/supabaseServer'?{createClient:async()=>db}:n.startsWith('@/')?load(n.slice(2)):require(n));return m.exports}
 const post=route('app/api/level-tests/results/route.ts'),patch=route('app/api/level-tests/results/[id]/route.ts');
 const answers=Object.fromEntries(b.items.map(q=>[q.id,q.answer]));
 let res=await post.POST({json:async()=>({test_id:'m3-B',student_name:'가상 검수',mode:'paper',answers,overrides:{w3:2}})});
 check('POST 실제 핸들러 부분점수 계산',res.status===200&&changes.score.total===98&&changes.overrides.w3===2&&changes.score.itemScores.w3===2);
 stored={id:'fake-test-result',...changes};
 res=await patch.PATCH({json:async()=>({overrides:{w3:1}})},{params:{id:'fake-test-result'}});
 check('PATCH 실제 핸들러 부분점수 재계산',res.status===200&&changes.score.total===97&&res.body.data.overrides.w3===1);
 res=await post.POST({json:async()=>({test_id:'m3-B',student_name:'가상 검수',answers,overrides:{w3:99}})});
 check('API 배점 범위 밖 거부',res.status===400);
 unauthorized=true;res=await post.POST({json:async()=>({})});check('API 비로그인 차단 유지',res.status===401);
 console.log(JSON.stringify({passed:out.length,checks:out}));
}
apiChecks().catch(e=>{console.error(e);process.exitCode=1});
