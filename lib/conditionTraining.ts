import { englishWordCount } from "./answerConditions";
export const conditionKinds = [
  "negative",
  "multiple",
  "number",
  "required",
  "words",
] as const;
export type ConditionKind = (typeof conditionKinds)[number];
export const conditionLabels: Record<ConditionKind, string> = {
  negative: "옳지 않은 것",
  multiple: "모두 고르기",
  number: "지정 개수",
  required: "필수 단어",
  words: "단어 수",
};
export type TrainingVariant = {
  question: string;
  options: string[];
  correct: number[];
  answer: string;
  explanation: string;
  required?: string[];
  targetWords?: number;
};
export type TrainingItem = {
  id: string;
  version: number;
  kind: ConditionKind;
  base: TrainingVariant;
  condition: TrainingVariant;
};
const variant = (
  question: string,
  options: string[],
  correct: number[],
  answer: string,
  explanation: string,
  extra: Partial<TrainingVariant> = {},
): TrainingVariant => ({
  question,
  options,
  correct,
  answer,
  explanation,
  ...extra,
});
const negativeSeeds = [
  [
    "She walks to school.",
    [
      "She walks to school.",
      "They walk to school.",
      "He walk to school.",
      "We walk to school.",
      "I walk to school.",
    ],
    2,
    "주어 He에는 walks가 필요합니다.",
  ],
  [
    "Mina is reading a book.",
    [
      "Mina is reading a book.",
      "They are reading books.",
      "I am read a book.",
      "We are reading books.",
      "He is reading a book.",
    ],
    2,
    "현재진행형에는 am reading이 필요합니다.",
  ],
  [
    "He went home yesterday.",
    [
      "He went home yesterday.",
      "She visited us yesterday.",
      "They played yesterday.",
      "We go home yesterday.",
      "I ate lunch yesterday.",
    ],
    3,
    "yesterday에 맞춰 went를 사용합니다.",
  ],
  [
    "There are two books.",
    [
      "There are two books.",
      "There is a pen.",
      "There is an apple.",
      "There are three chairs.",
      "There is two bags.",
    ],
    4,
    "복수 two bags에는 There are가 필요합니다.",
  ],
] as const;
const baseChoices = [
  ["walks", "walking", "walk", "to walk", "walked"],
  ["is reading", "read", "reads", "to read", "reading"],
  ["went", "go", "goes", "going", "to go"],
  ["are", "is", "am", "be", "being"],
];
const basePrompts = [
  "She ____ to school every day.",
  "Mina ____ a book now.",
  "He ____ home yesterday.",
  "There ____ two books.",
];
const pool: TrainingItem[] = negativeSeeds.map(
  ([sentence, options, bad, reason], i) => ({
    id: "condition-negative-" + i,
    version: 1,
    kind: "negative",
    base: variant(
      [
        "일반동사의 현재형으로 빈칸에 알맞은 것을 고르세요.",
        "현재진행형으로 빈칸에 알맞은 것을 고르세요.",
        "과거시제로 빈칸에 알맞은 것을 고르세요.",
        "현재시제로 빈칸에 알맞은 것을 고르세요.",
      ][i] +
        "\n" +
        basePrompts[i],
      [...baseChoices[i]],
      [0],
      baseChoices[i][0],
      sentence,
    ),
    condition: variant(
      "어법상 옳지 않은 문장을 하나 고르세요.",
      [...options],
      [bad],
      options[bad],
      reason,
    ),
  }),
);
const chooseSeeds = [
  [
    "I want ____ English.",
    ["to learn", "learning", "learn", "learns", "learned"],
    ["want", "enjoy", "hope", "finish", "avoid"],
    [0, 2],
    "목적어로 to부정사를 취하는 동사",
    "want와 hope는 to부정사를 목적어로 취합니다.",
  ],
  [
    "He is ____ a book now.",
    ["reading", "read", "reads", "to read", "reader"],
    ["am", "do", "is", "does", "are"],
    [0, 2, 4],
    "be동사",
    "am, is, are는 be동사입니다.",
  ],
  [
    "We ____ soccer yesterday.",
    ["played", "play", "plays", "playing", "to play"],
    ["went", "go", "ate", "eat", "played"],
    [0, 2, 4],
    "과거형인 단어",
    "went, ate, played는 과거형입니다.",
  ],
  [
    "She is ____ than me.",
    ["taller", "tall", "tallest", "very tall", "as tall"],
    ["taller", "tallest", "more useful", "useful", "better"],
    [0, 2, 4],
    "비교급인 표현",
    "taller, more useful, better가 비교급입니다.",
  ],
] as const;
chooseSeeds.forEach(([sentence, options, all, answers, label, reason], i) =>
  pool.push({
    id: "condition-multiple-" + i,
    version: 1,
    kind: "multiple",
    base: variant(
      "빈칸에 알맞은 것을 고르세요.\n" + sentence,
      [...options],
      [0],
      options[0],
      sentence.replace("____", options[0]),
    ),
    condition: variant(
      label + "를 모두 고르세요.",
      [...all],
      [...answers],
      answers.map((n) => all[n]).join(", "),
      reason,
    ),
  }),
);
const pairs = [
  [
    "I [can] swim.",
    "You [must] study.",
    "They [go] home.",
    "She is [happy].",
    "I read a [book].",
  ],
  [
    "I read a [book].",
    "She uses a [pen].",
    "He runs [quickly].",
    "They sing [slowly].",
    "The flower is [beautiful].",
  ],
  [
    "This is a [big] bag.",
    "She is [happy].",
    "They [swim].",
    "I use a [pencil].",
    "We [often] walk.",
  ],
  [
    "He runs [quickly].",
    "She speaks [slowly].",
    "This is a [desk].",
    "They [sing].",
    "He is [young].",
  ],
];
const pairNames = ["조동사", "명사", "형용사", "부사"];
pairs.forEach((options, i) =>
  pool.push({
    id: "condition-number-" + i,
    version: 1,
    kind: "number",
    base: variant(
      "다음 문장에서 [ ] 부분이 " +
        pairNames[i] +
        "로 쓰인 것을 하나 고르세요.",
      [options[0], options[2], options[3], options[4], "We [read] books."],
      [0],
      options[0],
      "①의 [ ] 부분이 문장에서 " + pairNames[i] + "로 쓰였습니다.",
    ),
    condition: variant(
      "다음 문장에서 [ ] 부분이 " +
        pairNames[i] +
        "로 쓰인 것을 두 개 고르세요.",
      options,
      [0, 1],
      options.slice(0, 2).join(", "),
      "①과 ②의 [ ] 부분이 문장에서 " + pairNames[i] + "로 쓰였습니다.",
    ),
  }),
);
const writingSeeds = [
  [
    "나는 영어를 배우고 싶다.",
    "I want to learn English.",
    ["want", "learn", "English"],
  ],
  [
    "그녀는 읽을 책이 한 권 있다.",
    "She has a book to read.",
    ["has", "book", "read"],
  ],
  [
    "그는 공부하기 위해 도서관에 갔다.",
    "He went to the library to study.",
    ["went", "library", "study"],
  ],
  [
    "우리는 물을 마실 필요가 있다.",
    "We need to drink water.",
    ["need", "drink", "water"],
  ],
] as const;
for (const kind of ["required", "words"] as const)
  writingSeeds.forEach(([ko, answer, required], i) => {
    const n = answer.split(/\s+/).length;
    pool.push({
      id: `condition-${kind}-${i}`,
      version: 1,
      kind,
      base: variant(
        "다음 우리말을 영어로 쓰세요.\n" + ko,
        [],
        [],
        answer,
        "우리말의 뜻에 맞는 문장인지 교사가 확인합니다.",
      ),
      condition: variant(
        "다음 우리말을 영어로 쓰세요.\n" +
          ko +
          "\n조건: " +
          (kind === "required"
            ? required.join(", ") + "를 각각 한 번 사용하세요."
            : n + "단어로 쓰세요. 문장부호는 단어 수에 포함하지 않습니다."),
        [],
        [],
        answer,
        "모범답안: " +
          answer +
          " · " +
          (kind === "required"
            ? "필수 단어를 모두 사용했는지 확인합니다."
            : n + "단어이며 마침표는 단어 수에서 제외합니다."),
        kind === "required" ? { required: [...required] } : { targetWords: n },
      ),
    });
  });
export const conditionPool: readonly TrainingItem[] = pool;
export type SelectedTraining = TrainingVariant & {
  id: string;
  version: number;
  kind: ConditionKind;
  applied: boolean;
};
export function composeTraining(
  total: number,
  enabled: boolean,
  count: number,
  kinds: readonly string[],
): SelectedTraining[] {
  if (!Number.isInteger(total) || total < 1 || total > pool.length)
    throw Error("총 문항 수는 1~" + pool.length + "개로 정해주세요.");
  if (!Number.isInteger(count) || count < 0 || count > total)
    throw Error("함정 문항 수는 전체 문항 수 안에서 정해주세요.");
  const requested = enabled ? count : 0,
    eligible = pool.filter((q) => kinds.includes(q.kind));
  if (requested > eligible.length)
    throw Error(
      "선택한 조건 유형의 문항이 부족합니다. 유형을 추가하거나 적용 수를 줄여주세요.",
    );
  const applied = new Set(eligible.slice(0, requested).map((q) => q.id));
  const picked = [
    ...pool.filter((q) => applied.has(q.id)),
    ...pool.filter((q) => !applied.has(q.id)),
  ].slice(0, total);
  return picked.map((q) => ({
    ...q[applied.has(q.id) ? "condition" : "base"],
    id: q.id,
    version: q.version,
    kind: q.kind,
    applied: applied.has(q.id),
  }));
}
export function observeAnswer(
  q: SelectedTraining,
  selected: number[],
  text: string,
): string {
  if (q.options.length) {
    const chosen = [...new Set(selected)].sort(),
      expected = [...q.correct].sort();
    if (JSON.stringify(chosen) === JSON.stringify(expected)) return "정답 선택";
    if (!chosen.length) return "미입력";
    if (chosen.every((n) => expected.includes(n)))
      return "정답 일부 선택 · 교사 원인 확인 필요";
    return "오답 선택 · 교사 원인 확인 필요";
  }
  if (!text.trim()) return "미입력";
  const issues = [];
  if (q.targetWords && englishWordCount(text) !== q.targetWords)
    issues.push("단어 수 확인");
  if (
    q.required?.some(
      (w) =>
        (text.match(new RegExp("\\b" + w + "\\b", "gi")) || []).length !== 1,
    )
  )
    issues.push("필수 단어 확인");
  return issues.length
    ? issues.join(" · ") + " · 문법·의미는 교사 확인"
    : "조건 확인 완료 · 문법·의미는 교사 확인";
}
