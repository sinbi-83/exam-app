const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..'), ts = require('typescript'), cache = {};
function load(file) {
  const f = path.extname(file) ? file : file + '.ts'; if (cache[f]) return cache[f].exports;
  const m = { exports: {} }; cache[f] = m;
  if (f.endsWith('.json')) return m.exports = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  new Function('exports', 'require', ts.transpileModule(fs.readFileSync(path.join(root, f), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText)(m.exports, n => n.startsWith('@/') ? load(n.slice(2)) : require(n)); return m.exports;
}
const lib = load('lib/levelTest'), analysis = load('lib/levelTestAnalysis'), reports = load('lib/levelTestParentReport');
let passed = 0; const check = (label, value) => { assert(value, label); passed++; };
const rowFor = (t, answers = {}, overrides = {}) => ({ id: 'fake-result', user_id: 'owner', test_id: t.id, grade: t.grade, form: t.form, student_id: null, student_name: '가상 검수학생', mode: 'paper', answers, overrides, score: lib.scoreLevelTest(t, answers, overrides), recommendation: {}, memo: 'PRIVATE_SENTINEL', taken_at: '2026-12-05T00:00:00.000Z', created_at: '2026-12-05T00:00:00.000Z', updated_at: '2026-12-05T00:00:00.000Z', analysis_report: null });
for (const grade of lib.LEVEL_TEST_GRADES) for (const form of ['A', 'B']) {
  const t = lib.findLevelTest(grade.grade, form), all = Object.fromEntries(t.items.map(q => [q.id, q.answer]));
  for (const answers of [{}, all, Object.fromEntries(t.items.filter((_, i) => i % 2).map(q => [q.id, q.answer]))]) {
    const row = rowFor(t, answers), a = analysis.buildLevelTestAnalysis(t, row), score = lib.scoreLevelTest(t, answers);
    check(t.id + ': 총점/영역 일치', a.total === score.total && a.max === 100 && a.sections.every(s => score.sections.some(x => x.section === s.section && x.score === s.score)));
    check(t.id + ': 문항 번호/점수 범위', a.items.length === t.items.length && a.items.every((q, i) => q.number === i + 1 && q.score >= 0 && q.score <= q.max));
    check(t.id + ': 근거가 실제 문항 번호', [...a.strengths, ...a.priorities].every(e => e.numbers.every(n => a.items.some(q => q.number === n))));
    check(t.id + ': 상세 설명의 항목·근거 완성', a.sectionDetails.length === 4 && a.items.every(q => q.learningPoint && q.practice && q.concept) && a.sectionDetails.every(d => [...d.strengths,...d.needs].every(e => e.text && e.numbers.every(n => a.items.some(q => q.number === n)))));
    check(t.id + ': 개인정보 제외', !JSON.stringify(a).includes('PRIVATE_SENTINEL') && !('answers' in a));
    if (!Object.keys(answers).length) check(t.id + ': 빈 답안은 미입력', a.items.every(q => q.status === 'unanswered'));
    if (Object.keys(answers).length === t.items.length) check(t.id + ': 전부 정답', a.items.every(q => q.status === 'correct'));
  }
}
const t = lib.findLevelTest('중3', 'A'), answers = Object.fromEntries(t.items.map(q => [q.id, q.answer]));
const elementary = lib.findLevelTest('초5', 'B'), elementaryAnswers = Object.fromEntries(elementary.items.map(q => [q.id, q.answer]));
elementaryAnswers.g6 = 0; elementaryAnswers.w4 = 'I will visit my grandmother next week.';
const detailed = analysis.buildLevelTestAnalysis(elementary, rowFor(elementary, elementaryAnswers));
check('상세 분석도 같은 답안92점 유지', detailed.total === 92 && detailed.detailVersion === 2);
check('모든 영역별 상세 설명 생성', detailed.sectionDetails.length === 4 && detailed.sectionDetails.every(d => d.overview && d.strengths.length && d.nextSteps.length));
const grammarDetail = detailed.sectionDetails.find(d => d.section === 'grammar'), writingDetail = detailed.sectionDetails.find(d => d.section === 'writing');
check('의무 표현의 정확한 문법과14번 근거', grammarDetail.needs.some(e => e.text.includes('have to / has to') && e.numbers.includes(14)));
check('실제 선택한 has to에 근거한 설명', grammarDetail.needs.some(e => e.text.includes('주어 We에 3인칭 단수형 has to')));
check('조건 영작과25번 근거', writingDetail.needs.some(e => e.text.includes('be going to') && e.numbers.includes(25)));
check('선택12번과쓰기25번 수행 비교', writingDetail.needs.some(e => e.numbers.includes(12) && e.numbers.includes(25)));
check('will 답안은 조건 불충족만 확인', writingDetail.needs.some(e => e.text.includes('will로 표현했지만')));
for (const [answer, expected] of [['I going to visit my grandmother next week.', 'be동사 am이 빠져'], ['I am going to visited my grandmother next week.', '동사가 원형 visit가 아닌'], ['PRIVATE_SENTINEL', null]]) {
  const a = analysis.buildLevelTestAnalysis(elementary, rowFor(elementary, {...elementaryAnswers,w4:answer}));
  const text = JSON.stringify(a.sectionDetails);
  check('답안으로 확인되는 좁은 오류만 설명 ' + String(expected), expected ? text.includes(expected) : !text.includes('PRIVATE_SENTINEL') && !text.includes('be동사 am이 빠져'));
}
const blankElementary = analysis.buildLevelTestAnalysis(elementary, rowFor(elementary));
check('미입력은 선택/영작 오류로 단정하지 않음', blankElementary.sectionDetails.every(d => d.needs.every(e => e.text.includes('미입력'))));
const allElementary = analysis.buildLevelTestAnalysis(elementary, rowFor(elementary, Object.fromEntries(elementary.items.map(q => [q.id,q.answer]))));
check('전부 정답이면 보완오류 생성하지 않음', allElementary.sectionDetails.every(d => !d.needs.length));
check('독해 직접 정보로 복잡한 추론 숙달 단정 금지', allElementary.sectionDetails.find(d => d.section==='reading').strengths[0].text.includes('복잡한 추론은 다른 자료'));
const changedDefinition = structuredClone(elementary); changedDefinition.items.find(q=>q.id==='g6').explanation='교사가 바꾼 새 문항 해설';
const changedAnalysis=analysis.buildLevelTestAnalysis(changedDefinition,rowFor(changedDefinition,elementaryAnswers));
check('원본 문항 변경시 옛 검수 설명 자동승계 금지',changedAnalysis.items.find(q=>q.id==='g6').learningPoint==='교사가 바꾼 새 문항 해설');
const legacy = reports.storeLevelTestReport(t,rowFor(t),{publicNote:'기존 의견 보존',internalMemo:'PRIVATE_SENTINEL',planText:'기존 지도 계획 보존'},true,'2026-12-05T00:00:00Z');
delete legacy.versions[0].analysis.sectionDetails;delete legacy.versions[0].analysis.detailVersion;legacy.versions[0].sourceKey='previous-analysis';
const legacyBefore=JSON.stringify(legacy),legacyRow={...rowFor(t),analysis_report:legacy};
check('기존 확정본은 갱신하지 않고 재검수',reports.levelTestReportView(t,legacyRow).status==='stale'&&JSON.stringify(legacy)===legacyBefore);
check('기존 의견·지도계획 유지',reports.levelTestReportView(t,legacyRow).draft.planText==='기존 지도 계획 보존');
check('과거 확정본에 새 설명을 덧씌우지 않음',!reports.publicLevelTestReportSnapshot(legacy.versions[0]).analysis.sectionDetails);
for (const [id, expected] of [['e3-A', ['writing-word','writing-word','writing-word','writing-word']], ['e4-A', ['writing-word','writing-word','writing-word','writing-sentence']], ['e5-A', ['writing-word','writing-word','writing-form','writing-sentence']]]) {
  const test = lib.findLevelTestById(id), items = analysis.buildLevelTestAnalysis(test, rowFor(test)).items.filter(q => q.section === 'writing');
  check(id + ': 단어 쓰기와 문장 영작 구분', items.every((q, i) => q.group === expected[i]));
}
Object.assign(answers, { v6: 0, v8: 0, g1: 1, g2: 2, r1: 1, r4: 2, w1: 'advce' }); delete answers.w4;
let row = rowFor(t, answers, { w1: 2 });
check('가상 70점 및 부분점수/미입력', analysis.buildLevelTestAnalysis(t, row).total === 70 && analysis.buildLevelTestAnalysis(t, row).items.filter(q => q.status === 'partial').length === 1 && analysis.buildLevelTestAnalysis(t, row).items.filter(q => q.status === 'unanswered').length === 1);
check('부분점수는 실제 배점과 함께 설명', analysis.buildLevelTestAnalysis(t,row).sectionDetails.find(d=>d.section==='writing').needs.some(e=>e.text.includes('부분점수 2/4점')));
const manual = analysis.buildLevelTestAnalysis(t, rowFor(t, {}, { w1: 4, w2: 2 }));
check('직접 입력 없이 수동채점한 항목은 미입력으로 취급하지 않음', manual.items.find(q => q.id === 'w1').status === 'correct' && manual.items.find(q => q.id === 'w2').status === 'partial');
const values = { publicNote: '공개 의견', internalMemo: 'PRIVATE_SENTINEL', planText: '새 문장에서 적용해봅니다.' };
row.analysis_report = reports.storeLevelTestReport(t, row, values, false, row.updated_at);
check('초안 저장은 확정하지 않음', reports.levelTestReportView(t, row).status === 'review' && row.analysis_report.versions.length === 0);
row.analysis_report = reports.storeLevelTestReport(t, row, values, true, row.updated_at);
check('확정본 생성', reports.levelTestReportView(t, row).status === 'confirmed' && row.analysis_report.versions.length === 1);
const old = JSON.stringify(row.analysis_report.versions[0]);
const again = reports.storeLevelTestReport(t, row, { ...values, internalMemo: '다른 내부 메모' }, true, row.updated_at);
check('중복 확정/내부메모는 새 확정본을 만들지 않음', again.versions.length === 1);
const polluted = structuredClone(row.analysis_report.versions[0]); polluted.internalMemo = 'PRIVATE_SENTINEL'; polluted.analysis.memo = 'PRIVATE_SENTINEL'; polluted.analysis.items[0].answer = 'PRIVATE_SENTINEL';
check('학부모 응답은 중첩 필드까지 비공개 내용 제외', !JSON.stringify(reports.publicLevelTestReportSnapshot(polluted)).includes('PRIVATE_SENTINEL'));
row = { ...row, answers: { ...row.answers, w4: t.items.find(q => q.id === 'w4').answer } };
check('채점 변경은 재검수', reports.levelTestReportView(t, row).status === 'stale');
row.analysis_report = reports.storeLevelTestReport(t, row, values, true, '2026-12-05T01:00:00.000Z');
check('재확정은 과거 본문 보존', row.analysis_report.versions.length === 2 && JSON.stringify(row.analysis_report.versions[0]) === old && row.analysis_report.versions[1].analysis.total === 74);
check('새로 읽은 JSON에도 이력 보존', reports.readLevelTestReportStore(JSON.parse(JSON.stringify(row.analysis_report))).versions.length === 2);
assert.throws(() => reports.readLevelTestReportStore({ schemaVersion: 99 })); passed++;

async function apiTests() {
  let user = { id: 'owner' }, stored = rowFor(t, answers, { w1: 2 }), failSave = false, race = false, writes = 0;
  const db = { auth: { getUser: async () => ({ data: { user }, error: null }) }, from: () => {
    let filters = [], mode = 'read', values;
    const c = { select() { return c }, eq(k, v) { filters.push([k, v]); return c }, insert(v) { mode = 'insert'; values = v; return c }, update(v) { mode = 'update'; values = v; return c },
      async maybeSingle() { if (mode !== 'read' && failSave) return { data: null, error: { message: 'not printed' } }; if (mode === 'update' && race) { race = false; return { data: null, error: null } };
        if (!stored || !filters.every(([k, v]) => stored[k] === v)) return { data: null, error: null };
        if (mode === 'update') { stored = { ...stored, ...structuredClone(values) }; writes++; } return { data: structuredClone(stored), error: null }; },
      async single() { if (mode === 'insert') { stored = { ...rowFor(t), ...structuredClone(values) }; writes++; return { data: { id: stored.id }, error: null }; } return c.maybeSingle(); } }; return c;
  } };
  function route(file) { const m = { exports: {} }; new Function('exports', 'require', ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText)(m.exports, n => n === 'next/server' ? { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } } : n === '@/lib/supabaseServer' ? { createClient: async () => db } : n.startsWith('@/') ? load(n.slice(2)) : require(n)); return m.exports; }
  const api = route('app/api/level-tests/results/[id]/report/route.ts'), grade = route('app/api/level-tests/results/route.ts'), patch = route('app/api/level-tests/results/[id]/route.ts');
  const p = { params: { id: 'fake-result' } }, req = (body, query = '') => ({ json: async () => body, nextUrl: new URL('https://test.invalid/' + query) });
  const post = async (action, extra = {}) => { const view = (await api.GET(req(), p)).body.data; return api.POST(req({ action, reviewed: true, ...values, expectedUpdatedAt: view.updatedAt, expectedSourceKey: view.sourceKey, ...extra }), p); };
  user = null; check('미로그인401', (await api.GET(req(), p)).status === 401); user = { id: 'other' }; check('타인 결과404', (await api.GET(req(), p)).status === 404); user = { id: 'owner' };
  let res = await grade.POST(req({ test_id: t.id, student_name: '가상 검수학생', mode: 'paper', answers, overrides: { w1: 2 } })); check('실제 제출 핸들러 70점 저장', res.status === 200 && stored.score.total === 70);
  const count = writes; res = await api.GET(req(), p); check('보고서 최초조회는 DB변경 없음', res.status === 200 && res.body.data.status === 'draft' && writes === count);
  check('확정 전 출력404', (await api.GET(req(null, '?version=latest'), p)).status === 404);
  check('검수 체크 전 확정거부', (await post('confirm', { reviewed: false })).status === 400);
  check('긴 의견 거부', (await post('save', { publicNote: '가'.repeat(2001) })).status === 400);
  check('잘못된 버전400', (await api.GET(req(null, '?version=-1'), p)).status === 400);
  check('오래된 화면409', (await post('save', { expectedUpdatedAt: 'old' })).status === 409);
  race = true; check('읽기 이후 동시 변경409', (await post('confirm')).status === 409);
  failSave = true; check('저장 실패500/확정 없음', (await post('confirm')).status === 500 && stored.analysis_report === null); failSave = false;
  res = await post('save'); check('초안 저장 후 다시 읽기', res.status === 200 && (await api.GET(req(), p)).body.data.draft.publicNote === values.publicNote);
  res = await post('confirm', { score: { total: 100 } }); check('서버가 재계산한 확정70점', res.status === 200 && stored.analysis_report.versions[0].analysis.total === 70);
  res = await api.GET(req(null, '?version=1'), p); check('출력 응답 내부 메모 없음', res.status === 200 && !JSON.stringify(res).includes('PRIVATE_SENTINEL'));
  await post('confirm'); check('두 번 확정해도 이력1개', stored.analysis_report.versions.length === 1);
  await patch.PATCH(req({ overrides: { w1: 4 } }), p); check('기존 채점 수정과 연결', (await api.GET(req(), p)).body.data.status === 'stale');
  await post('confirm'); check('수정후 새확정72/이전70 유지', stored.analysis_report.versions.length === 2 && stored.analysis_report.versions[1].analysis.total === 72 && (await api.GET(req(null, '?version=1'), p)).body.data.analysis.total === 70);
  await post('save', { publicNote: '공개 내용 변경' }); check('공개 의견 변경도 재검수', (await api.GET(req(), p)).body.data.status === 'stale');
  stored.score.total=99; check('오래된 채점 결과는 확정 차단', (await api.GET(req(), p)).body.data.needsRegrade && (await post('confirm')).status === 409);
  await patch.PATCH(req({overrides: stored.overrides}),p); check('교사가 재채점 저장 후에는 확정 가능', (await post('confirm')).status === 200);
  const missing = { ...stored }; delete missing.analysis_report; stored = missing; check('저장 칸 없는 상태503', (await post('save')).status === 503);
  stored = { ...stored, analysis_report: { schemaVersion: 99 } }; check('잘못된 이력 덮어쓰기 방지', (await api.GET(req(), p)).status === 500);
  console.log(JSON.stringify({ passed, scope: '20종 시험 분석 / 실제 제출·채점·보고서 API / 소유자 권한 / 동시수정 / 이력·개인메모 분리' }));
}
apiTests().catch(e => { console.error(e); process.exitCode = 1; });
