const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const root = path.resolve(__dirname,'..')
const {targets, ratioPick} = require('../lib/levelRatio.ts')
const {levels,levelLabels,materialGrade,archiveTitle,questionRank} = require('../config/learningLevels.ts')
const {passageKeys,verifyItemLevels} = require('../lib/passageLevels.ts')
const cache = {}
function load(file) {
  const f = path.extname(file)?file:file+'.ts'
  if (cache[f]) return cache[f].exports
  const m = cache[f] = {exports:{}}
  if (f.endsWith('.json')) return m.exports=JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))
  const code=ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020}}).outputText
  new Function('exports','require',code)(m.exports,n=>n.startsWith('@/')?load(n.slice(2)):require(n))
  return m.exports
}
assert.deepEqual(levels.map(k=>levelLabels[k]),['초급','중급','고급'])
assert.equal(archiveTitle('학교형 기초 문법'), '초급 기초 문법')
assert.deepEqual(levels.map(k=>targets(k,10)),[[7,3,0],[3,5,2],[2,3,5]])
for (const k of levels) for(let n=0;n<=150;n++) assert.equal(targets(k,n).reduce((a,b)=>a+b,0),n)
const candidates=[]
for(const category of ['mc','subjective','grammar']) for(const difficulty of [1,2,3,null])
 for(let i=0;i<15;i++) candidates.push({category,difficulty,key:candidates.length})
for(const k of levels){
 const {items}=ratioPick(candidates,{mc:12,subjective:5,grammar:3},k)
 assert.deepEqual([1,2,3].map(d=>items.filter(q=>q.difficulty===d).length),targets(k,20))
 assert.equal(new Set(items.map(q=>q.key)).size,20)
}
const scarce=ratioPick([{category:'mc',difficulty:1},{category:'mc',difficulty:2},{category:'subjective',difficulty:1},{category:'subjective',difficulty:null}],{mc:1,subjective:1,grammar:0},'academy')
assert.deepEqual(scarce.items.map(q=>q.difficulty),[2,1])
assert.deepEqual(ratioPick([{category:'mc',difficulty:null}],{mc:10,subjective:0,grammar:0},'academy').missing,[3,5,2])
assert.equal(questionRank(null),null)
assert.equal(materialGrade(['중1','중2','중3'],'중2','현행'),'중2')
assert.equal(materialGrade(['중1','중2','중3'],'중2','선행'),'중3')
assert.equal(materialGrade(['중1','중2','중3'],'중2','이전 학년 보강'),'중1')
assert.equal(materialGrade(['중1','중2','중3'],'중3','선행'),undefined)
assert.doesNotMatch(archiveTitle('중2 선행형'),/고급/)
const sample=require('../data/passage-sets/a-bowl-with-a-friend-e5.content.json')
assert.equal(passageKeys(sample).length,4)
const {prestudy,...next}=sample
assert.equal(passageKeys(next).length,3)
assert.throws(()=>passageKeys({...next,advanced:null}))
verifyItemLevels(sample.school,true)
assert.throws(()=>verifyItemLevels(sample.school))
verifyItemLevels({questions:[{questionLevel:'기본'}],essays:[{questionLevel:'심화'}]})
assert.throws(()=>verifyItemLevels({questions:[],essays:[{questionLevel:'중급'}]}))
const l=load('lib/levelTest')
assert.deepEqual(l.LEVEL_TEST_FORMS.map(f=>f.range),['초급~중급','중급~고급'])
for (const grade of ['초5','중1','중2','중3','고1','고2','고3']) for(const form of ['A','B']) {
 const t=l.findLevelTest(grade,form)
 const full=l.scoreLevelTest(t,Object.fromEntries(t.items.map(q=>[q.id,q.answer])))
 for (const [percent,expected] of form==='A'?[[39,'초급'],[40,'초급'],[64,'초급'],[65,'중급'],[85,'중급']]:[[34,'초급'],[35,'중급'],[59,'중급'],[60,'고급'],[79,'고급'],[80,'고급']]) {
   const guide=l.placementGuide(form,grade,{...full,percent,total:percent})
   assert.equal(guide.level,expected)
   assert.ok(guide.criteria.includes('초급'))
   assert.ok(levels.some(k=>levelLabels[k]===guide.level))
 }
 if(!grade.startsWith('초')){
   const insufficient=l.scoreLevelTest(t,Object.fromEntries(t.items.filter(q=>q.type==='mc').map(q=>[q.id,q.answer])))
   assert.equal(l.placementGuide(form,grade,insufficient).level,'추가 확인 필요')
 }
}
console.log('학습 수준, 문항 비율, 선행 분리, 3종·4종 호환, 레벨테스트 경계값 및 쓰기 조건 통과')
