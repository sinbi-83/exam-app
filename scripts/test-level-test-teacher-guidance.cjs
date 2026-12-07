const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ts=require('typescript'),cache={};
function load(file){const f=path.extname(file)?file:file+'.ts';if(cache[f])return cache[f].exports;const m={exports:{}};cache[f]=m;if(f.endsWith('.json'))return m.exports=JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));new Function('exports','require',ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText)(m.exports,n=>n.startsWith('@/')?load(n.slice(2)):require(n));return m.exports}
const l=load('lib/levelTest'),a=load('lib/levelTestAnalysis'),r=load('lib/levelTestParentReport'),t=load('lib/levelTestTeacherGuidance');let passed=0;const check=(name,value)=>{assert(value,name);passed++};
const tests=l.LEVEL_TEST_GRADES.flatMap(g=>['A','B'].map(f=>l.findLevelTest(g.grade,f)));
for(const g of ['e6','h1','h2','h3'])for(const f of ['A','B'])tests.push(l.findLevelTestById(g+'-'+f));
const oldEnding=/(?:합니다|씁니다|만듭니다|넓힙니다|정합니다)\./;
for(const test of tests){const all=Object.fromEntries(test.items.map(q=>[q.id,q.answer]));
 const cases=[{},all,...test.items.map(q=>({...all,[q.id]:q.type==='mc'?(Number(q.answer)+1)%q.choices.length:'__검수용_오답__'}))];
 for(const answers of cases){const analysis=a.buildLevelTestAnalysis(test,{answers,overrides:{},student_name:'가상 검수',taken_at:'2026-12-07'});const directions=[analysis.suggestedPlan,...analysis.items.map(q=>q.practice),...analysis.sectionDetails.flatMap(d=>d.nextSteps)];
  check(test.id+' 교사 약속 말투',directions.every(s=>!oldEnding.test(s)&&s.includes('하겠습니다.')));
  check(test.id+' 변환 반복 안정',directions.every(s=>t.teacherGuidance(s)===s));
 }
}
const e5=l.findLevelTest('초5','B'),answers=Object.fromEntries(e5.items.map(q=>[q.id,q.answer]));answers.g6=0;answers.w4='I going to visit my grandmother next week.';
const analysis=a.buildLevelTestAnalysis(e5,{answers,overrides:{},student_name:'가상 검수',taken_at:'2026-12-07'});
check('사진의 문법 맞춤 지도',analysis.sectionDetails.find(d=>d.section==='grammar').nextSteps.some(s=>s.includes('I·We·They have to')&&s.includes('완성하도록 지도하겠습니다.')));
check('사진의 쓰기 맞춤 지도',analysis.sectionDetails.find(d=>d.section==='writing').nextSteps.some(s=>s.includes('일부 단서만 보고 쓰기')&&s.includes('연습하도록 지도하겠습니다.')));
check('진단 사실은 현재형 유지',analysis.items.find(q=>q.id==='g6').learningPoint.includes('연결합니다.'));
const row={id:'fake',test_id:e5.id,student_name:'가상 검수',taken_at:'2026-12-07',created_at:'2026-12-07',updated_at:'2026-12-07',answers,overrides:{},score:l.scoreLevelTest(e5,answers),memo:'PRIVATE_SENTINEL'};
const values={publicNote:'선생님이 직접 작성한 의견입니다.',internalMemo:'PRIVATE_SENTINEL',planText:'직접 쓴 계획은 임의로 변경하지 않습니다.'};
// The real report view must preserve confirmed snapshots and teacher-authored text.
const existing={schemaVersion:1,draft:{...values,sourceKey:'previous',savedAt:'2026-12-06'},versions:[{version:1,confirmedAt:'2026-12-06',sourceKey:'previous',analysis:{...analysis,suggestedPlan:'원래 계획대로 연습합니다.'},publicNote:values.publicNote,planText:values.planText}]};
const before=JSON.stringify(existing),view=r.levelTestReportView(e5,{...row,analysis_report:existing});
check('기존 교사 계획 보존',view.draft.planText===values.planText&&view.draft.publicNote===values.publicNote);
check('기존 확정본 불변',JSON.stringify(existing)===before);
console.log(JSON.stringify({passed,tests:tests.length,examples:{grammar:analysis.sectionDetails.find(d=>d.section==='grammar').nextSteps,writing:analysis.sectionDetails.find(d=>d.section==='writing').nextSteps,plan:analysis.suggestedPlan}}));
