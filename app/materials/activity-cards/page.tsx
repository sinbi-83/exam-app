"use client";
import { useMemo, useState } from "react";
import { BRAND } from "@/config/brand";
import {
  learningCardPool,
  wallDimensions,
  wordCount,
  type CardUse,
} from "@/lib/learningCards";
import LearningSetSave from "@/app/components/LearningSetSave";
const pool = learningCardPool();
const blankPattern = /_{3,}/;

function CardPrompt({ prompt }: { prompt: string }) {
  return (
    <div className="card-prompt">
      {prompt.split("\n").map((line, i) => {
        if (!blankPattern.test(line)) return <p key={i}>{line}</p>;
        return (
          <p className="card-fill-row" key={i}>
            {line.split(blankPattern).map((part, j) =>
              j === 0 ? part.trim() : (
                <span className="card-fill-end" key={j}>
                  <span className="card-fill-blank" aria-label="빈칸 답란" />
                  {part.trim()}
                </span>
              ),
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function ActivityCards() {
  const [topic, setTopic] = useState("간접의문문"),
    [use, setUse] = useState<CardUse>("lesson"),
    [selected, setSelected] = useState<string[]>(
      pool.filter((q) => q.topic === "간접의문문").map((q) => q.id),
    ),
    [teacher, setTeacher] = useState(false),
    [reviewed, setReviewed] = useState(false),
    [title, setTitle] = useState("영작 활동 카드");
  const questions = useMemo(
      () => pool.filter((q) => selected.includes(q.id)&&(!q.uses||q.uses.includes(use))),
      [selected,use],
    ),
    sheets = Array.from({ length: Math.ceil(questions.length / 4) }, (_, i) =>
      questions.slice(i * 4, i * 4 + 4),
    );
  function chooseTopic(value: string) {
    setTopic(value);
    const eligible=pool.filter(q=>(!q.uses||q.uses.includes(use))&&(value==='all'||q.topic===value));
    const picked=value==='all'?[...eligible.filter(q=>q.topic==='to부정사').slice(0,2),...eligible.filter(q=>q.topic==='간접의문문').slice(0,2)]:eligible.slice(0,4);
    setSelected(picked.map(q=>q.id));
    setReviewed(false);
  }
  return (
    <div className="learning-page cards-page">
      <div className="no-print">
        <header className="learning-heading">
          <p className="portal-eyebrow">수업 자료 · {topic === "간접의문문" ? "중2 간접의문문" : "중1~2 첫 시범"}</p>
          <h1>영작 활동 카드</h1>
          <p>
            단서 있는 쓰기에서 직접 영작으로. 사용 목적과 실제 검수 상태를
            확인하고 준비하세요.
          </p>
        </header>
        <section className="learning-panel">
          <div className="learning-fields">
            <label>
              활동 용도
              <select
                value={use}
                onChange={(e) => {const next=e.target.value as CardUse;setUse(next);const kept=selected.filter(id=>{const q=pool.find(q=>q.id===id);return q&&(!q.uses||q.uses.includes(next))});if(kept.length!==selected.length)setReviewed(false);setSelected(kept)}}
              >
                <option value="lesson">당일 수업 마무리</option>
                <option value="review">누적 복습 · 학생용 문법명 숨김</option>
              </select>
            </label>
            <label>
              문법
              <select
                value={topic}
                onChange={(e) => chooseTopic(e.target.value)}
              >
                <option>간접의문문</option>
                <option>to부정사</option>
                <option value="all">여러 문법 함께</option>
              </select>
            </label>
            <label>
              카드 제목
              <input
                value={title}
                maxLength={60}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          </div>
          <p className="learning-notice">
            {topic === "간접의문문"
              ? "기본 1장 · 응용 2장 · 심화 1장입니다. 앞의 세 장은 빈칸에 쓰고, 마지막 장은 한 문장을 직접 씁니다. 앞 카드가 힌트가 되지 않도록 한 장씩 건네주세요."
              : "기존 승인 원문과 검수 대기 문항을 구분해 확인하세요."}
            {use === "review" && " 누적 복습에서는 학생용 문법명을 숨깁니다. 인쇄된 단서는 따로 확인하세요."}
          </p>
          <div className="learning-selection">
            {pool
              .filter((q) => (topic==='all'||q.topic===topic)&&(!q.uses||q.uses.includes(use)))
              .map((q) => (
                <label key={q.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(q.id)}
                    onChange={() => {
                      setSelected((old) =>
                        old.includes(q.id)
                          ? old.filter((id) => id !== q.id)
                          : [...old, q.id],
                      );
                      setReviewed(false);
                    }}
                  />
                  <span>
                    {q.questionLevel ? q.questionLevel + " · " : ""}{q.id} · {q.reviewed ? "기존 승인 원문" : "검수 대기"}
                    <small>{q.prompt.split("\n")[0]}</small>
                  </span>
                </label>
              ))}
          </div>
          <details>
            <summary>선택 문항의 정답·허용답·채점 기준 검토</summary>
            {questions.map((q) => (
              <article className="learning-answer" key={q.id}>
                <b>
                  {q.questionLevel ? q.questionLevel + " · " : ""}{q.id} · {q.answer}
                </b>
                <p>답안 단어 수: {wordCount(q.answer)}단어 · 문장부호 제외</p>
                <p>{q.explanation}</p>
                <p>허용답: {q.accepted.join(" / ")}</p>
                <p>{q.rubric}</p>
              </article>
            ))}
          </details>
          <label className="learning-check">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />
            선택 문항·정답·허용답·채점 기준을 확인했습니다.
          </label>
          <div className="learning-actions">
            <label>
              <input
                type="checkbox"
                checked={teacher}
                onChange={(e) => setTeacher(e.target.checked)}
              />{" "}
              교사용 정답·해설 표시
            </label>
            <button
              className="learning-primary"
              disabled={!questions.length || !reviewed}
              onClick={() => window.print()}
            >
              {teacher ? "교사용" : "학생용"} 카드 인쇄 / PDF
            </button>
            <span>
              {questions.length}장 · A4 {sheets.length}장
            </span>
          </div>
          <p className="learning-small">
            A4 가로 · 여백 없음 · 배율 100% · 브라우저 머리글/바닥글 해제. 카드
            한 장 148.5 × 105mm. 인쇄 전 미리보기에서 잘림을 확인하세요.
          </p>
          <LearningSetSave
            payload={{ source: "cards", ids: questions.map((q) => q.id),use }}
            title={title}
            reviewed={reviewed && !!questions.length}
          />
        </section>
      </div>
      <div className="cards-print-area" aria-label="카드 미리보기">
        {sheets.map((sheet, i) => (
          <section className="card-sheet" key={i}>
            {Array.from({ length: 4 }, (_, j) => {
              const q = sheet[j];
              return (
                <article
                  className={"activity-card" + (!q ? " card-empty" : "")}
                  key={j}
                >
                  {q && (
                    <>
                      <header>
                        <img src={BRAND.logo} alt="보스턴S영어 로고" />
                        <div>
                          <b>{BRAND.name}</b>
                          <small>
                            {title} · {i * 4 + j + 1}
                            {teacher ? " · 교사용" + (q.questionLevel ? " · " + q.questionLevel : "") : ""}
                          </small>
                        </div>
                      </header>
                      <p className="card-meta">
                        이름 <span className="card-name-line" aria-hidden="true" />
                        <span>{use === "lesson" ? q.topic : "누적 복습"}</span>
                      </p>
                      <CardPrompt prompt={q.prompt} />
                      {q.hint && <p className="card-hint">단서: {q.hint}</p>}
                      {teacher ? (
                        <div className="card-key">
                          <b>모범답안: {q.answer}</b>
                          <p>{q.explanation}</p>
                          <p>{q.rubric}</p>
                        </div>
                      ) : blankPattern.test(q.prompt) ? null : (
                        <div
                          className="card-answer-lines"
                          aria-label="손글씨 답란"
                        >
                          <span />
                          <span />
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </section>
        ))}
      </div>
      <section className="learning-panel wall-comparison no-print">
        <h2>벽면판 크기 비교 · 같은 축척</h2>
        <p>
          자른 카드의 배치 비교입니다. 이 개수가 학생의 한 차시 필수 분량을
          뜻하지 않습니다. 카드 간격·테두리는 제외했습니다.
        </p>
        {([12, 16, 20] as const).map((count) => {
          const d = wallDimensions(count);
          return (
            <div className="wall-example" key={count}>
              <h3>
                {count}장 · {d.columns}열 × {d.rows}행 · {d.width / 10} ×{" "}
                {d.height / 10}cm
              </h3>
              <div className="wall-scroll">
                <div
                  className="wall-grid"
                  style={{
                    width: d.width * 0.8,
                    height: d.height * 0.8,
                    gridTemplateColumns: `repeat(${d.columns},1fr)`,
                  }}
                >
                  {Array.from({ length: count }, (_, i) => (
                    <div key={i}>
                      <b>{BRAND.name}</b>
                      <span>활동 카드 {i + 1}</span>
                      <small>
                        {pool[i % pool.length].prompt.split("\n")[0]}
                      </small>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </section>
      <style jsx global>{`
        @page {
          size: A4 landscape;
          margin: 0;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .cards-print-area,
          .cards-print-area * {
            visibility: visible !important;
          }
          .cards-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 297mm;
            margin: 0 !important;
          }
          .card-sheet {
            width: 297mm !important;
            height: 210mm !important;
            box-shadow: none !important;
            margin: 0 !important;
            break-after: page;
          }
          .card-sheet:last-child {
            break-after: auto;
          }
          .activity-card {
            height: 105mm !important;
            width: 148.5mm !important;
            padding: 7mm !important;
          }
          .card-prompt {
            font-size: 12pt !important;
          }
          .card-answer-lines span {
            height: 11mm !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
