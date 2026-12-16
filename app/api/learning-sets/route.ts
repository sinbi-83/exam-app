import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";
import { learningCardPool, cardVersionKey } from "@/lib/learningCards";
import { composeTraining } from "@/lib/conditionTraining";
import { kstDateString } from "@/lib/dashboard";
export async function POST(request: NextRequest) {
  const db = await createClient();
  const {
    data: { user },
    error: authError,
  } = await db.auth.getUser();
  if (authError || !user)
    return NextResponse.json(
      { error: "로그인이 필요합니다." },
      { status: 401 },
    );
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "요청 형식을 확인해주세요." },
      { status: 400 },
    );
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.reviewed !== true)
    return NextResponse.json(
      { error: "문항·정답·채점 기준을 먼저 확인해주세요." },
      { status: 400 },
    );
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 120)
    return NextResponse.json(
      { error: "제목은 1~120자로 입력해주세요." },
      { status: 400 },
    );
  let questions: Record<string, unknown>[];
  try {
    if (body.source === "cards") {
      const cardUse=body.use??'lesson';if(cardUse!=='lesson'&&cardUse!=='review')throw Error('카드 사용 목적을 확인해주세요.');
      if (
        !Array.isArray(body.ids) ||
        body.ids.length < 1 ||
        body.ids.length > 20 ||
        new Set(body.ids).size !== body.ids.length
      )
        throw Error("서로 다른 카드를 1~20개 선택해주세요.");
      questions = body.ids.map((id: unknown) => {
        const q = learningCardPool().find((q) => q.id === id);
        if (!q) throw Error("선택한 카드를 찾을 수 없습니다.");
        if(q.uses&&!q.uses.includes(cardUse))throw Error('활동 목적에 맞지 않는 카드가 포함되어 있습니다.');
        return {
          type: "서술형",
          question: q.prompt + (q.hint ? "\n단서: " + q.hint : ""),
          answer: q.answer,
          accepted_answers: q.accepted,
          explanation: q.explanation,
          rubric: q.rubric,
          options: [],
          source: "learning_card",
          questionLevel: q.questionLevel,
          target_words: q.targetWords,
          source_question_id: q.id,
          source_version: q.version,
          activity_use:cardUse,
          source_fingerprint: cardVersionKey(q),
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        };
      });
    } else if (body.source === "conditions") {
      if (
        typeof body.enabled !== "boolean" ||
        !Array.isArray(body.kinds) ||
        !body.kinds.every((k: unknown) => typeof k === "string")
      )
        throw Error("출제 옵션을 확인해주세요.");
      questions = composeTraining(
        body.total,
        body.enabled,
        body.count,
        body.kinds,
      ).map((q) => ({
        type: q.options.length ? "어법" : "서술형",
        question: q.question,
        options: q.options,
        answer: q.options.length
          ? q.correct.map((n) => ["①", "②", "③", "④", "⑤"][n]).join(", ")
          : q.answer,
        explanation: q.explanation,
        source: "condition_training",
        source_question_id: q.id,
        source_version: q.version,
        condition_kind: q.applied ? q.kind : null,
        correct_indices: q.correct,
        required_words: q.required,
        target_words: q.targetWords,
        rubric: q.options.length
          ? "표시된 정답을 모두 선택했는지 확인. 오답 원인은 교사가 별도로 확인합니다."
          : "조건과 문법·의미를 나누어 교사가 확인합니다.",
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      }));
    } else throw Error("자료 종류를 확인해주세요.");
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "출제 조건을 확인해주세요." },
      { status: 400 },
    );
  }
  const studentId = body.studentId;
  if (studentId) {
    const { data, error } = await db
      .from("students")
      .select("id")
      .eq("id", studentId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error || !data)
      return NextResponse.json(
        { error: "배정할 학생을 확인할 수 없습니다." },
        { status: 403 },
      );
  }
  const { data: exam, error } = await db
    .from("exams")
    .insert({
      user_id: user.id,
      title,
      exam_date: kstDateString(new Date()),
      total_questions: questions.length,
      max_score: questions.length * 5,
      exam_type: "problem",
    })
    .select("id")
    .single();
  if (error || !exam)
    return NextResponse.json(
      { error: "시험을 보관하지 못했습니다." },
      { status: 500 },
    );
  const rows = questions.map((question_data, i) => ({
    exam_id: exam.id,
    user_id: user.id,
    sort_order: i,
    points: 5,
    question_data: { ...question_data, snapshot_schema: 1 },
  }));
  const { error: questionError } = await db.from("exam_questions").insert(rows);
  let assignmentError = null;
  if (!questionError && studentId) {
    const result = await db
      .from("exam_assignments")
      .insert({
        exam_id: exam.id,
        user_id: user.id,
        student_id: studentId,
        absent: false,
      });
    assignmentError = result.error;
  }
  if (questionError || assignmentError) {
    const clean1 = await db
      .from("exam_questions")
      .delete()
      .eq("exam_id", exam.id)
      .eq("user_id", user.id);
    const clean2 = await db
      .from("exams")
      .delete()
      .eq("id", exam.id)
      .eq("user_id", user.id);
    return NextResponse.json(
      {
        error:
          clean1.error || clean2.error
            ? "저장 중 문제가 생겼습니다. 시험지 보관함에서 미완성 항목을 확인해주세요."
            : "저장하지 못해 이번 시험 생성을 취소했습니다.",
      },
      { status: 500 },
    );
  }
  return NextResponse.json({
    data: {
      id: exam.id,
      questions: questions.length,
      assigned: !!studentId,
      href: "/tests/" + exam.id,
    },
  });
}
