const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),ts=require('typescript'),cache={};
function load(file){const f=path.extname(file)?file:file+'.ts';if(cache[f])return cache[f].exports;const m={exports:{}};cache[f]=m;if(f.endsWith('.json'))return m.exports=JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));new Function('exports','require',ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText)(m.exports,n=>n.startsWith('@/')?load(n.slice(2)):require(n));return m.exports}
const l=load('lib/levelTest'),a=load('lib/levelTestAnalysis'),r=load('lib/levelTestParentReport');
let passed=0;const checks=[];function check(label,value){assert(value,label);passed++;checks.push(label)}
const changed=new Set(['e6','h1','h2','h3']);
const original=id=>JSON.parse(cp.execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show','7c74c9b7ffdd7e7d45fbb8b82fd734e239914b08:data/level-tests/'+id+'.json'],{cwd:root,encoding:'utf8'}));
for(const grade of l.LEVEL_TEST_GRADES)for(const form of ['A','B']){
 const id=grade.slug+'-'+form,t=l.findLevelTest(grade.grade,form),all=Object.fromEntries(t.items.map(q=>[q.id,q.answer]));
 check(id+' 구조',l.levelTestProblems(t).length===0);
 check(id+' 전체정답100/무응답0',l.scoreLevelTest(t,all).total===100&&l.scoreLevelTest(t,{}).total===0);
 if(!changed.has(grade.slug)){check(id+' 비대상 시험지 보존',JSON.stringify(t)===JSON.stringify(original(id)));continue;}
 const old=l.findLevelTestById(id);check(id+' 과거정의 보존',JSON.stringify(old)===JSON.stringify(original(id)));
 check(id+' 신구 ID분리',t.id!==old.id&&l.findLevelTestById(t.id)===t);
 check(id+' 과거 정답100점',l.scoreLevelTest(old,Object.fromEntries(old.items.map(q=>[q.id,q.answer]))).total===100);
 check(id+' 25문항/100점',t.items.length===25&&t.items.every(q=>q.points===4));
 check(id+' 배열 제외',!t.items.some(q=>/배열|순서로.*(나열|쓰)/.test(q.prompt)));
 const ordered=l.orderedItems(t);check(id+' 일관된번호',ordered.every((q,n)=>q===t.items[n]));
 for(const q of t.items){
  const given={[q.id]:q.answer};check(id+q.id+' 정확채점',l.levelTestItemPoints(q,given)===4);
  if(q.type==='mc'){
   check(id+q.id+' 보기 수',q.choices.length===(grade.slug==='e6'?4:5));
   for(let n=0;n<q.choices.length;n++)check(id+q.id+' 오답구별'+n,l.isItemCorrect(q,{[q.id]:n})===(n===q.answer));
   check(id+q.id+' 객관식부분점수거부',!l.validLevelTestOverrides(t,{[q.id]:2}));
  }else{
   for(const answer of [q.answer,...q.accept||[]]){
    check(id+q.id+' 허용답',l.isItemCorrect(q,{[q.id]:answer}));
    const count=(answer.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;
    if(q.writingWords)check(id+q.id+' 정확단어수',count===q.writingWords);
    if(q.writingWordRange)check(id+q.id+' 범위단어수',count>=q.writingWordRange[0]&&count<=q.writingWordRange[1]);
   }
   if(q.rubric)for(let n=0;n<=4;n++)check(id+q.id+' 부분점수'+n,l.validLevelTestOverrides(t,{[q.id]:n})&&l.levelTestItemPoints(q,{}, {[q.id]:n})===n);
   check(id+q.id+' 과대부분점수거부',!l.validLevelTestOverrides(t,{[q.id]:5}));
   const visible=[...t.passages.map(p=>p.text),...t.items.filter(i=>i!==q).flatMap(i=>[i.prompt,i.stimulus||'',...(i.choices||[])])].map(x=>l.normalizeWritten(x));
   check(id+q.id+' 다른문항에 전체답노출없음',!visible.some(x=>x.includes(l.normalizeWritten(q.answer))));
  }
 }
 if(grade.slug.startsWith('h')){
  check(id+' 배분',l.SECTION_ORDER.map(s=>t.items.filter(q=>q.section===s).length).join(',')==='5,6,10,4');
  check(id+' 문항별명시목표',t.items.every(q=>q.learningTarget?.point&&q.learningTarget?.practice));
  check(id+' 근거별도지문',t.passages.length===10&&new Set(t.items.filter(q=>q.section==='reading').map(q=>q.passageId)).size===10);
  const row={id:'fake',test_id:t.id,student_name:'가상 검수',taken_at:'2026-12-06',answers:all,overrides:{},score:l.scoreLevelTest(t,all),memo:'PRIVATE_SENTINEL',created_at:'2026-12-06',updated_at:'2026-12-06'};
  const analysis=a.buildLevelTestAnalysis(t,row);check(id+' 60/40 분석',analysis.summary.includes('60/60점')&&analysis.summary.includes('40/40점')&&analysis.items.every(q=>q.learningPoint));
  const mcOnly=l.scoreLevelTest(t,Object.fromEntries(t.items.filter(q=>q.type==='mc').map(q=>[q.id,q.answer])));check(id+' 객관식84점만으로확정안함',mcOnly.total===84&&l.recommendLevel(form,84,grade.grade,mcOnly).band==='추가 확인 필요');
  const previous={...row,test_id:old.id,answers:Object.fromEntries(old.items.map(q=>[q.id,q.answer])),score:l.scoreLevelTest(old,Object.fromEntries(old.items.map(q=>[q.id,q.answer])))};
  check(id+' 과거보고서점수유지',r.levelTestReportView(old,previous).needsRegrade===false);
 }
}
// Actual submission, regrade, and report handlers with a fake owned row, no production DB.
async function apiChecks(){let stored=null,changes=null,authorized=true;const db={auth:{getUser:async()=>({data:{user:authorized?{id:'owner'}:null}})},from:()=>{const c={select(){return c},eq(){return c},insert(v){changes=v;return c},update(v){changes=v;return c},maybeSingle:async()=>({data:stored,error:null}),single:async()=>({data:{id:'fake',...stored,...changes},error:null})};return c}};
 function api(file){const m={exports:{}};new Function('exports','require',ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText)(m.exports,n=>n==='next/server'?{NextResponse:{json:(body,o)=>({body,status:o?.status||200})}}:n==='@/lib/supabaseServer'?{createClient:async()=>db}:n.startsWith('@/')?load(n.slice(2)):require(n));return m.exports}
 const post=api('app/api/level-tests/results/route.ts'),patch=api('app/api/level-tests/results/[id]/route.ts');
 for(const grade of ['초6','고1','고2','고3'])for(const form of ['A','B']){const t=l.findLevelTest(grade,form),answers=Object.fromEntries(t.items.map(q=>[q.id,q.answer]));let result=await post.POST({json:async()=>({test_id:t.id,student_name:'가상 검수',mode:'paper',answers,score:{total:0}})});check(t.id+' 서버100점재계산',result.status===200&&changes.score.total===100&&changes.test_id===t.id);stored={id:'fake',...changes};result=await patch.PATCH({json:async()=>({overrides:{w4:2}})},{params:{id:'fake'}});check(t.id+' 서버부분점수98',result.status===200&&changes.score.total===98);stored=null;}
 authorized=false;check('비로그인차단',(await post.POST({json:async()=>({})})).status===401);
 console.log(JSON.stringify({passed,checks}));}
apiChecks().catch(e=>{console.error(e);process.exitCode=1});
