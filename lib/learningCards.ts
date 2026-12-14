import {
  grammarPractice,
  teacherApprovedGrammarIds,
  grammarReviewKey,
  grammarGoals,
} from "./grammarWorksheet";
import { englishWordCount } from "./answerConditions";
import teacherApprovals from "../config/grammarReviewApprovals.json";
// Teacher-reviewed source items keep their provenance; newly authored cards need review.
export type CardUse = "lesson" | "review";
export type CardItem = {
  id: string;
  version: number;
  topic: string;
  prompt: string;
  hint: string;
  answer: string;
  accepted: string[];
  explanation: string;
  rubric: string;
  reviewed: boolean;
  source: string;
  uses?:CardUse[];
  targetWords?: number;
};
export const wordCount = englishWordCount;
export const cardDimensions = { width: 148.5, height: 105 } as const;
export function wallDimensions(count: 12 | 16 | 20) {
  const columns = count === 20 ? 5 : 4;
  return {
    columns,
    rows: count / columns,
    width: columns * cardDimensions.width,
    height: (count / columns) * cardDimensions.height,
  };
}
export function cardVersionKey(q: CardItem) {
  return JSON.stringify([
    q.id,
    q.version,
    q.prompt,
    q.hint,
    q.answer,
    q.accepted,
    q.rubric,
    q.targetWords,
    q.explanation,
    q.uses,
  ]);
}
export const indirectCards: CardItem[] = [
  {
    id: "indirect-1",
    version: 1,
    topic: "간접의문문",
    prompt: "그녀가 어디에 사는지 아니?\nDo you know where __________?",
    hint: "she / live · 필요하면 형태를 바꾸세요.",
    answer: "she lives",
    accepted: ["she lives", "Do you know where she lives?"],
    explanation: "간접의문문은 where 뒤에 주어 she와 동사 lives를 놓습니다.",
    rubric: "빈칸의 she와 lives를 확인합니다. 전체 문장으로 써도 인정합니다.",
    reviewed: false,
    source: "신규 시범 카드",
  },
  {
    id: "indirect-2",
    version: 1,
    topic: "간접의문문",
    prompt: "그가 몇 시에 일어나는지 아니?\nDo you know what time __________?",
    hint: "he / get up · 필요하면 형태를 바꾸세요.",
    answer: "he gets up",
    accepted: ["he gets up", "Do you know what time he gets up?"],
    explanation:
      "what time 뒤에 he gets up을 씁니다. 직접의문문의 does는 남기지 않습니다.",
    rubric: "he gets up의 어순과 3인칭 단수형 gets를 확인합니다.",
    reviewed: false,
    source: "신규 시범 카드",
  },
  {
    id: "indirect-3",
    version: 1,
    topic: "간접의문문",
    prompt: "“미나가 어디에 사는지 아니?”를 영어 한 문장으로 쓰세요.",
    hint: "",
    answer: "Do you know where Mina lives?",
    accepted: ["Do you know where Mina lives?"],
    explanation: "Do you know 뒤에 where Mina lives를 연결합니다.",
    rubric:
      "앞선 카드의 답은 가리고 작성하게 합니다. Do you know + where + Mina lives의 연결을 확인합니다. Mina의 대문자와 물음표는 별도로 지도합니다.",
    reviewed: false,
    source: "신규 시범 카드",
  },
  {
    id: "indirect-4",
    version: 1,
    topic: "간접의문문",
    prompt:
      "처음 간 도서관의 문 여는 시간을 물어보려고 합니다.\n“도서관이 몇 시에 문을 여는지 알려주실 수 있나요?”를 영어로 쓰세요.\n조건: Can you tell me로 시작하세요.",
    hint: "library: 도서관 / open: 문을 열다",
    answer: "Can you tell me what time the library opens?",
    accepted: [
      "Can you tell me what time the library opens?",
      "Can you tell me at what time the library opens?",
    ],
    explanation:
      "상황을 시간 질문으로 해석하고 what time + the library opens를 연결합니다.",
    rubric:
      "Can you tell me 시작 조건, 시간 질문, 주어+동사 어순을 확인합니다. at what time도 인정합니다. 교사가 다른 자연스러운 답도 의미·구조로 검토합니다.",
    reviewed: false,
    source: "신규 시범 카드",
  },
];
export function learningCardPool(): CardItem[] {
  return [
    ...grammarPractice
      .filter(
        (q) =>
          q.activity !== "고르기" &&
          teacherApprovedGrammarIds.some((id) => id === q.fixtureId) &&
          (teacherApprovals as Record<string, boolean>)[grammarReviewKey(q)] ===
            true,
      )
      .map((q) => ({
        id: q.fixtureId,
        version: 1,
        topic: "to부정사",
        prompt: q.prompt,
        hint: "",
        answer: q.answer,
        accepted: [q.answer],
        explanation: q.explanation,
        rubric: q.rubric,
        reviewed: true,
        uses: (/to부정사|동명사|간접의문문/.test(q.prompt)?['lesson']:['lesson','review']) as CardUse[],
        source:
          "문법 학습지 · " +
          q.fixtureId +
          " · " +
          grammarGoals.find((g) => g.id === q.goal)?.label +
          " · " +
          grammarReviewKey(q),
      })),
    ...indirectCards,
    ...reviewTransferCards,
  ];
}
export const reviewTransferCards:CardItem[]=[
 {id:'review-transfer-1',version:1,topic:'to부정사',prompt:'이번 주말에 친구를 만나고 싶은 마음을 전하려고 합니다.\n“나는 이번 주말에 친구를 만나고 싶다.”를 영어로 쓰세요.',hint:'',answer:'I want to meet my friend this weekend.',accepted:['I want to meet my friend this weekend.','I want to see my friend this weekend.',"I'd like to meet my friend this weekend.",'I would like to meet my friend this weekend.'],explanation:'문법 이름을 제시하지 않고 원하는 일을 문장으로 표현합니다. want to와 would like to가 가능한 예입니다.',rubric:'주말에 친구를 만나고 싶다는 의미와 문법을 확인합니다. 다른 자연스러운 표현도 교사가 검토하며, 정답 여부와 특정 목표 표현 사용 여부를 구분합니다.',reviewed:false,source:'신규 누적 복습 카드',uses:['review']},
 {id:'review-transfer-2',version:1,topic:'to부정사',prompt:'쉬는 시간에 읽을 책을 가지고 있습니다.\n“나는 읽을 책이 한 권 있다.”를 영어로 쓰세요.',hint:'',answer:'I have a book to read.',accepted:['I have a book to read.','I have one book to read.','I have a book that I can read.'],explanation:'읽을 대상인 책을 자연스럽게 설명합니다. 문법 이름을 요구하지 않았으므로 관계절 등 의미와 문법이 맞는 표현도 검토합니다.',rubric:'책을 가지고 있고 읽을 수 있다는 의미를 확인합니다. 특정 문법을 쓰라는 숨은 조건을 사후에 적용하지 않으며, 목표 표현 사용 여부는 별도로 확인합니다.',reviewed:false,source:'신규 누적 복습 변형',uses:['review']},
]
export function cardsForUse(use:CardUse){return learningCardPool().filter(q=>!q.uses||q.uses.includes(use))}
