// 왼쪽 메뉴(데스크탑 SidebarNav)와 모바일 메뉴(MobileNav)가 함께 쓰는 메뉴 목록 (5단계 메뉴 개편, 2026-09-28).
// 예전에는 두 파일에 목록이 따로 있어서 모바일에 외부지문저장소가 빠져 있었다 → 한 곳에서만 관리한다.
//
// 큰 메뉴 3개: 자료(지문 / 외부지문저장소 / 문제은행 / 문항 검색 / 단어은행 / 지문 단어장), 시험 출제(문제 시험 / 단어 시험), 시험 관리(시험지 보관함 / 채점·결과)
// 나머지(학생관리·운영관리·알림)는 이름과 위치만 정리했다 (기능·주소 그대로).
// 옛 주소 → 새 주소 연결은 config/legacyRoutes.json.
// 6단계 A (2026-09-29): 문항 검색(/materials/questions/search)과 외부지문저장소를 자료 아래 메뉴 항목으로 꺼냈다
//   (전에는 자료·지문 첫 화면 카드에서만 들어갈 수 있었다). 주소는 5단계 그대로.
// 지문 단어장 (2026-10-19): 외부지문 🔵 단어 → A4 단어지·단어 테스트지 (/materials/wordbooks).
// 레벨테스트 (2026-10-25): 학년(초3~고3)별 A형·B형 시험지 인쇄·태블릿 응시·채점·추천 반 (/materials/level-tests).
// 학교 정보 (2026-10-29): 지역 폴더 → 학교 카드 → 학교 상세(교과서·시험 일정·평가 비율 등) (/materials/schools).
// 대시보드 (2026-10-27): 로그인 뒤 첫 화면 (/dashboard). 옛 문제 생성기(/)는 레거시 메뉴에 그대로.

export type NavItem = {
  label: string
  href: string
  icon: string
  // 이 메뉴가 "지금 보는 화면"으로 표시될 주소 앞부분 (없으면 href)
  match?: string[]
}
export type NavGroup = {
  title: string
  href?: string // 큰 메뉴 첫 화면 (중메뉴 안내 + [출제] 입구)
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: '대시보드',
    href: '/dashboard',
    items: [{ label: '오늘 할 일', href: '/dashboard', icon: '🏠' }],
  },
  {
    title: '자료',
    href: '/materials',
    items: [
      { label: '지문', href: '/materials/passages', icon: '📄' },
      { label: '외부지문저장소', href: '/materials/passages/external', icon: '🧩' },
      { label: '문제은행', href: '/materials/questions', icon: '🏦' },
      { label: '문항 검색', href: '/materials/questions/search', icon: '🔎' },
      { label: '문법 학습지', href: '/materials/grammar-practice', icon: '📝' },
      { label: '영작 활동 카드', href: '/materials/activity-cards', icon: '🗂️' },
      { label: '전자칠판 수업', href: '/materials/classroom', icon: '🖊️' },
      { label: '단어은행', href: '/materials/vocabulary', icon: '📒' },
      { label: '지문 단어장', href: '/materials/wordbooks', icon: '📗' },
      { label: '레벨테스트', href: '/materials/level-tests', icon: '📏' },
      { label: '학교 정보', href: '/materials/schools', icon: '🏫' },
    ],
  },
  {
    title: '시험 출제',
    href: '/create',
    items: [
      { label: '문제 시험', href: '/create/problem', icon: '📋' },
      { label: '단어 시험', href: '/create/word', icon: '🔤' },
      { label: '혼합 시험', href: '/create/mixed', icon: '🧪' },
      { label: '조건 확인 훈련', href: '/create/condition-training', icon: '🔎' },
    ],
  },
  {
    title: '시험 관리',
    href: '/tests',
    items: [
      { label: '시험지 보관함', href: '/tests', icon: '🗄️' },
      { label: '채점·결과', href: '/grading', icon: '✏️' },
    ],
  },
  {
    title: '학생관리',
    items: [
      { label: '학생관리', href: '/students', icon: '👥' },
      { label: '보고서 작성', href: '/report', icon: '📝' },
      { label: '보고서 목록', href: '/reports', icon: '🗂️' },
      { label: '성적분석', href: '/analytics', icon: '📈' },
      { label: '출석관리', href: '/attendance', icon: '✅' },
      { label: '숙제관리', href: '/homework', icon: '📚' },
      { label: '오답 분석', href: '/wrong-answers', icon: '🔍' },
    ],
  },
  {
    title: '운영관리',
    items: [
      { label: '설정', href: '/settings', icon: '⚙️' },
      { label: '기능 가이드', href: '/settings/feature-guide', icon: '📖' },
      { label: 'API 사용량', href: '/api-usage', icon: '📊' },
      { label: '수업 일정', href: '/schedule', icon: '📅' },
      { label: '원비 관리', href: '/tuition', icon: '💰' },
    ],
  },
  {
    title: '알림',
    items: [{ label: '학부모 알림', href: '/notifications', icon: '🔔' }],
  },
]

export const NAV_LEGACY: NavItem[] = [
  { label: '이전 문제 생성기', href: '/legacy/generator', icon: '🕐' },
  { label: '시험지 기록', href: '/history', icon: '📜' },
]

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix + '/')

// 이 메뉴 주소 중 지금 화면에 맞는 가장 긴 것의 길이 (안 맞으면 -1)
function matchLength(item: NavItem, pathname: string): number {
  return Math.max(-1, ...(item.match ?? [item.href]).filter((p) => under(pathname, p)).map((p) => p.length))
}

// 이 메뉴가 지금 화면인지. /tests 아래(시험 상세·인쇄)는 시험지 보관함으로 본다.
// 여러 메뉴가 맞으면 가장 구체적인 것만 (예: /materials/questions/search → 문항 검색, 문제은행 아님)
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  const mine = matchLength(item, pathname)
  if (mine < 0) return false
  return NAV_GROUPS.every((g) => g.items.every((other) => other === item || matchLength(other, pathname) <= mine))
}

export function activeNavGroup(pathname: string): string | null {
  for (const g of NAV_GROUPS) {
    if ((g.href && pathname === g.href) || g.items.some((it) => isNavItemActive(it, pathname))) return g.title
  }
  return null
}
