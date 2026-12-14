"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
export default function LearningSetSave({
  payload,
  title,
  reviewed,
}: {
  payload: Record<string, unknown>;
  title: string;
  reviewed: boolean;
}) {
  const [students, setStudents] = useState<
      { id: string; name: string; grade: string }[]
    >([]),
    [studentId, setStudentId] = useState(""),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [href, setHref] = useState("");
  const key = JSON.stringify(payload);
  useEffect(() => {
    setHref("");
    setError("");
  }, [key, title]);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BOSTONS_PREVIEW_ONLY === "1") return;
    const c = new AbortController();
    fetch("/api/students", { signal: c.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((j) => setStudents(j.data || []))
      .catch((e) => {
        if (e.name !== "AbortError")
          setError(
            "학생 목록을 불러오지 못했습니다. 배정 없이 시험 보관은 할 수 있습니다.",
          );
      });
    return () => c.abort();
  }, []);
  async function save() {
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/learning-sets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, title, reviewed, studentId }),
        }),
        j = await r.json();
      if (!r.ok) throw Error(j.error);
      setHref(j.data.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }
  if (process.env.NEXT_PUBLIC_BOSTONS_PREVIEW_ONLY === "1")
    return (
      <p className="learning-notice no-print">
        검토용 주소에서는 인쇄만 가능합니다. 배분·교사 확인·상담 흐름은{" "}
        <Link href="/preview">가상 수업 체험 →</Link>에서 확인하세요.
      </p>
    );
  return (
    <div className="learning-save no-print">
      <label>
        배정할 학생{" "}
        <select
          aria-label="배정할 학생"
          value={studentId}
          onChange={(e) => {
            setStudentId(e.target.value);
            setHref("");
          }}
        >
          <option value="">배정 없이 시험 보관</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.grade}
            </option>
          ))}
        </select>
      </label>
      <button
        className="learning-primary"
        disabled={!reviewed || saving || !!href}
        onClick={() => void save()}
      >
        {saving
          ? "저장 중…"
          : href
            ? "보관 완료"
            : studentId
              ? "시험 보관·학생 배정"
              : "시험지 보관함에 저장"}
      </button>
      {href && (
        <span role="status">
          보관했습니다. <Link href={href}>저장된 시험 열기 →</Link>{" "}
          <Link href="/grading?view=waiting">채점·결과 →</Link>
        </span>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
