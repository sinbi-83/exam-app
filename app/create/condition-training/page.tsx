"use client";
import { useMemo, useState } from "react";
import {
  composeTraining,
  conditionKinds,
  conditionLabels,
  observeAnswer,
  type ConditionKind,
} from "@/lib/conditionTraining";
import LearningSetSave from "@/app/components/LearningSetSave";
export default function ConditionTraining() {
  const [total, setTotal] = useState(20),
    [enabled, setEnabled] = useState(false),
    [count, setCount] = useState(3),
    [kinds, setKinds] = useState<ConditionKind[]>([...conditionKinds]),
    [teacher, setTeacher] = useState(false),
    [reviewed, setReviewed] = useState(false),
    [answers, setAnswers] = useState<
      Record<string, { indices: number[]; text: string }>
    >({}),
    [showObservation, setShowObservation] = useState(false);
  const selection = useMemo(() => {
    try {
      return {
        questions: composeTraining(total, enabled, count, kinds),
        error: "",
      };
    } catch (e) {
      return {
        questions: [],
        error: e instanceof Error ? e.message : "출제 조건을 확인해주세요.",
      };
    }
  }, [total, enabled, count, kinds]);
  const { questions } = selection;
  function change(action: () => void) {
    action();
    setReviewed(false);
    setAnswers({});
    setShowObservation(false);
  }
  return (
    <div className="learning-page">
      <div className="no-print">
        <header className="learning-heading">
          <p className="portal-eyebrow">시험 출제 · 중1~2 시범 문항</p>
          <h1>조건 확인 훈련</h1>
          <p>
            지시문을 읽고 요구 조건을 확인하는 연습입니다. 오답 원인은 교사가
            풀이를 확인한 뒤 판단합니다.
          </p>
        </header>
        <section className="learning-panel">
          <div className="learning-fields">
            <label>
              총 문항 수
              <select
                value={total}
                onChange={(e) =>
                  change(() => {
                    setTotal(Number(e.target.value));
                    setCount((n) => Math.min(n, Number(e.target.value)));
                  })
                }
              >
                {[4, 8, 12, 16, 20].map((n) => (
                  <option key={n} value={n}>
                    {n}문항
                  </option>
                ))}
              </select>
            </label>
            <label className="learning-check">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => change(() => setEnabled(e.target.checked))}
              />
              함정 · 조건 확인 훈련 적용
            </label>
            {enabled && (
              <label>
                전체 안에 포함할 문항 수
                <input
                  aria-label="함정 문항 수"
                  type="number"
                  min={0}
                  max={total}
                  value={count}
                  onChange={(e) =>
                    change(() => setCount(Number(e.target.value)))
                  }
                />
              </label>
            )}
          </div>
          {enabled && (
            <fieldset className="learning-fields">
              <legend>적용할 조건 유형</legend>
              {conditionKinds.map((k) => (
                <label className="learning-check" key={k}>
                  <input
                    type="checkbox"
                    checked={kinds.includes(k)}
                    onChange={() =>
                      change(() =>
                        setKinds((old) =>
                          old.includes(k)
                            ? old.filter((x) => x !== k)
                            : [...old, k],
                        ),
                      )
                    }
                  />
                  {conditionLabels[k]}
                </label>
              ))}
            </fieldset>
          )}
          <p className="learning-notice">
            총 {questions.length}문항 중 조건 훈련{" "}
            {questions.filter((q) => q.applied).length}문항. 문항 수를 추가하지
            않습니다. 현재 제공하는 시범 문항 풀 안에서 구성하며, 기존 모든
            문제를 자동 변형하는 기능은 아닙니다.
          </p>
          {selection.error && <p role="alert">{selection.error}</p>}
          <label className="learning-check">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />
            교사용 보기에서 발문·정답·조건·해설을 확인했습니다.
          </label>
          <div className="learning-actions">
            <label>
              <input
                type="checkbox"
                checked={teacher}
                onChange={(e) => setTeacher(e.target.checked)}
              />
              교사용 정답·조건 표시
            </label>
            <button
              disabled={!questions.length || !reviewed}
              onClick={() => window.print()}
            >
              인쇄 / PDF
            </button>
            <button
              onClick={() => setShowObservation(true)}
              disabled={!questions.length}
            >
              입력 답안 관찰하기
            </button>
          </div>
          <LearningSetSave
            payload={{ source: "conditions", total, enabled, count, kinds }}
            title={`조건 확인 훈련 ${total}문항`}
            reviewed={reviewed && !!questions.length}
          />
        </section>
      </div>
      <section className="condition-output learning-panel">
        <header>
          <h2>조건 확인 훈련 · {teacher ? "교사용" : "학생용"}</h2>
          <p>이름 __________________　총 {questions.length}문항</p>
        </header>
        {questions.map((q, i) => {
          const a = answers[q.id] || { indices: [], text: "" };
          return (
            <article className="condition-question" key={q.id}>
              {teacher && (
                <span className="learning-badge">
                  {q.applied ? conditionLabels[q.kind] : "일반 문항"} · 검수
                  대기
                </span>
              )}
              <p className="whitespace-pre-line">
                <b>{i + 1}. </b>
                {q.question}
              </p>
              {q.options.length ? (
                <ol>
                  {q.options.map((option, n) => (
                    <li key={n}>
                      <label>
                        <input
                          className="no-print"
                          type="checkbox"
                          checked={a.indices.includes(n)}
                          onChange={() =>
                            setAnswers((old) => ({
                              ...old,
                              [q.id]: {
                                ...a,
                                indices: a.indices.includes(n)
                                  ? a.indices.filter((v) => v !== n)
                                  : [...a.indices, n],
                              },
                            }))
                          }
                        />
                        {["①", "②", "③", "④", "⑤"][n]} {option}
                      </label>
                    </li>
                  ))}
                </ol>
              ) : (
                <>
                  <textarea
                    className="no-print"
                    aria-label={`${i + 1}번 작성 답안`}
                    value={a.text}
                    onChange={(e) =>
                      setAnswers((old) => ({
                        ...old,
                        [q.id]: { ...a, text: e.target.value },
                      }))
                    }
                  />
                  <div className="condition-answer-line" />
                </>
              )}
              {showObservation && (
                <p role="status" className="learning-notice no-print">
                  {observeAnswer(q, a.indices, a.text)}
                </p>
              )}
              {teacher && (
                <div className="learning-answer">
                  <b>
                    정답:{" "}
                    {q.options.length
                      ? q.correct
                          .map((n) => ["①", "②", "③", "④", "⑤"][n])
                          .join(", ")
                      : q.answer}
                  </b>
                  <p>{q.explanation}</p>
                </div>
              )}
            </article>
          );
        })}
      </section>
      <style jsx global>{`
        @page {
          size: A4;
          margin: 16mm;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .condition-output,
          .condition-output * {
            visibility: visible !important;
          }
          .condition-output {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: 0 !important;
            padding: 0 !important;
          }
          .condition-question {
            break-inside: avoid;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
