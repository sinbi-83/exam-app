"use client";
import { useEffect, useState, use } from "react";
import Link from "next/link";
import Growth from "./Growth";
type Student = {
  id: string;
  name: string;
  grade: string;
  school_name?: string;
};
type Result = {
  id: string;
  student_id: string;
  exam_title: string;
  score: number;
  max_score: number;
  exam_date: string;
};
type Homework = {
  id: string;
  student_id: string;
  title: string;
  status: string;
  due_date: string | null;
};
export default function StudentLearning(props: {
  params: Promise<{ id: string }>;
}) {
  const params = use(props.params);
  const [student, setStudent] = useState<Student | null>(null),
    [results, setResults] = useState<Result[]>([]),
    [homework, setHomework] = useState<Homework[]>([]),
    [loading, setLoading] = useState(true),
    [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    const c = new AbortController();
    let live = true;
    Promise.allSettled(
      [
        "/api/students",
        "/api/exam-results",
        "/api/homework?student_id=" + encodeURIComponent(params.id),
      ].map(async (url) => {
        const r = await fetch(url, { signal: c.signal });
        if (!r.ok) throw Error();
        return (await r.json()).data || [];
      }),
    ).then((all) => {
      if (!live) return;
      const e: string[] = [];
      if (all[0].status === "fulfilled")
        setStudent(
          all[0].value.find((s: Student) => s.id === params.id) || null,
        );
      else e.push("학생 정보를 불러오지 못했습니다.");
      if (all[1].status === "fulfilled")
        setResults(
          all[1].value
            .filter((r: Result) => r.student_id === params.id)
            .sort((a: Result, b: Result) =>
              b.exam_date.localeCompare(a.exam_date),
            ),
        );
      else e.push("시험 결과를 불러오지 못했습니다.");
      if (all[2].status === "fulfilled")
        setHomework(
          all[2].value.filter((h: Homework) => h.student_id === params.id),
        );
      else e.push("숙제를 불러오지 못했습니다.");
      setErrors(e);
      setLoading(false);
    });
    return () => {
      live = false;
      c.abort();
    };
  }, [params.id]);
  if (loading) return <p>학습 기록을 불러오는 중입니다.</p>;
  if (!student)
    return (
      <section className="learning-panel">
        <h1>학생을 확인할 수 없습니다.</h1>
        {errors.map((e) => (
          <p key={e}>{e}</p>
        ))}
        <Link href="/students">학생 관리로 돌아가기</Link>
      </section>
    );
  const query = "?student_id=" + encodeURIComponent(student.id);
  return (
    <div className="learning-page">
      <header className="learning-heading">
        <p className="portal-eyebrow">
          <Link href="/students">학생 관리</Link> · 학습 보기
        </p>
        <h1>{student.name}의 다음 배움</h1>
        <p>
          {student.grade} · {student.school_name || "학교 미등록"}
        </p>
        <nav className="learning-context-links">
          <Link href={"/grading" + query}>결과 입력</Link>
          <Link href={"/analytics" + query}>성적분석</Link>
          <Link href={"/homework" + query}>숙제·복습</Link>
          <Link href={"/report" + query}>학부모 보고서 작성</Link>
        </nav>
      </header>
      {errors.map((e) => (
        <p role="alert" className="learning-notice" key={e}>
          {e}
        </p>
      ))}
      <Growth key={student.id} id={student.id} />
      <div className="learning-summary-grid">
        <section className="learning-panel">
          <h2>최근 결과</h2>
          <strong>
            {results[0]
              ? `${results[0].score}/${results[0].max_score}`
              : "미응시"}
          </strong>
          <p>{results[0]?.exam_title || "아직 결과가 없습니다."}</p>
        </section>
        <section className="learning-panel">
          <h2>남은 숙제</h2>
          <strong>
            {homework.filter((h) => h.status !== "done").length}개
          </strong>
          <p>완료와 아직 확인하지 않은 항목을 구분합니다.</p>
        </section>
        <section className="learning-panel">
          <h2>다음 지도 준비</h2>
          <Link className="learning-link" href="/materials/activity-cards">
            영작 카드 준비 →
          </Link>
          <p>문항을 열었다는 사실만으로 학습 완료 처리하지 않습니다.</p>
        </section>
      </div>
      <section className="learning-panel">
        <h2>최근 시험 기록</h2>
        <div className="learning-list">
          {results.slice(0, 8).map((r) => (
            <article key={r.id}>
              <b>{r.exam_title}</b>
              <p>
                {r.score}/{r.max_score}점 · <time>{r.exam_date}</time>
              </p>
              <Link
                href={
                  "/report" +
                  query +
                  "&exam_id=" +
                  encodeURIComponent(
                    (r as Result & { exam_id?: string }).exam_id || "",
                  )
                }
              >
                이 결과로 보고서 준비 →
              </Link>
            </article>
          ))}
          {!results.length && <p>아직 저장된 시험 결과가 없습니다.</p>}
        </div>
      </section>
      <section className="learning-panel">
        <h2>숙제와 누적 복습</h2>
        <div className="learning-list">
          {homework.map((h) => (
            <article key={h.id}>
              <span className="learning-badge">
                {h.status === "done" ? "완료" : "배정중"}
              </span>
              <b>{h.title}</b>
              <p>{h.due_date ? "목표일 " + h.due_date : "목표일 미지정"}</p>
            </article>
          ))}
          {!homework.length && <p>아직 배정된 숙제가 없습니다.</p>}
        </div>
        <div className="learning-actions">
          <Link href={"/homework" + query}>숙제 배정·완료 확인 →</Link>
        </div>
      </section>
    </div>
  );
}
