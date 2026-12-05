'use client'

// 종이 시험지 채점: 학생이 고른 보기 번호를 누르고, 쓰기 답을 옮겨 적으면 바로 점수가 계산된다.
// 쓰기 답은 자동 비교(대소문자·끝 마침표 무시) 결과가 기본이고, 선생님이 [맞음]/[틀림]으로 바꿀 수 있다.

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { CHOICE_MARKS, SECTION_LABELS, SECTION_ORDER, findLevelTest, gradeBySlug, isItemCorrect, levelTestItemPoints, orderedItems, recommendLevel, scoreLevelTest, levelTestReviewNote } from '@/lib/levelTest'
import { PartialCredit } from '@/components/levelTest/PartialCredit'
import { FormBadge, StudentPicker } from '@/components/levelTest/LevelTestParts'
import type { LevelTestAnswers, LevelTestOverrides } from '@/types/levelTest'

export default function LevelTestPaperGradePage() {
  const { grade: slug, form } = useParams<{ grade: string; form: string }>()
  const router = useRouter()
  const info = gradeBySlug(slug)
  const test = info ? findLevelTest(info.grade, form) : null
  const items = useMemo(() => (test ? orderedItems(test) : []), [test])

  const [name, setName] = useState('')
  const [studentId, setStudentId] = useState<string | null>(null)
  const [takenAt, setTakenAt] = useState(() => new Date().toISOString().slice(0, 10))
  const [answers, setAnswers] = useState<LevelTestAnswers>({})
  const [overrides, setOverrides] = useState<LevelTestOverrides>({})
  const [memo, setMemo] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const score = useMemo(() => (test ? scoreLevelTest(test, answers, overrides) : null), [test, answers, overrides])
  if (!test || !info || !score) return <p className="py-20 text-center text-sm text-gray-400">시험지를 찾을 수 없습니다.</p>
  const rec = recommendLevel(test.form, score.percent, test.grade, score)
  const hasAnswers = Object.values(answers).some(v => v !== '') || Object.keys(overrides).length > 0

  function clearItem(id: string) {
    setAnswers(old => { const next = { ...old }; delete next[id]; return next })
    setOverride(id, null)
    setNotice('')
  }

  function toggleChoice(id: string, choice: number) {
    setAnswers(old => {
      const next = { ...old }
      if (old[id] === choice) delete next[id]
      else next[id] = choice
      return next
    })
    setOverride(id, null)
    setNotice('')
  }

  function resetAnswers() {
    if (!confirm('현재 입력한 모든 답안과 수동 맞음/틀림 판정을 초기화할까요? 학생 정보·응시일·메모와 이미 저장된 결과는 지우지 않습니다.')) return
    setAnswers({})
    setOverrides({})
    setError('')
    setNotice('답안과 수동 채점을 초기화했습니다. 학생 정보·응시일·메모는 유지했습니다.')
  }

  function setOverride(id: string, v: boolean | number | null) {
    setOverrides((o) => {
      const next = { ...o }
      if (v === null) delete next[id]
      else next[id] = v
      return next
    })
  }

  async function save() {
    if (!name.trim()) return setError('학생 이름을 입력해 주세요.')
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/level-tests/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test_id: test!.id, student_name: name, student_id: studentId, mode: 'paper', answers, overrides, memo, taken_at: new Date(takenAt).toISOString() }),
      })
      const j = await res.json()
      if (!res.ok) return setError(j.error ?? '저장하지 못했습니다.')
      router.push(`/materials/level-tests/results/${j.data.id}`)
    } catch {
      setError('저장하지 못했습니다. 인터넷 연결을 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  let num = 0
  return (
    <div className="mx-auto max-w-4xl pb-16">
      <p className="mb-2 text-xs text-gray-400">
        <Link href={`/materials/level-tests/${slug}`} className="hover:underline">← {info.grade} 폴더</Link>
      </p>
      <h1 className="mb-1 flex items-center gap-2 text-xl font-semibold text-gray-800">
        ✏️ 종이 답 입력·채점 <FormBadge form={test.form} />
      </h1>
      <p className="mb-2 text-sm text-gray-500">{test.title} — 학생 답안지를 보며 고른 번호를 누르고, 쓰기 답은 그대로 옮겨 적으세요.</p>
      <p className="mb-4 text-xs text-blue-700">답안을 입력하고 아래 ‘결과 저장’을 누르면, 결과 화면에서 ‘학부모 분석 보고서’를 만들고 검수할 수 있습니다.</p>
      {levelTestReviewNote(test.grade) && <p className="mb-4 rounded border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">쓰기 문항은 0~4점으로 부분 채점할 수 있습니다. 자동 비교에서 오답이어도 타당한 다른 답은 맞음 또는 부분점수로 조정해주세요. {levelTestReviewNote(test.grade)}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white p-4">
        <StudentPicker name={name} studentId={studentId} onChange={(v) => { setName(v.name); setStudentId(v.studentId) }} />
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          응시일
          <input type="date" value={takenAt} onChange={(e) => setTakenAt(e.target.value)} className="rounded border border-gray-300 px-2 py-1.5 text-sm" />
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded border border-gray-200 bg-white p-3">
        <p className="text-sm text-gray-600">같은 번호를 다시 누르면 선택이 해제됩니다. 초기화는 현재 입력 중인 답안에만 적용됩니다.</p>
        <button type="button" onClick={resetAnswers} disabled={!hasAnswers || saving} className="rounded border border-red-300 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-40">답안 전체 초기화</button>
      </div>
      {notice && <p role="status" className="mb-3 text-sm text-blue-700">{notice}</p>}

      <div className="space-y-4">
        {SECTION_ORDER.map((section) => {
          const list = items.filter((i) => i.section === section)
          if (list.length === 0) return null
          return (
            <div key={section} className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="mb-2 text-sm font-semibold text-gray-700">{SECTION_LABELS[section]}</p>
              <div className="space-y-2">
                {list.map((it) => {
                  num++
                  const ok = isItemCorrect(it, answers, overrides)
                  const earned = levelTestItemPoints(it, answers, overrides)
                  const answered = answers[it.id] !== undefined && answers[it.id] !== ''
                  return (
                    <div key={it.id} role="group" aria-label={`${num}번 답안`} className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-2 text-sm">
                      <span className="w-7 font-semibold text-gray-700">{num}.</span>
                      {it.type === 'mc' ? (
                        <div className="flex gap-1">
                          {(it.choices ?? []).map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              aria-label={`${num}번 문항 ${i + 1}번 보기`}
                              aria-pressed={answers[it.id] === i}
                              onClick={() => toggleChoice(it.id, i)}
                              className={`h-9 w-9 rounded-full border text-base ${answers[it.id] === i ? 'border-blue-500 bg-blue-500 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
                            >
                              {CHOICE_MARKS[i]}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <>
                          <input
                            value={String(answers[it.id] ?? '')}
                            onChange={(e) => setAnswers((a) => ({ ...a, [it.id]: e.target.value }))}
                            placeholder="학생이 쓴 답"
                            className="w-56 rounded border border-gray-300 px-2 py-1.5"
                          />
                          <div className="flex overflow-hidden rounded border border-gray-300 text-xs">
                            {([['자동', null], ['맞음', true], ['틀림', false]] as const).map(([label, v]) => {
                              const active = v === null ? !(it.id in overrides) : overrides[it.id] === v
                              return (
                                <button key={label} onClick={() => setOverride(it.id, v)} className={`px-2 py-1 ${active ? 'bg-gray-800 text-white' : 'bg-white text-gray-600'}`}>
                                  {label}
                                </button>
                              )
                            })}
                          </div>
                          <span className="text-xs text-gray-400">모범답: {String(it.answer)}</span>
                          <PartialCredit item={it} number={num} override={overrides[it.id]} disabled={saving} onChange={v => setOverride(it.id, v)} />
                        </>
                      )}
                      {(answered || it.id in overrides) && <button type="button" disabled={saving} onClick={() => clearItem(it.id)} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-600 disabled:opacity-40" aria-label={`${num}번 답안 지우기`}>답 지우기</button>}
                      <span className={`ml-auto text-sm font-semibold ${!answered && !(it.id in overrides) ? 'text-gray-300' : ok ? 'text-green-600' : 'text-red-500'}`}>
                        {!answered && !(it.id in overrides) ? '—' : ok ? 'O' : earned > 0 ? `${earned}/${it.points}점` : 'X'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <textarea
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder="상담 메모 (선택): 응시 태도, 학부모 요청 등"
        className="mt-4 w-full rounded border border-gray-300 p-3 text-sm"
        rows={3}
      />

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-gray-200 bg-white/95 p-4 shadow-sm backdrop-blur">
        <span className="text-2xl font-bold text-gray-900">{score.total}<span className="text-sm font-normal text-gray-400"> / 100</span></span>
        <span className="text-sm text-gray-600">
          {score.sections.map((s) => `${SECTION_LABELS[s.section]} ${s.score}/${s.max}`).join(' · ')}
        </span>
        <span className="rounded bg-blue-50 px-2 py-1 text-sm font-semibold text-blue-700">추천: {rec.band}</span>
        {levelTestReviewNote(test.grade) && <p className="w-full text-xs text-gray-600">{rec.summary} {rec.advice}</p>}
        <button onClick={save} disabled={saving} className="ml-auto rounded bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {saving ? '저장 중…' : '결과 저장'}
        </button>
        {error && <p className="w-full text-sm text-red-500">{error}</p>}
      </div>
    </div>
  )
}
