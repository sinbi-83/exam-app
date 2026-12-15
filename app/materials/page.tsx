import HubCard from '@/app/components/HubCard'

// 큰 메뉴 "자료" 첫 화면: 지문 / 문제은행 / 단어은행 / 지문 단어장 / 레벨테스트 / 학교 정보
export default function MaterialsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-xl font-semibold text-gray-800">자료</h1>
      <p className="mb-6 text-sm text-gray-500">시험에 쓰는 지문·문제·단어를 모아 둔 곳입니다.</p>
      <div className="grid gap-4 md:grid-cols-3">
        <HubCard icon="🗂️" title="영작 활동 카드" description="당일 마무리·누적 복습 · A4 가로 네 칸 · 벽면판 크기 비교" href="/materials/activity-cards" />
        <HubCard icon="🖊️" title="전자칠판 수업" description="질문 확인 · 학생 근거 표시 · 종이에 고쳐 쓰기 · 새 지문 적용" href="/materials/classroom" />
        <HubCard icon="📝" title="문법 학습지" description="to부정사 세부 목표 선택 · 예제 검토 · 학습지 인쇄" href="/materials/grammar-practice" />
        <HubCard icon="✍️" title="서술형 학습지" description="초3 Level 1 기본 문장 만들기 · 학생용 문제지와 교사용 정답지" href="/materials/writing-lab" />
        <HubCard
          icon="📄"
          title="지문"
          description="AI 지문과 외부지문(교과서·출판사 지문)"
          href="/materials/passages"
          extra={[
            { label: 'AI 지문', href: '/materials/passages/ai' },
            { label: '외부지문', href: '/materials/passages/external' },
          ]}
        />
        <HubCard
          icon="🏦"
          title="문제은행"
          description="AI 지문으로 만든 문제 세트와 문항 검색"
          href="/materials/questions"
          extra={[{ label: '문항 검색', href: '/materials/questions/search' }]}
        />
        <HubCard icon="📒" title="단어은행" description="단어 뜻·난이도 검수, 확인 필요 단어 사용하기" href="/materials/vocabulary" />
        <HubCard icon="📗" title="지문 단어장" description="지문 속 단어로 A4 단어지·단어 테스트지 출력" href="/materials/wordbooks" />
        <HubCard icon="📏" title="레벨테스트" description="학년별 A형·B형 시험지 인쇄·태블릿 응시, 채점과 추천 수업 수준" href="/materials/level-tests" />
        <HubCard icon="🏫" title="학교 정보" description="지역별 학교의 교과서·시험 일정·평가 비율·출제 경향" href="/materials/schools" />
      </div>
    </div>
  )
}

