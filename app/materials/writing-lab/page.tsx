'use client'

import { useState } from 'react'

const sections = [
  {
    title: '단어 배열',
    instruction: '주어진 단어를 바르게 배열해 문장을 쓰세요.',
    items: [
      ['soccer / play / We', 'We play soccer.'],
      ['like / apples / I', 'I like apples.'],
      ['bread / eat / You', 'You eat bread.'],
      ['books / They / read', 'They read books.'],
      ['milk / drink / We', 'We drink milk.'],
    ],
  },
  {
    title: '빈칸 완성',
    instruction: '괄호에서 알맞은 단어를 골라 빈칸을 채우세요.',
    items: [
      ['I ___ milk. (drink / read / play)', 'drink'],
      ['They ___ books. (drink / read / eat)', 'read'],
      ['We ___ soccer. (eat / drink / play)', 'play'],
      ['You ___ bread. (play / eat / read)', 'eat'],
      ['I ___ apples. (like / drink / play)', 'like'],
    ],
  },
  {
    title: '오류 수정',
    instruction: '단어의 순서를 고쳐 문장 전체를 다시 쓰세요.',
    items: [
      ['They books read.', 'They read books.'],
      ['We milk drink.', 'We drink milk.'],
      ['I bread eat.', 'I eat bread.'],
    ],
  },
  {
    title: '조건부 영작',
    instruction: '괄호의 단어를 모두 사용해 우리말을 영어 문장으로 쓰세요.',
    items: [
      ['나는 사과를 좋아해요. (I / like / apples)', 'I like apples.'],
      ['우리는 축구를 해요. (We / play / soccer)', 'We play soccer.'],
      ['너는 빵을 먹어요. (You / eat / bread)', 'You eat bread.'],
      ['그들은 책을 읽어요. (They / read / books)', 'They read books.'],
      ['나는 우유를 마셔요. (I / drink / milk)', 'I drink milk.'],
    ],
  },
  {
    title: '자유 영작',
    instruction: '질문마다 자기 생각을 영어 한 문장으로 쓰세요.',
    items: [
      ['내가 좋아하는 음식을 영어 한 문장으로 써보세요.', '예시 I like pizza. · 좋아하는 음식을 적은 올바른 문장이면 인정'],
      ['내가 마시는 음료를 영어 한 문장으로 써보세요.', '예시 I drink water. · 마시는 음료를 적은 올바른 문장이면 인정'],
    ],
  },
]

const totalQuestions = sections.reduce((total, section) => total + section.items.length, 0)

export default function WritingLabPage() {
  const [teacher, setTeacher] = useState(false)
  let questionNumber = 0

  return (
    <div className="writing-lab mx-auto max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <div className="flex gap-1 rounded-lg border bg-white p-1" role="group" aria-label="학습지 보기">
          <button type="button" aria-pressed={!teacher} onClick={() => setTeacher(false)}
            className={`rounded px-3 py-2 text-sm ${!teacher ? 'bg-slate-800 text-white' : 'text-slate-700'}`}>
            학생용 문제지
          </button>
          <button type="button" aria-pressed={teacher} onClick={() => setTeacher(true)}
            className={`rounded px-3 py-2 text-sm ${teacher ? 'bg-slate-800 text-white' : 'text-slate-700'}`}>
            교사용 정답지
          </button>
        </div>
        <button type="button" onClick={() => window.print()} className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold">
          인쇄 / PDF 저장
        </button>
      </div>

      <article className="writing-lab-sheet rounded-xl border bg-white p-5 sm:p-8">
        <header className="mb-5 border-b pb-4">
          <p className="text-sm font-semibold text-slate-600">Boston S Writing Lab · 초3 Level 1</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Unit 01. 기본 영어 문장 만들기</h1>
          <p className="mt-2 text-sm">{teacher ? '교사용 정답지' : '학생용 문제지 · 40~50분'} · {totalQuestions}문항 · {totalQuestions * 5}점</p>
        </header>

        {teacher ? (
          <section className="mb-5 rounded-lg border p-4 text-sm">
            <h2 className="font-bold">문항당 5점</h2>
            <p className="mt-1">빈칸 완성은 정답 5점, 오답 0점입니다.</p>
            <p className="mt-1">문장 쓰기는 주어, 동사, 목적어, 어순, 철자·대문자·마침표에 각각 1점을 줍니다.</p>
          </section>
        ) : (
          <section className="mb-5 rounded-lg border p-4 text-sm">
            <p>이름 ____________________　날짜 ____________________</p>
            <h2 className="mt-3 font-bold">주어 + 일반동사 + 목적어</h2>
            <p className="mt-1">영어로 누가 무엇을 하는지, 주어와 동사와 목적어 순서로 써요.</p>
            <p className="mt-1"><strong>I like apples.</strong> 나는 사과를 좋아해요.</p>
          </section>
        )}

        {sections.map(section => (
          <section key={section.title} className="writing-lab-section mb-5">
            <h2 className="font-bold text-slate-900">{section.title}</h2>
            {!teacher && <p className="mt-1 text-sm text-slate-600">{section.instruction}</p>}
            <ol className="mt-3 space-y-3">
              {section.items.map(([prompt, answer]) => {
                questionNumber += 1
                return (
                  <li key={prompt} className="writing-lab-question text-sm">
                    <p className="font-medium">{questionNumber}. {teacher ? answer : prompt}</p>
                    {!teacher && <div className="ml-5 mt-1 h-4 max-w-md border-b border-slate-300" />}
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </article>

      <style jsx global>{`
        @page { size: A4; margin: 14mm; }
        @media print {
          body * { visibility: hidden !important; }
          .writing-lab-sheet, .writing-lab-sheet * { visibility: visible !important; }
          .writing-lab-sheet {
            position: absolute; inset: 0 0 auto; width: 100%;
            padding: 0 !important; border: 0 !important; background: white;
          }
          .writing-lab-section h2 { break-after: avoid; }
          .writing-lab-question { break-inside: avoid; }
        }
      `}</style>
    </div>
  )
}

