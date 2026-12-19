import React from 'react';
import { ArrowRight, HelpCircle, Award } from 'lucide-react';
import { useBoothNavigation } from './hooks/useBoothNavigation';
import BoothNavBar from './components/BoothNavBar';
import BoothHub from './components/BoothHub';
import QuizCorner from './components/QuizCorner';
import StudyDnaApp from './components/StudyDnaApp';

export default function App() {
  const nav = useBoothNavigation();

  return (
    <div className="min-h-screen bg-[#f3efe6] font-sans text-zinc-900">
      <BoothNavBar
        activeView={nav.activeView}
        progress={nav.progress}
        pendingNavigation={nav.pendingNavigation}
        onNavigate={nav.requestNavigation}
        onConfirmNavigation={nav.confirmPendingNavigation}
        onCancelNavigation={nav.cancelPendingNavigation}
      />

      {nav.activeView === 'hub' && (
        <BoothHub
          boothState={nav.boothState}
          progress={nav.progress}
          studyParticipantCount={nav.studyParticipantCount}
          quizParticipantCount={nav.quizParticipantCount}
          onNavigate={nav.requestNavigation}
          onResetRecords={nav.handleResetAllRecords}
        />
      )}

      {nav.activeView === 'study' && (
        <div
          onClickCapture={nav.markStudyInteracted}
          onInputCapture={nav.markStudyInteracted}
          className="pb-10"
        >
          <StudyDnaApp key={nav.studyResetNonce} />

          {nav.progress.studyCompleted && (
            <div className="mx-auto mt-3 w-full max-w-md px-3">
              <div className="animate-pop-in rounded-2xl border-2 border-zinc-900 bg-[#fef08a] p-4 shadow-hard">
                {nav.progress.allCompleted ? (
                  <div className="mb-3 flex items-center gap-2 rounded-xl border border-zinc-900 bg-[#d9f99d] px-3 py-2 text-xs font-bold text-zinc-900">
                    <Award className="h-4 w-4 shrink-0 text-[#2563eb]" />
                    <span>
                      2개 코너 체험 완료! 부스 스태프에게 화면을 보여 주세요.
                    </span>
                  </div>
                ) : (
                  <p className="mb-2 text-xs font-semibold text-zinc-800">
                    학습법 찾기를 완료했어요! 이제 모의수업 퀴즈에도 도전해 볼까요?
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => nav.requestNavigation('quiz', { force: true })}
                  className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-zinc-900 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white shadow-hard-sm transition hover:bg-[#1d4ed8] active:translate-y-0.5 active:shadow-none"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>
                    {nav.progress.quizCompleted
                      ? '모의수업 퀴즈 다른 주제 풀러 가기'
                      : '모의수업 퀴즈 체험하러 가기'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {nav.activeView === 'quiz' && (
        <QuizCorner
          key={nav.quizResetNonce}
          boothState={nav.boothState}
          progress={nav.progress}
          onBusyChange={nav.setIsQuizBusy}
          onQuizComplete={nav.handleQuizCompleted}
          onGoToStudy={() => nav.requestNavigation('study', { force: true })}
        />
      )}
    </div>
  );
}