import type { LevelTest, LevelTestItem } from '@/types/levelTest'
import { teacherGuidance } from '@/lib/levelTestTeacherGuidance'

export interface LearningTarget {
  label: string
  concept: string
  point: string
  practice: string
}

const target = (label: string, concept: string, point: string, practice: string): LearningTarget => ({ label, concept, point, practice: teacherGuidance(practice) })

function isReviewedE5B(test: LevelTest): boolean {
  if (test.id !== 'e5-B' || test.revision) return false
  const definition = JSON.stringify(test.items.map(q => [q.id, q.prompt, q.stimulus, q.choices, q.answer, q.explanation]))
  let signature = 2166136261
  for (let i = 0; i < definition.length; i++) signature = Math.imul(signature ^ definition.charCodeAt(i), 16777619)
  return (signature >>> 0).toString(16) === '6b9ed5ad'
}

// 사진으로 검토한 초5 B형의 실제 문항별 목표. 문항이 바뀌면 아래 정의도 다시 검수한다.
const E5_B: Record<string, LearningTarget> = {
  v1: target('직업 어휘: dentist', 'vocab-job', 'dentist가 치과의사를 뜻하는지 확인하는 문항입니다.', '직업과 하는 일을 연결한 뒤 새 설명에서 해당 직업을 골라봅니다.'),
  v2: target('감정 어휘: nervous', 'vocab-emotion', '격려하는 상황에서 nervous의 뜻을 문맥에 맞게 선택합니다.', '감정을 나타내는 어휘를 상황별 짧은 문장과 연결합니다.'),
  v3: target('문맥 어휘: clean', 'vocab-context', '방이 지저분하다는 상황에 맞춰 clean을 선택합니다.', '상황의 단서를 표시하고 알맞은 행동 어휘를 고릅니다.'),
  v4: target('불규칙 과거형: buy–bought', 'past-irregular', 'give–gave와 같은 관계가 되도록 buy의 과거형 bought를 구별합니다.', 'buy–bought와 bring–brought를 구별하고 과거의 일을 나타내는 문장에 넣습니다.'),
  v5: target('직업 어휘: pilot', 'vocab-job', '비행기를 조종하는 사람이라는 영어 설명에 맞춰 pilot을 선택합니다.', '직업 이름과 짧은 영어 정의를 연결합니다.'),
  v6: target('서수: twelfth', 'ordinal', '12월이 열두 번째 달임을 나타내는 서수 twelfth를 구별합니다.', '숫자와 서수를 구별하고 날짜·순서를 나타내는 문장에 적용합니다.'),
  v7: target('위치 표현: between A and B', 'location-between', '두 장소 사이를 나타내는 between A and B를 적용합니다.', '장소를 바꾸어 between A and B 문장을 완성합니다.'),
  v8: target('계획 표현의 의미: be going to', 'future-going-to', 'plan to와 뜻이 가까운 미래 계획 표현 be going to를 선택합니다.', '계획을 나타내는 표현의 뜻을 확인하고 새 활동으로 바꾸어 말합니다.'),
  g1: target('과거형: go–went', 'past-irregular', 'yesterday에 맞춰 go의 과거형 went를 선택합니다.', '과거를 나타내는 시간 표현과 동사의 과거형을 연결합니다.'),
  g2: target('비교급: more beautiful', 'comparative', 'beautiful의 비교급은 beautifuler가 아니라 more beautiful입니다.', '짧은 형용사의 -er형과 more를 쓰는 비교급을 구별합니다.'),
  g3: target('Did 의문문의 짧은 대답', 'past-question', 'Did you ~?로 과거의 행동을 물으면 긍정의 짧은 대답은 Yes, I did.입니다.', '현재·과거 의문문을 구별하고 질문에 사용된 조동사로 짧게 답합니다.'),
  g4: target('미래 계획: be going to + 동사원형', 'future-going-to', 'be going to 다음에는 동사원형 visit를 씁니다.', '주어에 맞는 be동사와 going to + 동사원형을 연결합니다.'),
  g5: target('비교급: big–bigger', 'comparative', '둘을 비교하므로 비교급 bigger를 쓰며 big은 마지막 g를 한 번 더 씁니다.', '비교 대상이 둘인지 확인하고 비교급의 뜻과 철자 변화를 연습합니다.'),
  g6: target('의무 표현: have to / has to', 'obligation-have-to', 'We have to wear uniforms at school.처럼 주어가 We일 때 have to를 쓰고 뒤에는 동사원형을 연결합니다.', 'I·We·They have to와 He·She has to를 구별하고 주어를 바꾸어 문장을 완성합니다.'),
  g7: target('과거 부정문: didn’t + 동사원형', 'past-negative', '과거 부정문은 didn’t 다음에 동사원형을 써서 I didn’t go to school.로 표현합니다.', '과거 긍정문을 부정문으로 바꾸며 동사가 원형으로 돌아오는지 확인합니다.'),
  r1: target('편지의 받는 사람 확인', 'reading-detail', 'Dear Grandpa에서 편지를 받는 사람이 할아버지임을 확인합니다.', '질문의 핵심어와 편지의 해당 표현을 연결합니다.'),
  r2: target('편지의 과거 활동 확인', 'reading-detail', '지난 주말의 활동을 묻는 질문에 맞춰 동아리 가입 내용을 찾습니다.', '질문 속 시간 표현과 같은 시점의 근거 문장을 표시합니다.'),
  r3: target('활동의 결과·세부 정보 확인', 'reading-detail', '동아리에서 만든 것이 작은 로봇 자동차라는 정보를 찾습니다.', '누가 무엇을 했는지 근거 문장에서 직접 확인합니다.'),
  r4: target('지문에 명시된 감정 표현 확인', 'reading-detail', 'nervous와 excited라는 직접 제시된 표현으로 글쓴이의 감정을 확인합니다.', '감정을 나타내는 표현에 표시하고 질문과 연결해 설명합니다.'),
  r5: target('안내문의 날짜·기간 확인', 'reading-detail', '7월 25일부터 27일까지 날짜를 포함해 캠프 기간이 3일임을 확인합니다.', '시작일과 종료일을 표시하고 포함되는 날짜를 확인합니다.'),
  r6: target('안내문 내용 일치·불일치', 'reading-detail', '캠프가 7월에 열린다는 안내와 8월이라는 보기를 대조합니다.', '보기의 내용을 안내문 근거와 하나씩 대조합니다.'),
  w1: target('어휘 철자: hospital', 'writing-word', '병원에 해당하는 영어 단어 hospital의 철자를 씁니다.', '뜻을 보고 단어를 쓴 뒤 새 문장 속에서 사용합니다.'),
  w2: target('과거형 쓰기: write–wrote', 'past-irregular', 'yesterday에 맞춰 write를 불규칙 과거형 wrote로 바꾸어 씁니다.', '동사의 원형과 과거형을 연결한 뒤 빈칸과 직접 쓰기로 확인합니다.'),
  w3: target('제시어로 비교급 문장 완성', 'comparative', '제시어를 이용해 My brother is taller than me.처럼 주어·be동사·비교급·than을 연결합니다.', '제시어로 문장을 완성한 뒤 단서를 줄여 새로운 두 대상을 비교해 씁니다.'),
  w4: target('be going to를 사용한 미래 계획 영작', 'future-going-to', 'I am going to visit my grandmother next week.처럼 주어 I에 맞는 am, going to, 동사원형 visit, 방문 대상과 시간 표현을 한 문장으로 연결합니다.', '문장 틀 완성 → 일부 단서만 보고 쓰기 → 새로운 계획을 우리말만 보고 독립적으로 쓰기 순서로 연습합니다.'),
}

export function learningTarget(test: LevelTest, item: LevelTestItem): LearningTarget {
  if (item.learningTarget) return { ...item.learningTarget, practice: teacherGuidance(item.learningTarget.practice) }
  // 개정되지 않은 원본 초5 B형에만 검수한 목표를 연결한다.
  if (isReviewedE5B(test) && E5_B[item.id]) return E5_B[item.id]
  const p = item.prompt, e = item.explanation, context = `${p} ${e} ${item.stimulus ?? ''}`
  if (item.section === 'reading') {
    if (/주제|요지|제목|목적|주장/.test(p)) return target('글의 핵심·목적 파악', 'reading-main', e, '핵심 문장과 글의 목적을 연결하고 새 지문에서 요지를 정리합니다.')
    if (/추론|짐작|함축|실천|적용/.test(p)) return target('지문 근거를 이용한 추론·적용', 'reading-application', e, '지문에 있는 근거와 답을 연결해 설명하고 다른 상황에 적용합니다.')
    if (/빈칸|순서|삽입|흐름/.test(p)) return target('문맥·글의 흐름 확인', 'reading-context', e, '앞뒤 문장의 연결 표현과 의미 관계를 표시하며 문맥을 확인합니다.')
    return target('지문·대화의 세부 정보 확인', 'reading-detail', e, '질문의 핵심어를 표시하고 해당 근거 문장을 찾아 설명합니다.')
  }
  if (item.section === 'vocab') {
    if (/과거형/.test(e)) return target('어휘의 불규칙 과거형 구별', 'past-irregular', e, '원형과 과거형을 구별하고 새로운 과거 문장에 적용합니다.')
    return target(/반대/.test(p) ? '반대 의미 어휘 구별' : /설명|정의/.test(p) ? '영어 정의에 맞는 어휘' : /빈칸|문맥/.test(p) ? '문맥에 맞는 어휘·표현' : '어휘·표현의 의미 구별', 'vocab-meaning', e, '뜻과 짧은 예문을 연결하고 새 문장에서 해당 표현을 사용합니다.')
  }
  // 해설이 해당 문항의 실제 정답 근거다. 문법 이름만으로 학생의 원인을 추측하지 않는다.
  const rules: [RegExp, string, string, string][] = [
    [/have to|has to/, '의무 표현: have to / has to', 'obligation-have-to', '주어를 바꾸며 have to / has to와 뒤의 동사원형을 확인합니다.'],
    [/be going to|going to/, '미래 계획: be going to', 'future-going-to', '주어에 맞는 be동사와 going to + 동사원형을 연결해 새 계획을 씁니다.'],
    [/가정법|as if|Were it not|Had I/, '가정법의 시제·문장 구조', 'conditional', '조건절과 주절의 시제·동사 형태를 대조하고 새로운 상황에 적용합니다.'],
    [/관계대명사|관계부사/, '관계사의 선택·문장 연결', 'relative', '선행사와 관계절의 역할을 확인하고 중복 성분 없이 문장을 연결합니다.'],
    [/현재완료|have been|has been/, '현재완료와 동사 형태', 'present-perfect', '시간 표현과 문장의 의미를 확인하고 have/has 및 과거분사를 적용합니다.'],
    [/수동태/, '수동태의 be동사·과거분사', 'passive', '행동을 받는 주어와 시제를 확인하고 be동사 + 과거분사를 적용합니다.'],
    [/비교급|최상급/, '비교 표현과 형용사 형태', 'comparative', '비교 대상과 의미를 확인하고 형용사의 형태·어순을 적용합니다.'],
    [/didn.t|did not/, '과거 부정문과 동사원형', 'past-negative', '과거 부정문에서 didn’t 뒤에 동사원형이 오는지 확인합니다.'],
    [/의문문|짧은 대답/, '의문문·짧은 대답의 동사 형태', 'question-response', '질문의 시제와 조동사를 확인하고 그에 맞는 대답을 만듭니다.'],
    [/to부정사|to 부정사|too.*to/, 'to부정사의 구조·의미', 'infinitive', 'to부정사의 역할과 동사원형을 확인하고 새 문장을 완성합니다.'],
    [/동명사/, '동명사의 형태·쓰임', 'gerund', '동사 뒤에 필요한 형태와 문장 속 역할을 확인해 씁니다.'],
    [/분사/, '분사·동사 형태와 역할', 'participle', '능동·수동 의미와 수식 관계를 확인하고 알맞은 형태를 적용합니다.'],
    [/과거형|불규칙|yesterday/, '과거시제·동사 형태', 'past-irregular', '과거의 시간 표현과 동사 형태를 연결해 새 문장에 적용합니다.'],
    [/3인칭|현재형|일반동사/, '주어·시제에 맞는 동사 형태', 'subject-verb', '주어와 시제를 먼저 표시한 뒤 동사의 형태를 선택하고 직접 씁니다.'],
    [/조동사|\b(will|should|must|can)\b/, '조동사와 뒤의 동사원형', 'modal', '문장의 의미에 맞는 조동사와 뒤의 동사원형을 연결합니다.'],
  ]
  if (item.section === 'writing' && /알파벳|단어/.test(p) && !/괄호 안|문장/.test(p)) return target(/알파벳/.test(p) ? '알파벳·철자 완성' : '어휘 철자 쓰기', 'writing-word', e, '뜻과 철자를 확인한 뒤 단어를 직접 쓰고 짧은 문장에 사용합니다.')
  const rule = rules.find(([pattern]) => pattern.test(context))
  if (rule) return target(rule[1] + (item.section === 'writing' ? /배열/.test(p) ? ' · 제시어 문장 완성' : /괄호 안/.test(p) ? ' · 형태 쓰기' : ' · 문장 쓰기' : ''), rule[2], e, rule[3])
  return target(item.section === 'writing' ? /배열/.test(p) ? '제시어를 이용한 문장 구성' : '조건에 맞는 문장 쓰기' : '문장에 맞는 어법 판단', 'other', e, '문항의 해설과 답안을 대조하고 같은 구조를 새로운 문장에 적용합니다.')
}

// 실제 선택/답안으로 확인되는 좁은 경우만 설명한다. 자유 입력 원문을 보고서에 복사하지 않는다.
export function specificAnswerObservation(test: LevelTest, item: LevelTestItem, given: number | string | undefined): string | null {
  if (!isReviewedE5B(test)) return null
  if (item.id === 'g6' && typeof given === 'number') {
    if (given === 0) return '주어 We에 3인칭 단수형 has to를 연결하는 선택이 있었습니다. We have to와 She has to를 구별해 연습합니다.'
    if (given === 2) return 'having to를 선택했으나, 이 문장에는 현재형 have to가 필요합니다. 주어 뒤에 들어갈 서술어의 형태를 확인합니다.'
    if (given === 3) return 'to have를 선택했으나, 이 문장에서는 We have to wear처럼 주어 뒤에 have to를 연결해야 합니다.'
  }
  if (item.id === 'w4' && typeof given === 'string') {
    const value = given.trim().toLowerCase().replace(/[’]/g, "'")
    if (/^i going to visit\b/.test(value)) return '저장된 답안의 시작 부분에서 주어 I 뒤의 be동사 am이 빠져 있습니다. I am going to visit의 연결을 확인합니다.'
    if (/^i(?: am|'m) going to (visited|visits|visiting)\b/.test(value)) return 'going to 뒤의 동사가 원형 visit가 아닌 형태로 쓰였습니다. going to + 동사원형을 다시 적용합니다.'
    if (/^i(?: will|'ll) visit my (grandmother|grandma)\b/.test(value)) return '미래의 뜻을 will로 표현했지만, 이 문항의 be going to 사용 조건을 충족했는지 확인해야 합니다.'
  }
  return null
}
