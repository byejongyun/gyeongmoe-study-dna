import React, { useState } from 'react';
import {
  BookOpen,
  HelpCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Sparkles,
  Award,
  RotateCcw,
} from 'lucide-react';
import { getActiveQuizTopics, QUIZ_TOPICS } from '../data/quizTopics';

export default function BoothHub({
  boothState,
  progress,
  studyParticipantCount,
  quizParticipantCount,
  onNavigate,
  onResetRecords,
}) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const activeQuizCount = getActiveQuizTopics().length;
  const totalQuizCount = QUIZ_TOPICS.length;
  const latestQuiz = progress.latestQuizRecord;
  const hasAnyRecord = progress.studyCompleted || progress.quizCompleted;

  return (
    <div className="mx-auto w-full max-w-md px-3 py-5">
      <div className="bg-notebook-grid shadow-notebook-frame relative overflow-hidden rounded-[28px] border-[1.5px] border-zinc-900 px-5 pb-7 pt-5">
        {/* 상단 브랜드 배지 */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-white px-3.5 py-1.5 text-xs font-bold tracking-tight text-zinc-900 shadow-hard-sm">
            <BookOpen className="h-3.5 w-3.5 text-[#2563eb]" />
            <span>2026 경뫼제 × 교육탐구실천</span>
          </div>
          <span className="-rotate-2 rounded-lg border border-zinc-900 bg-[#fef08a] px-2.5 py-1 text-[11px] font-bold text-zinc-900">
            12.24 부스
          </span>
        </div>

        {/* 타이틀 섹션 */}
        <div className="mb-6 text-center">
          <p className="mb-1.5 text-xs font-extrabold tracking-[0.14em] text-[#2563eb]">
            EDUCATION STUDY &amp; LAB BOOTH
          </p>
          <h1 className="inline-block text-[28px] font-black tracking-tight text-zinc-900">
            <span className="bg-[linear-gradient(transparent_58%,#d9f99d_58%)] px-1.5">
              교탐실 부스 체험관
            </span>
          </h1>
          <p className="mt-2.5 text-[14px] font-medium leading-relaxed text-zinc-600">
            교육 서재 &amp; 수업 실험실에 오신 걸 환영해요!
            <br />
            원하는 코너를 골라 바로 체험해 보세요.
          </p>
        </div>

        {/* 두 코너 완료 현황 / 스태프 확인용 리워드 인증 카드 */}
        {progress.allCompleted ? (
          <div className="animate-pop-in relative mb-6 rounded-2xl border-[1.5px] border-zinc-900 bg-[#fef08a] p-4 shadow-hard-sm">
            <div className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-20 -translate-x-1/2 rotate-1 border border-zinc-900/20 bg-[#d8b4fe]/75" />
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-zinc-900 bg-white">
                <Award className="h-5 w-5 text-[#2563eb]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border border-zinc-900 bg-[#bef264] px-2 py-0.5 text-[11px] font-bold text-zinc-900">
                    2/2 코너 완료
                  </span>
                  <span className="text-xs font-semibold text-zinc-700">
                    스태프 확인용
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold tracking-tight text-zinc-900">
                  두 가지 체험을 모두 마쳤어요!
                </p>
                <p className="mt-0.5 text-xs font-normal leading-relaxed text-zinc-700">
                  부스 스태프에게 이 화면을 보여 주시면 간식·음료 리워드를 안내해 드려요.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-5 flex items-center justify-between rounded-2xl border-[1.5px] border-zinc-900 bg-white px-4 py-2.5 shadow-hard-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-800">
              <Sparkles className="h-4 w-4 text-[#2563eb]" />
              <span>내 부스 체험 스탬프</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-zinc-900 px-2 py-0.5 ${
                  progress.studyCompleted
                    ? 'bg-[#d9f99d] text-zinc-900'
                    : 'bg-zinc-100 text-zinc-500'
                }`}
              >
                {progress.studyCompleted ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Circle className="h-3 w-3" />
                )}
                학습법
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-zinc-900 px-2 py-0.5 ${
                  progress.quizCompleted
                    ? 'bg-[#fef08a] text-zinc-900'
                    : 'bg-zinc-100 text-zinc-500'
                }`}
              >
                {progress.quizCompleted ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Circle className="h-3 w-3" />
                )}
                퀴즈
              </span>
            </div>
          </div>
        )}

        {/* 2개 코너 선택 카드 */}
        <div className="space-y-4">
          {/* 코너 1: 나만의 학습법 찾기 */}
          <button
            type="button"
            onClick={() => onNavigate('study')}
            className="group relative block w-full rounded-2xl border-[1.5px] border-zinc-900 bg-white p-5 text-left shadow-hard transition-all hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            <div className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 border border-zinc-900/15 bg-[#d9f99d]/90" />
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#2563eb]">
                <BookOpen className="h-4 w-4" />
                CORNER 01
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold ${
                  progress.studyCompleted
                    ? 'bg-[#d9f99d] text-zinc-900'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                {progress.studyCompleted ? '참여 완료' : '미참여'}
              </span>
            </div>

            <h2 className="text-lg font-extrabold tracking-tight text-zinc-900">
              나만의 학습법 찾기
            </h2>
            <p className="mt-1 text-xs font-normal leading-relaxed text-zinc-600">
              내 머리에 딱 맞는 공부 캐릭터를 진단하고 맞춤 학습 전략 카드를 받아 보세요.
            </p>

            {progress.studyCompleted && boothState.study?.characterLabel && (
              <div className="mt-3 rounded-xl border border-zinc-900/20 bg-[#f8fafc] px-3 py-2 text-xs font-normal text-zinc-700">
                <span className="font-semibold text-[#2563eb]">이전 결과:</span>{' '}
                <strong className="font-bold text-zinc-900">
                  {boothState.study.characterLabel}
                </strong>
                {boothState.study.userName ? ` (${boothState.study.userName}님)` : ''}
              </div>
            )}

            <div className="mt-3.5 flex items-center justify-between border-t border-dashed border-zinc-300 pt-3 text-xs font-bold text-zinc-900">
              <span>
                {progress.studyCompleted
                  ? '다시 진단하거나 결과 확인하기'
                  : '학습법 진단 시작하기'}
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-zinc-900 bg-[#d9f99d] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </button>

          {/* 코너 2: 모의수업 퀴즈 */}
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="group relative block w-full rounded-2xl border-[1.5px] border-zinc-900 bg-white p-5 text-left shadow-hard transition-all hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            <div className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 border border-zinc-900/15 bg-[#fef08a]/90" />
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#2563eb]">
                <HelpCircle className="h-4 w-4" />
                CORNER 02
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold ${
                  progress.quizCompleted
                    ? 'bg-[#fef08a] text-zinc-900'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                {progress.quizCompleted
                  ? `참여 완료 (${progress.completedQuizCount}/${activeQuizCount})`
                  : '미참여'}
              </span>
            </div>

            <h2 className="text-lg font-extrabold tracking-tight text-zinc-900">
              교탐실 모의수업 퀴즈
            </h2>
            <p className="mt-1 text-xs font-normal leading-relaxed text-zinc-600">
              총 {totalQuizCount}개 모의수업 중 랜덤으로 주제를 뽑아 퀴즈에 도전해 보세요!
              <span className="ml-1 font-semibold text-[#2563eb]">
                (현재 {activeQuizCount}개 주제 오픈)
              </span>
            </p>

            {latestQuiz && (
              <div className="mt-3 rounded-xl border border-zinc-900/20 bg-[#fefce8] px-3 py-2 text-xs font-normal text-zinc-700">
                <span className="font-semibold text-zinc-900">최근 참여:</span>{' '}
                {latestQuiz.topicTitle} (제작 {latestQuiz.creator}) ·{' '}
                <strong className="font-bold text-[#2563eb]">
                  {latestQuiz.score}/{latestQuiz.totalQuestions} 정답
                </strong>
              </div>
            )}

            <div className="mt-3.5 flex items-center justify-between border-t border-dashed border-zinc-300 pt-3 text-xs font-bold text-zinc-900">
              <span>
                {progress.quizCompleted
                  ? '다른 퀴즈 랜덤으로 뽑아보기'
                  : `${totalQuizCount}개 주제 보드에서 랜덤 뽑기`}
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-zinc-900 bg-[#fef08a] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </button>
        </div>

        {/* 누적 참여자 수 배지 */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {studyParticipantCount !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700">
              <span className="h-2 w-2 rounded-full bg-[#2563eb]" />
              <span>
                학습법 진단{' '}
                <strong className="font-bold text-[#2563eb]">
                  {studyParticipantCount}명
                </strong>{' '}
                참여
              </span>
            </div>
          )}
          {quizParticipantCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>
                퀴즈{' '}
                <strong className="font-bold text-zinc-900">
                  {quizParticipantCount}회
                </strong>{' '}
                도전
              </span>
            </div>
          )}
        </div>

        {/* 공용 태블릿·재도전용 로컬 기록 초기화 */}
        {hasAnyRecord && (
          <div className="mt-6 border-t border-dashed border-zinc-300 pt-4 text-center">
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                다시 참여하기 (이 기기 기록 초기화)
              </button>
            ) : (
              <div className="animate-pop-in rounded-xl border-[1.5px] border-zinc-900 bg-white p-3 text-left shadow-hard-sm">
                <p className="text-xs font-semibold text-zinc-800">
                  이 기기에 저장된 학습법·퀴즈 완료 기록을 지우고 처음부터 다시 체험할까요?
                </p>
                <p className="mt-0.5 text-[11px] font-normal text-zinc-500">
                  (부스 공용 기기 다음 방문객 안내용 · 서버 누적 통계는 유지됩니다)
                </p>
                <div className="mt-2.5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1 text-xs font-semibold text-zinc-700"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingReset(false);
                      onResetRecords();
                    }}
                    className="rounded-lg border-[1.5px] border-zinc-900 bg-rose-500 px-3 py-1 text-xs font-bold text-white"
                  >
                    기록 초기화
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}