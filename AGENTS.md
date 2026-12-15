# 보스턴S영어 작업 인계

- 시작할 때 README.md, docs/upgrade/전체기능대장.md, docs/upgrade/개발인수인계.md를 확인한다. 문서의 완료와 실제 운영 반영·교육적 검수를 구분한다.
- 현재 운영 버전과 브랜치·미커밋 상태를 먼저 확인한다. 기존 작업본·과거 시험 스냅샷·교사 작성문을 덮어쓰지 않는다.
- 실제 배포·운영 DB구조 변경·반 관리 병합은 해당 작업의 사용자 승인을 확인한다. main푸시는 운영 배포다.
- 학생 정보·원본 답안·상담 원문·환경파일·키·토큰을 출력하거나 Git에 넣지 않는다. service_role은 쓰지 않는다.
- Preview는 가상 자료 체험 전용이다. 운영 자료 접근 차단을 풀어 테스트하지 않는다. 공개/내부 메모와 원래 단서/교사 추가 도움을 구분한다.
- 새 문항은 조건·정답·허용답·단어 수·해설을 대조하고 별도 검수한다. 자동 검사 통과만으로 교육적 난이도를 확정하지 않는다.
- 결과는 완료·부분 구현·미구현·미검증으로 나누고 실제 검증 근거와 다음 수정 위치를 남긴다.

- 새 수업 자료는 기초·중급·고급, 개별 문항은 기본·응용·심화, 학습 범위는 이전 학년 보강·현행(현재 학년)·선행으로 구분한다. 수준별 기본 구성은 7/3/0, 3/5/2, 2/3/5이다. 자료 제작은 data/passages/README.md를 따른다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
