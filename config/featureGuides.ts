export const GUIDE_VERSION = 1;
export type FeatureGuide = {
  id: string;
  title: string;
  href: string;
  paths: string[];
  purpose: string;
  steps: string[];
  example: string;
  next: { label: string; href: string }[];
};
export const FEATURE_GUIDES: FeatureGuide[] = [
  {
    id: "today",
    title: "오늘 수업 준비",
    href: "/dashboard",
    paths: ["/dashboard", "/schedule"],
    purpose: "오늘의 수업과 대기 업무를 확인하고 수업 자료를 준비합니다.",
    steps: [
      "오늘의 수업 일정에서 시간을 확인하세요.",
      "수업 준비에서 전자칠판·영작 카드·문법 학습지를 선택하세요.",
      "채점 대기와 보낼 보고서를 열어 남은 업무를 확인하세요.",
    ],
    example: "중2 수업 전 영작 카드 4장을 골라 학생용으로 인쇄합니다.",
    next: [
      { label: "영작 카드", href: "/materials/activity-cards" },
      { label: "전자칠판 수업", href: "/materials/classroom" },
    ],
  },
  {
    id: "students",
    title: "학생별 학습 연결",
    href: "/students",
    paths: ["/students", "/homework", "/attendance"],
    purpose: "학생의 최근 결과·숙제·보고서를 연결해 다음 지도를 준비합니다.",
    steps: [
      "학생 관리에서 학생의 학습 보기를 누르세요.",
      "최근 성적과 배정중 숙제를 확인하세요.",
      "보충할 내용을 숙제로 배정하거나 보고서 작성으로 이동하세요.",
    ],
    example: "학생의 간접의문문 숙제를 확인한 뒤 누적 복습 카드를 준비합니다.",
    next: [
      { label: "학생 관리", href: "/students" },
      { label: "숙제 관리", href: "/homework" },
    ],
  },
  {
    id: "cards",
    title: "영작 카드 만들기",
    href: "/materials/activity-cards",
    paths: ["/materials/activity-cards"],
    purpose:
      "당일 마무리와 누적 복습에 사용할 카드를 고르고 A4 가로 네 칸으로 인쇄합니다.",
    steps: [
      "용도와 문법을 고르고 문항·정답·검수 상태를 확인하세요.",
      "학생용 또는 교사용을 선택하세요. 새 문항은 확인 표시 후 사용하세요.",
      "카드 인쇄를 눌러 A4·가로·배율 100%·여백 없음으로 출력하세요.",
      "벽면판 비교에서 12·16·20장의 크기를 확인하세요.",
    ],
    example:
      "같은 카드라도 누적 복습에서는 학생용 문법 이름을 숨깁니다. 인쇄된 단서와 교사가 준 추가 힌트는 구분해 확인합니다.",
    next: [
      { label: "조건 확인 훈련", href: "/create/condition-training" },
      { label: "문법 학습지", href: "/materials/grammar-practice" },
    ],
  },
  {
    id: "create",
    title: "출제하고 배분하기",
    href: "/create",
    paths: ["/create", "/tests", "/materials/questions"],
    purpose: "문제를 확인하고 시험을 보관한 뒤 응시할 학생을 지정합니다.",
    steps: [
      "시험 출제에서 문제·단어·혼합 또는 조건 확인 훈련을 선택하세요.",
      "학생용 문제와 교사용 정답·해설을 비교하세요.",
      "저장한 시험은 시험지 보관함에서 열 수 있습니다.",
      "채점·결과에서 응시 대상을 지정하고 결과를 입력하세요.",
    ],
    example:
      "함정 3문항은 전체 20문항 안에 포함됩니다. 23문항으로 늘어나지 않습니다.",
    next: [
      { label: "시험 출제", href: "/create" },
      { label: "채점·결과", href: "/grading" },
    ],
  },
  {
    id: "conditions",
    title: "조건 확인 훈련",
    href: "/create/condition-training",
    paths: ["/create/condition-training"],
    purpose: "발문과 조건을 읽고 답하는 연습 문제를 구성합니다.",
    steps: [
      "총 문항 수를 선택하세요. 함정 옵션은 기본으로 꺼져 있습니다.",
      "켜면 적용할 문항 수와 조건 유형을 고르세요.",
      "교사용 보기에서 정답 개수·필수 단어·단어 수를 확인하세요.",
      "정답을 알려주기 전에 요구 조건을 다시 확인하게 해보세요.",
    ],
    example:
      "정답 일부만 골랐다는 결과만으로 부주의라고 단정하지 않습니다. 교사가 원인을 확인합니다.",
    next: [
      { label: "조건 확인 훈련", href: "/create/condition-training" },
      { label: "시범 수업 체험", href: "/preview" },
    ],
  },
  {
    id: "grading",
    title: "채점과 교사 확인",
    href: "/grading",
    paths: ["/grading", "/materials/level-tests"],
    purpose: "미입력·부분점수·교사 확인이 필요한 답안을 구분하고 저장합니다.",
    steps: [
      "시험과 학생을 확인한 뒤 점수나 답안을 입력하세요.",
      "서술형은 정답과 허용답·부분점수 기준을 함께 확인하세요.",
      "결과 저장 후 학생 학습 보기나 학부모 분석 보고서로 이어가세요.",
    ],
    example:
      "레벨테스트의 분석 보고서는 교사가 의견·계획을 검토하고 보고서 확정을 눌러 최종본을 남깁니다.",
    next: [
      { label: "레벨테스트", href: "/materials/level-tests" },
      { label: "성적분석", href: "/analytics" },
    ],
  },
  {
    id: "reports",
    title: "학부모 상담과 보고서",
    href: "/report",
    paths: [
      "/report",
      "/reports",
      "/analytics",
      "/wrong-answers",
      "/error-notes",
    ],
    purpose: "관찰한 결과와 다음 지도를 학부모에게 설명할 자료로 정리합니다.",
    steps: [
      "학생 학습 보기에서 해당 학생의 보고서 작성을 여세요.",
      "시험 결과와 실제 관찰을 확인하고 지도 계획을 작성하세요.",
      "공개 내용과 내부 메모를 구분해 확인하세요.",
      "보고서를 저장하고 인쇄·공개 여부를 직접 결정하세요.",
    ],
    example:
      "지도 방향은 “문장 전체를 스스로 완성하도록 지도하겠습니다.”처럼 교사의 맞춤 지도 약속으로 씁니다.",
    next: [
      { label: "보고서 작성", href: "/report" },
      { label: "보고서 목록", href: "/reports" },
    ],
  },
  {
    id: "materials",
    title: "수업 자료 찾기",
    href: "/materials",
    paths: ["/materials"],
    purpose: "기존 지문·문제·단어와 수업용 학습지를 목적에 맞게 찾습니다.",
    steps: [
      "독해·출제용 자료와 수업 활동 자료를 구분해 선택하세요.",
      "새 문항의 검수 상태와 학년·난이도를 확인하세요.",
      "학생용 출력에서 정답이 드러나지 않는지 확인하세요.",
    ],
    example:
      "학교 정보는 출처와 확인일을 함께 보고 실제 학교 공지와 다시 대조합니다.",
    next: [
      { label: "수업 자료", href: "/materials" },
      { label: "학교 정보", href: "/materials/schools" },
    ],
  },
  {
    id: "settings",
    title: "기능 가이드 설정",
    href: "/settings/feature-guide",
    paths: ["/settings", "/guide", "/preview"],
    purpose: "계정별 자동 안내를 켜거나 끄고 필요한 도움말을 직접 엽니다.",
    steps: [
      "설정 → 기능 가이드에서 자동 안내를 켜거나 끄세요.",
      "꺼도 화면의 도움말 버튼은 사용할 수 있습니다.",
      "도움말 모음에서 업무별 사용 순서를 다시 확인하세요.",
    ],
    example: "자동 안내를 끈 뒤 다시 접속해도 해당 교사의 설정을 유지합니다.",
    next: [
      { label: "기능 가이드 설정", href: "/settings/feature-guide" },
      { label: "도움말 모음", href: "/guide" },
    ],
  },
];
export function guideForPath(path: string) {
  return (
    [...FEATURE_GUIDES]
      .sort(
        (a, b) =>
          Math.max(...b.paths.map((p) => p.length)) -
          Math.max(...a.paths.map((p) => p.length)),
      )
      .find((g) =>
        g.paths.some((p) => path === p || path.startsWith(p + "/")),
      ) ?? FEATURE_GUIDES[0]
  );
}
