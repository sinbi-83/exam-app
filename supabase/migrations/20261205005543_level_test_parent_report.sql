-- 기존 응시 결과와 소유자 RLS는 그대로 두고 보고서 초안·확정 이력만 추가한다.
alter table public.level_test_results add column if not exists analysis_report jsonb;
comment on column public.level_test_results.analysis_report is
  '영역별 분석 보고서 v1: 교사용 초안과 확정본 이력. 학부모 출력에는 내부 메모 제외.';
