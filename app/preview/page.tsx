"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { indirectCards, cardVersionKey } from "@/lib/learningCards";
type Review = {
  first: string;
  hint: string;
  revised: string;
  seconds: string;
  cause: string;
  checked: boolean;
};
type Assignment = {
  id: string;
  student: string;
  cards: typeof indirectCards;
  versions: string[];
  assignedAt: string;
};
type Report = {
  version: number;
  confirmedAt: string;
  student: string;
  items: { prompt: string; first: string; revised: string; hint: string }[];
  plan: string;
};
type Demo = {
  assignment: Assignment | null;
  reviews: Record<string, Review>;
  followups: string[];
  plan: string;
  reports: Report[];
  internalMemo: string;
};
const blank = (): Demo => ({
  assignment: null,
  reviews: {},
  followups: [],
  plan: "간접의문문의 주어와 동사 순서를 확인하고, 새로운 상황에서도 스스로 문장을 완성하도록 지도하겠습니다.",
  reports: [],
  internalMemo: "",
});
const empty: Review = {
  first: "",
  hint: "추가 힌트 없음",
  revised: "",
  seconds: "",
  cause: "아직 확인 전",
  checked: false,
};
const steps = [
  "오늘 수업 준비",
  "출제 및 배분",
  "답안 확인과 개별 복습",
  "학부모 상담",
];
export default function Preview() {
  const [step, setStep] = useState(0),
    [data, setData] = useState<Demo>(blank),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(""),
    [publicConfirmed, setPublicConfirmed] = useState(false),
    [reportVersion, setReportVersion] = useState<number | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("bostons-fictional-classroom-v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed.reports) &&
          parsed.reviews &&
          Array.isArray(parsed.followups)
        )
          setData(parsed);
      }
    } catch {
      setStorageError("이 브라우저의 체험 기록을 불러오지 못했습니다.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        "bostons-fictional-classroom-v1",
        JSON.stringify(data),
      );
      setStorageError("");
    } catch {
      setStorageError(
        "브라우저에 체험 기록을 저장하지 못했습니다. 새로고침하면 사라질 수 있습니다.",
      );
    }
  }, [data, ready]);
  function assign() {
    const id = "demo-" + Date.now();
    setData((d) => ({
      ...d,
      assignment: {
        id,
        student: "가상학생 가 · 중2",
        cards: structuredClone(indirectCards),
        versions: indirectCards.map(cardVersionKey),
        assignedAt: new Date().toISOString(),
      },
      reviews: {},
      followups: [],
    }));
    setStep(2);
  }
  function update(id: string, patch: Partial<Review>) {
    setData((d) => ({
      ...d,
      reviews: {
        ...d.reviews,
        [id]: {
          ...empty,
          ...d.reviews[id],
          ...patch,
          ...("checked" in patch ? {} : { checked: false }),
        },
      },
    }));
    setPublicConfirmed(false);
  }
  const cards = data.assignment?.cards || [],
    checked = cards.filter((q) => data.reviews[q.id]?.checked).length,
    report =
      data.reports.find((r) => r.version === reportVersion) ||
      data.reports[data.reports.length - 1];
  function confirmReport() {
    const version = (data.reports.at(-1)?.version || 0) + 1;
    const r: Report = {
      version,
      confirmedAt: new Date().toISOString(),
      student: data.assignment!.student,
      items: cards
        .filter((q) => data.reviews[q.id]?.checked)
        .map((q) => ({
          prompt: q.prompt,
          first: data.reviews[q.id].first,
          revised: data.reviews[q.id].revised,
          hint: data.reviews[q.id].hint,
        })),
      plan: data.plan,
    };
    setData((d) => ({ ...d, reports: [...d.reports, r] }));
    setReportVersion(version);
    setPublicConfirmed(false);
  }
  return (
    <div className="learning-page learning-demo">
      <div className="no-print">
        <header className="learning-heading">
          <p className="portal-eyebrow">보스턴S영어 · 가상 수업 미리보기</p>
          <h1>준비에서 상담까지 직접 해보기</h1>
          <p>
            예시 반 ‘중2 시범반’과 가상학생으로 흐름을 체험하세요. 입력은 이
            브라우저에만 보관하며 실제 학생·시험·학부모 공개 자료를 바꾸지
            않습니다. 실제 학생 정보는 입력하지 마세요.
          </p>
        </header>
        <nav className="learning-stepnav" aria-label="시범 수업 단계">
          {steps.map((s, i) => (
            <button
              key={s}
              role="tab"
              aria-selected={step === i}
              onClick={() => setStep(i)}
            >
              {i + 1}. {s}
            </button>
          ))}
        </nav>
        {storageError && (
          <p role="alert" className="learning-notice">
            {storageError}
          </p>
        )}
        {step === 0 && (
          <section className="learning-panel">
            <span className="learning-badge">중2 시범반 · 가상학생 2명</span>
            <h2>오늘의 목표: 질문 속 문장의 어순</h2>
            <p>
              간접의문문에서 주어와 동사를 바르게 연결하고, 바뀐 상황에서도
              문장을 써봅니다.
            </p>
            <div className="learning-context-links">
              <Link href="/materials/activity-cards">
                카드·교사용 해설 보기
              </Link>
              <Link href="/create/condition-training">조건 확인 훈련 보기</Link>
            </div>
            <p className="learning-notice">
              시범 단원은 예시입니다. 실제 단원·학생별 분량·귀가 기준은 선생님이
              정합니다. 자료를 열었다고 완료 처리하지 않습니다.
            </p>
            <button
              className="learning-primary learning-link"
              onClick={() => setStep(1)}
            >
              카드 확인·배분으로 →
            </button>
          </section>
        )}
        {step === 1 && (
          <section className="learning-panel">
            <h2>시범 카드 4장 확인</h2>
            <p>
              기본 1장, 응용 2장, 심화 1장입니다. 1~3번은 빈칸을 채우고 4번은 한 문장을 직접 씁니다. 신규 시범 문항이므로 실제 사용 전 검수해야 합니다.
            </p>
            <div className="learning-list">
              {indirectCards.map((q, i) => (
                <article key={q.id}>
                  <b>
                    {i + 1}. {q.questionLevel} · {q.prompt.split("\n")[0]}
                  </b>
                  {q.prompt.split("\n").slice(1).map((line) => <p key={line}>{line}</p>)}
                  <p>{q.hint || "추가 단서 없음"}</p>
                  <details>
                    <summary>정답·허용답·기준</summary>
                    <p>{q.answer}</p>
                    <p>{q.rubric}</p>
                  </details>
                </article>
              ))}
            </div>
            {data.assignment && (
              <p className="learning-notice">
                새로 배분하면 이번 체험의 입력 답안이 초기화됩니다. 기존에
                확정한 상담 자료는 남습니다.
              </p>
            )}
            <button
              className="learning-primary learning-link"
              onClick={() => {
                if (
                  !data.assignment ||
                  window.confirm(
                    "새 가상 과제를 배분하고 이번 입력 답안을 초기화할까요?",
                  )
                )
                  assign();
              }}
            >
              가상학생에게 카드 4장 배분
            </button>
          </section>
        )}
        {step === 2 && (
          <section className="learning-panel">
            <h2>답안 확인과 개별 복습</h2>
            {!data.assignment ? (
              <button className="learning-link" onClick={() => setStep(1)}>
                먼저 카드 배분하기 →
              </button>
            ) : (
              <>
                <p>
                  {data.assignment.student} · 교사 확인 {checked}/{cards.length}{" "}
                  · 배분한 문항 버전으로 확인합니다.
                </p>
                <div className="learning-list">
                  {cards.map((q, i) => {
                    const r = data.reviews[q.id] || empty;
                    return (
                      <article key={q.id}>
                        <h3>
                          {i + 1}. {q.prompt.split("\n")[0]}
                        </h3>
                        <p className="learning-small">
                          원래 인쇄된 단서: {q.hint || "없음"}
                        </p>
                        <label>
                          학생이 처음 쓴 답
                          <textarea
                            aria-label={`${i + 1}번 처음 답`}
                            value={r.first}
                            onChange={(e) =>
                              update(q.id, { first: e.target.value })
                            }
                          />
                        </label>
                        <div className="learning-fields">
                          <label>
                            교사가 추가로 준 도움
                            <select
                              value={r.hint}
                              onChange={(e) =>
                                update(q.id, { hint: e.target.value })
                              }
                            >
                              {[
                                "추가 힌트 없음",
                                "지시문 다시 확인",
                                "어순 힌트",
                                "문법 설명",
                                "교사와 함께 작성",
                              ].map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            교사 확인 시간(초)
                            <input
                              type="number"
                              min={0}
                              value={r.seconds}
                              onChange={(e) =>
                                update(q.id, { seconds: e.target.value })
                              }
                            />
                          </label>
                          <label>
                            확인한 원인
                            <select
                              value={r.cause}
                              onChange={(e) =>
                                update(q.id, { cause: e.target.value })
                              }
                            >
                              {[
                                "아직 확인 전",
                                "문법 이해 보충",
                                "조건 확인 보충",
                                "문장 표현 보충",
                                "기타",
                              ].map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <label>
                          학생이 다시 쓴 답
                          <textarea
                            aria-label={`${i + 1}번 고친 답`}
                            value={r.revised}
                            onChange={(e) =>
                              update(q.id, { revised: e.target.value })
                            }
                          />
                        </label>
                        <details>
                          <summary>교사용 정답·허용답·채점 기준</summary>
                          <p>{q.answer}</p>
                          <p>{q.accepted.join(" / ")}</p>
                          <p>{q.rubric}</p>
                        </details>
                        <label className="learning-check">
                          <input
                            type="checkbox"
                            checked={r.checked}
                            disabled={!r.first.trim() || !r.revised.trim()}
                            onChange={(e) =>
                              update(q.id, { checked: e.target.checked })
                            }
                          />
                          학생의 작성·수정 내용과 적용 여부를 교사가
                          확인했습니다.
                        </label>
                        <button
                          className="learning-link"
                          onClick={() =>
                            setData((d) => ({
                              ...d,
                              followups: d.followups.includes(q.id)
                                ? d.followups.filter((id) => id !== q.id)
                                : [...d.followups, q.id],
                            }))
                          }
                        >
                          {data.followups.includes(q.id)
                            ? "복습 목록에서 빼기"
                            : "새 상황에서 다시 확인할 복습으로 지정"}
                        </button>
                      </article>
                    );
                  })}
                </div>
                <h3>다음 수업 복습 {data.followups.length}개</h3>
                {data.followups.map((id) => (
                  <p key={id}>
                    · {cards.find((q) => q.id === id)?.prompt.split("\n")[0]}
                  </p>
                ))}
                <p className="learning-small">
                  수정 후 새 문장에서 다시 확인할 항목을 남깁니다. 오답만으로
                  부주의라고 자동 분류하지 않습니다.
                </p>
                <button
                  className="learning-primary learning-link"
                  onClick={() => setStep(3)}
                >
                  학부모 상담 자료 준비 →
                </button>
              </>
            )}
          </section>
        )}
        {step === 3 && (
          <section className="learning-panel">
            <h2>공개할 상담 내용 확인</h2>
            <p>
              교사가 확인한 {checked}장만 새 상담 자료에 포함합니다. 확인하지
              않은 문항은 완료로 표시하지 않습니다.
            </p>
            <label>
              학부모에게 설명할 다음 지도
              <textarea
                value={data.plan}
                onChange={(e) => {
                  setData((d) => ({ ...d, plan: e.target.value }));
                  setPublicConfirmed(false);
                }}
              />
            </label>
            <label>
              교사 내부 메모 · 상담 출력에 포함하지 않음
              <textarea
                aria-label="체험 교사 내부 메모"
                value={data.internalMemo}
                onChange={(e) =>
                  setData((d) => ({ ...d, internalMemo: e.target.value }))
                }
              />
            </label>
            <label className="learning-check">
              <input
                type="checkbox"
                checked={publicConfirmed}
                onChange={(e) => setPublicConfirmed(e.target.checked)}
              />
              답안·수정 내용·추가 도움과 공개할 지도 계획을 확인했습니다.
            </label>
            <button
              disabled={
                !publicConfirmed ||
                !checked ||
                !data.assignment ||
                !data.plan.trim()
              }
              className="learning-primary learning-link"
              onClick={confirmReport}
            >
              상담 자료 확정
            </button>
            {!!data.reports.length && (
              <div className="learning-actions">
                <label>
                  확정본 선택{" "}
                  <select
                    value={reportVersion ?? data.reports.at(-1)!.version}
                    onChange={(e) => setReportVersion(Number(e.target.value))}
                  >
                    {data.reports.map((r) => (
                      <option key={r.version} value={r.version}>
                        {r.version}차 확정본
                      </option>
                    ))}
                  </select>
                </label>
                <button onClick={() => window.print()}>
                  확정본 인쇄 / PDF
                </button>
              </div>
            )}
            <p className="learning-small">
              확정본은 그때의 답안·계획을 별도로 보관합니다. 이후 입력을 바꿔도
              이전 확정본을 덮어쓰지 않습니다. 실제 학부모에게 자동 발송하거나
              공개하지 않습니다.
            </p>
          </section>
        )}
        <section className="learning-panel">
          <h2>실제 프로그램에서 이어가기</h2>
          <div className="learning-context-links">
            <Link href="/students">학생 학습 보기</Link>
            <Link href="/materials/activity-cards">카드 출력·시험 보관</Link>
            <Link href="/grading">채점·결과</Link>
            <Link href="/report">학부모 보고서</Link>
          </div>
          <div className="learning-actions">
            <button
              onClick={() => {
                if (
                  window.confirm("가상 수업의 모든 체험 기록을 초기화할까요?")
                ) {
                  setData(blank());
                  setReportVersion(null);
                  setPublicConfirmed(false);
                  setStep(0);
                }
              }}
            >
              체험 기록 초기화
            </button>
          </div>
        </section>
      </div>
      {report && (
        <section className="learning-consult-sheet" aria-label="확정 상담 자료">
          <p className="portal-eyebrow">보스턴S영어 · 가상 수업 상담 예시</p>
          <h2>오늘의 작성과 다음 배움</h2>
          <p>
            {report.student} · {report.version}차 확정본 · 교사 확인{" "}
            {report.items.length}장
          </p>
          {report.items.map((item, i) => (
            <article key={i}>
              <b>{item.prompt.split("\n")[0]}</b>
              <p>처음 쓴 답: {item.first}</p>
              <p>추가 도움: {item.hint}</p>
              <p>학생이 다시 쓴 답: {item.revised}</p>
            </article>
          ))}
          <h3>다음 지도</h3>
          <pre>{report.plan}</pre>
          <p className="learning-small">
            실제 학생 자료가 아닌 가상 수업 예시입니다.
          </p>
        </section>
      )}
      <style jsx global>{`
        @page {
          size: A4;
          margin: 16mm;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .learning-consult-sheet,
          .learning-consult-sheet * {
            visibility: visible !important;
          }
          .learning-consult-sheet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
