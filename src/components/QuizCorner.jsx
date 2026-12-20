import React, { useState } from 'react';
import {
  Shuffle,
  Sparkles,
  User,
  Lock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Award,
  Lightbulb,
  Send,
  Layers,
  FileText,
} from 'lucide-react';
import { useQuizSession } from '../hooks/useQuizSession';
import {
  getQuestionTypeLabel,
  hasQuestionImage,
} from '../utils/quizEngine';

const CIRCLE_NUMBERS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

function renderHighlightedParagraph(text, highlightMarkers = false) {
  if (!highlightMarkers || typeof text !== 'string') return text;
  const parts = text.split(/([①②③④⑤])/g);
  return parts.map((part, i) =>
    ['①', '②', '③', '④', '⑤'].includes(part) ? (
      <span
        key={i}
        className="mx-0.5 inline-flex items-center rounded bg-[#2563eb] px-1 py-0.5 text-[11px] font-bold leading-none text-white"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export default function QuizCorner({
  boothState,
  progress,
  onBusyChange,
  onQuizComplete,
  onGoToStudy,
}) {
  const [imageLoadFailed, setImageLoadFailed] = useState({});

  const quiz = useQuizSession({
    completedTopicIds: progress.completedTopicIds,
    lastTopicId: boothState.quiz?.lastTopicId || null,
    onBusyChange,
    onQuizComplete,
  });

  const completedSet = new Set(progress.completedTopicIds);

  const handleShortAnswerSubmit = (e) => {
    e.preventDefault();
    quiz.submitCurrentAnswer(quiz.shortAnswerInput);
  };

  return (
    <div className="mx-auto w-full max-w-md px-3 py-5">
      <div className="bg-notebook-grid shadow-notebook-frame relative overflow-hidden rounded-[28px] border-[1.5px] border-zinc-900 px-5 pb-7 pt-5">
        {/* 공통 상단 태그 */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-white px-3.5 py-1.5 text-xs font-bold tracking-tight text-zinc-900 shadow-hard-sm">
            <Layers className="h-3.5 w-3.5 text-[#2563eb]" />
            <span>교탐실 모의수업 퀴즈</span>
          </div>
          <span className="-rotate-2 rounded-lg border border-zinc-900 bg-[#fef08a] px-2.5 py-1 text-[11px] font-bold text-zinc-900">
            오픈 {quiz.activeTopics.length} / {quiz.allTopics.length}주제
          </span>
        </div>

        {/* PHASE 1 & 2: 8개 주제 보드 (2x4) & 감속 랜덤 추첨 */}
        {(quiz.phase === 'board' || quiz.phase === 'rolling') && (
          <div className="animate-pop-in">
            <div className="mb-6 text-center">
              <p className="text-xs font-extrabold tracking-[0.14em] text-[#2563eb]">
                MOCK CLASS QUIZ ROULETTE
              </p>
              <h1 className="mt-1.5 inline-block text-[26px] font-black tracking-tight text-zinc-900 sm:text-[28px]">
                <span className="bg-[linear-gradient(transparent_58%,#d9f99d_58%)] px-1.5">
                  오늘의 모의수업 퀴즈 뽑기
                </span>
              </h1>
              <p className="mt-2.5 text-[14px] font-medium leading-relaxed text-zinc-600">
                교탐실 동아리원 {quiz.allTopics.length}명의 모의수업 주제 중
                <br />
                현재 공개된 주제가 랜덤으로 배정됩니다!
              </p>
            </div>

            {/* 8개 주제 카드 보드 (2x4 대칭 그리드) */}
            <div className="mb-6 grid grid-cols-2 gap-2.5">
              {quiz.allTopics.map((topic, index) => {
                const isHighlighted = quiz.highlightedSlotIndex === index;
                const isCompleted = completedSet.has(topic.id);
                const isActive = topic.isActive;

                let cardStyle =
                  'border-zinc-300 bg-white/75 text-zinc-400';
                if (isActive) {
                  cardStyle =
                    'border-zinc-900 bg-white text-zinc-900 shadow-hard-sm';
                }
                if (isHighlighted) {
                  cardStyle =
                    'z-10 scale-[1.04] border-zinc-900 bg-[#fef08a] text-zinc-900 ring-2 ring-[#2563eb] shadow-hard';
                }

                return (
                  <div
                    key={topic.id}
                    className={`relative flex min-h-[96px] flex-col justify-between rounded-2xl border-[1.5px] p-3 transition-all duration-100 ${cardStyle}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[11px] font-bold ${
                          isActive || isHighlighted
                            ? 'text-[#2563eb]'
                            : 'text-zinc-400'
                        }`}
                      >
                        #{String(topic.slotNumber).padStart(2, '0')}
                      </span>
                      {isActive ? (
                        isCompleted ? (
                          <span className="rounded-full border border-zinc-900 bg-[#d9f99d] px-2 py-0.5 text-[10px] font-bold leading-none text-zinc-900">
                            완료
                          </span>
                        ) : (
                          <span className="rounded-full border border-zinc-900 bg-[#eff6ff] px-2 py-0.5 text-[10px] font-bold leading-none text-[#2563eb]">
                            OPEN
                          </span>
                        )
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-zinc-400" />
                      )}
                    </div>

                    <div className="my-1.5">
                      <p className="line-clamp-2 text-[13px] font-bold leading-snug tracking-tight">
                        {isActive ? topic.shortTitle : '주제 공개 예정'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 border-t border-dashed border-current/20 pt-1.5 text-[11px] font-medium">
                      <User className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {isActive ? `제작 ${topic.creator}` : '준비 중'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 랜덤 추첨 CTA 버튼 */}
            <button
              type="button"
              disabled={quiz.phase === 'rolling'}
              onClick={quiz.startRandomDraw}
              className={`flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-zinc-900 px-5 py-4 text-base font-bold tracking-tight transition-all ${
                quiz.phase === 'rolling'
                  ? 'cursor-wait bg-[#fef08a] text-zinc-900'
                  : 'bg-[#2563eb] text-white shadow-hard hover:bg-[#1d4ed8] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
              }`}
            >
              <Shuffle
                className={`h-5 w-5 ${
                  quiz.phase === 'rolling' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {quiz.phase === 'rolling'
                  ? '랜덤 퀴즈 추첨 중...'
                  : '랜덤 퀴즈 뽑기'}
              </span>
            </button>

            <p className="mt-3 text-center text-xs font-normal text-zinc-500">
              추첨은 현재 오픈된 {quiz.activeTopics.length}개 모의수업 중에서 진행되며, 아직 안 푼 주제를 우선 배정해요.
            </p>
          </div>
        )}

        {/* PHASE 3: 추첨 확정 전환 카드 + 실물 최종 결과물 사전 확인 안내 */}
        {quiz.phase === 'reveal' && quiz.selectedTopic && (
          <div className="animate-pop-in py-1">
            <div className="relative rounded-2xl border-[1.5px] border-zinc-900 bg-white p-5 text-center shadow-hard">
              <div className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-20 -translate-x-1/2 border border-zinc-900/15 bg-[#d9f99d]/90" />

              <div className="mb-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-[#fef08a] px-3 py-1 text-xs font-bold text-zinc-900">
                  <Sparkles className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>추첨 완료!</span>
                </span>
              </div>

              <p className="text-xs font-semibold text-[#2563eb]">
                {quiz.selectedTopic.subjectTag} · 총{' '}
                {quiz.selectedTopic.questions.length}문항
              </p>

              <h2 className="mt-1.5 text-xl font-black leading-snug tracking-tight text-zinc-900">
                {quiz.selectedTopic.title}
              </h2>

              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-[#f8fafc] px-3.5 py-1 text-xs font-semibold text-zinc-900">
                  <User className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>제작자: {quiz.selectedTopic.creator}</span>
                </span>
              </div>

              <p className="mt-4 rounded-xl border border-zinc-200 bg-[#fdfcf8] p-3 text-xs font-normal leading-relaxed text-zinc-600">
                {quiz.selectedTopic.summary}
              </p>

              {/* 실물 최종 결과물 사전 열람 안내 박스 */}
              <div className="mt-4 rounded-2xl border-[1.5px] border-zinc-900 bg-[#fef9c3] p-3.5 text-left shadow-hard-sm">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-zinc-900 bg-white">
                    <FileText className="h-4 w-4 text-[#2563eb]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-zinc-900">
                      퀴즈 풀기 전 잠깐! 최종 결과물을 먼저 보고 와 주세요
                    </p>
                    <p className="mt-1 text-xs font-normal leading-relaxed text-zinc-700">
                      이 퀴즈는 부스에 전시된{' '}
                      <strong className="font-bold text-[#2563eb]">
                        {quiz.selectedTopic.creator} 동아리원의 최종 결과물
                      </strong>
                      을 보고 풀 수 있도록 제작되었어요. 먼저 부스 테이블의 실물
                      자료에서{' '}
                      <strong className="font-bold text-zinc-900">
                        {quiz.selectedTopic.creator}
                      </strong>{' '}
                      결과물을 살펴본 뒤 퀴즈를 시작해 주세요!
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={quiz.beginQuizPlay}
                  className="flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-zinc-900 bg-[#2563eb] px-5 py-3.5 text-sm font-bold text-white shadow-hard-sm transition active:translate-y-0.5 active:shadow-none"
                >
                  <span>최종 결과물 확인 완료 · 퀴즈 시작하기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={quiz.returnToBoard}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>보드로 돌아가 다시 뽑기</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 4: 퀴즈 풀이 화면 */}
        {quiz.phase === 'playing' &&
          quiz.selectedTopic &&
          quiz.currentQuestion && (
            <div className="animate-pop-in">
              {/* 상단 주제·제작자·진행률 헤더 */}
              <div className="mb-4 rounded-2xl border-[1.5px] border-zinc-900 bg-white p-3.5 shadow-hard-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold tracking-tight text-zinc-900">
                      {quiz.selectedTopic.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-zinc-600">
                      <User className="h-3 w-3 text-[#2563eb]" />
                      <span>제작자: {quiz.selectedTopic.creator}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border-[1.5px] border-zinc-900 bg-[#d9f99d] px-2.5 py-0.5 text-xs font-bold text-zinc-900">
                    {quiz.currentQuestionIndex + 1} / {quiz.totalQuestions}
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full border border-zinc-900 bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-[#2563eb] transition-all duration-300"
                    style={{ width: `${Math.max(8, quiz.progressPercent)}%` }}
                  />
                </div>
              </div>

              {/* 문항 카드 */}
              <div className="rounded-2xl border-[1.5px] border-zinc-900 bg-white p-5 shadow-hard">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-zinc-900 bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb]">
                    Q{quiz.currentQuestionIndex + 1} ·{' '}
                    {getQuestionTypeLabel(quiz.currentQuestion)}
                  </span>
                </div>

                <h2 className="whitespace-pre-line text-[15px] font-bold leading-relaxed tracking-tight text-zinc-900">
                  {quiz.currentQuestion.question}
                </h2>

                {/* 제시 사례 박스 (caseText가 있을 때만 표시) */}
                {quiz.currentQuestion.caseText && (
                  <div className="mt-3 rounded-xl border border-dashed border-zinc-400 bg-[#f8fafc] p-3 text-xs font-normal leading-relaxed text-zinc-700">
                    <span className="mb-1 inline-block rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      제시 사례
                    </span>
                    <p className="mt-1">{quiz.currentQuestion.caseText}</p>
                  </div>
                )}

                {/* 비교 지문 박스 (caseSections가 있을 때만 표시 — 예: 원본 글 vs AI 요약본) */}
                {Array.isArray(quiz.currentQuestion.caseSections) &&
                  quiz.currentQuestion.caseSections.length > 0 && (
                    <div className="mt-3.5 space-y-3">
                      {quiz.currentQuestion.caseSections.map((section, sIdx) => {
                        const isHighlight = section.tone === 'highlight';
                        return (
                          <div
                            key={sIdx}
                            className={`rounded-xl border-[1.5px] p-3.5 text-[12.5px] font-normal leading-[1.75] text-zinc-800 ${
                              isHighlight
                                ? 'border-[#2563eb]/60 bg-[#eff6ff]/70'
                                : 'border-zinc-300 bg-[#f8fafc]'
                            }`}
                          >
                            <span
                              className={`mb-2 inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                isHighlight
                                  ? 'bg-[#2563eb] text-white'
                                  : 'bg-zinc-900 text-white'
                              }`}
                            >
                              {section.label}
                            </span>
                            <div className="space-y-2">
                              {Array.isArray(section.paragraphs) &&
                                section.paragraphs.map((para, pIdx) => (
                                  <p key={pIdx}>
                                    {renderHighlightedParagraph(
                                      para,
                                      isHighlight
                                    )}
                                  </p>
                                ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                {/* 이미지 영역 (경로가 있을 때만 표시) */}
                {hasQuestionImage(quiz.currentQuestion) &&
                  !imageLoadFailed[quiz.currentQuestion.id] && (
                    <div className="mt-3 overflow-hidden rounded-xl border-[1.5px] border-zinc-900 bg-zinc-50">
                      <img
                        src={quiz.currentQuestion.imageUrl}
                        alt={
                          quiz.currentQuestion.imageAlt ||
                          `${quiz.selectedTopic.title} 문항 ${quiz.currentQuestionIndex + 1} 참고 이미지`
                        }
                        className="max-h-60 w-full object-contain"
                        loading="lazy"
                        onError={() =>
                          setImageLoadFailed((prev) => ({
                            ...prev,
                            [quiz.currentQuestion.id]: true,
                          }))
                        }
                      />
                    </div>
                  )}

                {/* O / X 선택형 */}
                {quiz.currentQuestion.type === 'ox' && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {['O', 'X'].map((choice) => {
                      const answered = Boolean(quiz.currentFeedback);
                      const isCorrectChoice =
                        quiz.currentQuestion.correctAnswer === choice;
                      const isPicked =
                        quiz.currentFeedback?.selectedRaw === choice;

                      let btnStyle =
                        'border-zinc-900 bg-white text-zinc-900 shadow-hard-sm hover:bg-[#eff6ff]';
                      if (answered) {
                        if (isCorrectChoice) {
                          btnStyle =
                            'border-zinc-900 bg-[#d9f99d] text-zinc-900';
                        } else if (isPicked) {
                          btnStyle =
                            'border-zinc-900 bg-rose-100 text-rose-800';
                        } else {
                          btnStyle =
                            'border-zinc-200 bg-zinc-50 text-zinc-400';
                        }
                      }

                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={answered}
                          onClick={() => quiz.submitCurrentAnswer(choice)}
                          className={`flex flex-col items-center justify-center rounded-2xl border-[1.5px] py-6 transition-all active:translate-y-0.5 ${btnStyle}`}
                        >
                          <span className="text-4xl font-black leading-none">
                            {choice}
                          </span>
                          <span className="mt-1.5 text-xs font-semibold">
                            {choice === 'O' ? '맞다' : '아니다'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 가변 N지선다 객관식 */}
                {quiz.currentQuestion.type === 'choice' &&
                  Array.isArray(quiz.currentQuestion.options) && (
                    <div
                      className={`mt-4 ${
                        quiz.currentQuestion.options.length === 2
                          ? 'grid grid-cols-2 gap-2.5'
                          : 'space-y-2.5'
                      }`}
                    >
                      {quiz.currentQuestion.options.map((optionText, idx) => {
                        const answered = Boolean(quiz.currentFeedback);
                        const isCorrectOption =
                          quiz.currentQuestion.correctIndex === idx;
                        const isPicked =
                          quiz.currentFeedback?.selectedRaw === idx;
                        const isBinary =
                          quiz.currentQuestion.options.length === 2;

                        let btnStyle =
                          'border-zinc-900 bg-white text-zinc-900 shadow-hard-sm hover:bg-[#eff6ff]';
                        if (answered) {
                          if (isCorrectOption) {
                            btnStyle =
                              'border-zinc-900 bg-[#d9f99d] text-zinc-900';
                          } else if (isPicked) {
                            btnStyle =
                              'border-zinc-900 bg-rose-100 text-rose-800';
                          } else {
                            btnStyle =
                              'border-zinc-200 bg-zinc-50 text-zinc-400';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => quiz.submitCurrentAnswer(idx)}
                            className={`flex w-full items-start gap-2 rounded-xl border-[1.5px] p-3 text-left text-[13px] font-medium leading-relaxed transition-all active:translate-y-0.5 ${
                              isBinary
                                ? 'flex-col items-center justify-center py-5 text-center text-sm font-bold'
                                : ''
                            } ${btnStyle}`}
                          >
                            {!isBinary && (
                              <span className="shrink-0 font-bold text-[#2563eb]">
                                {CIRCLE_NUMBERS[idx] || `${idx + 1}.`}
                              </span>
                            )}
                            <span className="flex-1">{optionText}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                {/* 복수 선택 객관식 (예: 정답 2개 선택 후 제출) */}
                {quiz.currentQuestion.type === 'multi_choice' &&
                  Array.isArray(quiz.currentQuestion.options) &&
                  (() => {
                    const requiredCount =
                      quiz.currentQuestion.requiredCount ||
                      quiz.currentQuestion.correctIndices?.length ||
                      2;
                    const answered = Boolean(quiz.currentFeedback);
                    const pickedList = answered
                      ? quiz.currentFeedback?.selectedRaw || []
                      : quiz.selectedMultiIndices;
                    const correctSet = new Set(
                      quiz.currentQuestion.correctIndices || []
                    );

                    return (
                      <div className="mt-4 space-y-2.5">
                        <p className="text-[11px] font-semibold text-[#2563eb]">
                          정답 {requiredCount}개를 선택해 주세요 (현재{' '}
                          {pickedList.length}/{requiredCount}개 선택 · 다시 누르면 해제)
                        </p>

                        {quiz.currentQuestion.options.map((optionText, idx) => {
                          const isPicked = pickedList.includes(idx);
                          const isCorrectOption = correctSet.has(idx);

                          let btnStyle =
                            'border-zinc-900 bg-white text-zinc-900 shadow-hard-sm hover:bg-[#eff6ff]';
                          if (!answered && isPicked) {
                            btnStyle =
                              'border-[#2563eb] bg-[#eff6ff] text-zinc-900 ring-2 ring-[#2563eb]/30';
                          } else if (answered) {
                            if (isCorrectOption) {
                              btnStyle =
                                'border-zinc-900 bg-[#d9f99d] text-zinc-900';
                            } else if (isPicked) {
                              btnStyle =
                                'border-zinc-900 bg-rose-100 text-rose-800';
                            } else {
                              btnStyle =
                                'border-zinc-200 bg-zinc-50 text-zinc-400';
                            }
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={answered}
                              onClick={() => quiz.toggleMultiChoiceOption(idx)}
                              className={`flex w-full items-start gap-2.5 rounded-xl border-[1.5px] p-3 text-left text-[13px] font-medium leading-relaxed transition-all active:translate-y-0.5 ${btnStyle}`}
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-[1.5px] text-[10px] font-bold ${
                                  isPicked
                                    ? 'border-[#2563eb] bg-[#2563eb] text-white'
                                    : 'border-zinc-400 bg-white text-transparent'
                                }`}
                              >
                                ✓
                              </span>
                              <span className="shrink-0 font-bold text-[#2563eb]">
                                {CIRCLE_NUMBERS[idx] || `${idx + 1}.`}
                              </span>
                              <span className="flex-1">{optionText}</span>
                            </button>
                          );
                        })}

                        {!answered && (
                          <button
                            type="button"
                            disabled={pickedList.length !== requiredCount}
                            onClick={() => quiz.submitCurrentAnswer(pickedList)}
                            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-zinc-900 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white shadow-hard-sm transition disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none"
                          >
                            <Send className="h-4 w-4" />
                            <span>
                              {pickedList.length === requiredCount
                                ? `선택한 ${requiredCount}개 정답 확인하기`
                                : `정답 ${requiredCount}개를 선택해 주세요 (${pickedList.length}/${requiredCount})`}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                {/* 단답형 및 짧은 서술형 */}
                {quiz.currentQuestion.type === 'short_answer' && (
                  <form
                    onSubmit={handleShortAnswerSubmit}
                    className="mt-4 space-y-2.5"
                  >
                    <input
                      type="text"
                      enterKeyHint="done"
                      disabled={Boolean(quiz.currentFeedback)}
                      value={quiz.shortAnswerInput}
                      onChange={(e) => quiz.setShortAnswerInput(e.target.value)}
                      placeholder={
                        quiz.currentQuestion.placeholder ||
                        '정답을 입력해 주세요 (띄어쓰기 무관)'
                      }
                      className="w-full rounded-xl border-[1.5px] border-zinc-900 bg-[#fdfcf8] px-3.5 py-3 text-sm font-medium text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 focus:border-[#2563eb] focus:outline-none disabled:bg-zinc-100"
                    />
                    {!quiz.currentFeedback && (
                      <button
                        type="submit"
                        disabled={!quiz.shortAnswerInput.trim()}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-zinc-900 bg-[#2563eb] px-4 py-3 text-sm font-bold text-white shadow-hard-sm transition disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none"
                      >
                        <Send className="h-4 w-4" />
                        <span>정답 확인하기</span>
                      </button>
                    )}
                    <p className="text-[11px] font-normal text-zinc-500">
                      띄어쓰기나 앞뒤 공백은 달라도 정답으로 인정돼요.
                    </p>
                  </form>
                )}
              </div>

              {/* 즉시 채점 및 교육학적 해설 박스 */}
              {quiz.currentFeedback && (
                <div className="animate-pop-in relative mt-4 rounded-2xl border-[1.5px] border-zinc-900 bg-[#fef9c3] p-4 shadow-hard-sm">
                  <div className="pointer-events-none absolute -top-2 right-6 h-3.5 w-14 border border-zinc-900/15 bg-[#d8b4fe]/75" />

                  <div className="mb-2 flex items-center gap-2">
                    {quiz.currentFeedback.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                    <span className="text-sm font-bold text-zinc-900">
                      {quiz.currentFeedback.isCorrect
                        ? '정답이에요! 아주 정확합니다.'
                        : '아쉬워요! 핵심 개념을 함께 확인해 봐요.'}
                    </span>
                  </div>

                  {!quiz.currentFeedback.isCorrect && (
                    <p className="mb-2 rounded-lg border border-zinc-900/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800">
                      정답:{' '}
                      <span className="font-bold text-[#2563eb]">
                        {quiz.currentFeedback.correctDisplay}
                      </span>
                    </p>
                  )}

                  {quiz.currentFeedback.explanation && (
                    <div className="flex items-start gap-1.5 text-xs font-normal leading-relaxed text-zinc-800">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <p>{quiz.currentFeedback.explanation}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={quiz.goToNextQuestion}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-zinc-900 bg-zinc-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-zinc-800 active:translate-y-0.5"
                  >
                    <span>
                      {quiz.currentQuestionIndex >= quiz.totalQuestions - 1
                        ? '최종 결과 확인하기'
                        : '다음 문항으로'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

        {/* PHASE 5: 최종 결과 화면 */}
        {quiz.phase === 'result' &&
          quiz.selectedTopic &&
          quiz.resultSummary && (
            <div className="animate-pop-in space-y-4">
              <div className="rounded-2xl border-[1.5px] border-zinc-900 bg-[#fef08a] px-5 py-6 text-center shadow-hard">
                <div className="flex justify-center">
                  <span className="inline-block rounded-full border-[1.5px] border-zinc-900 bg-white px-3.5 py-1 text-[11px] font-bold text-zinc-900">
                    {quiz.resultSummary.badgeLabel}
                  </span>
                </div>

                <h2 className="mt-3 text-xl font-black tracking-tight text-zinc-900">
                  {quiz.selectedTopic.title}
                </h2>

                <div className="mt-2 flex items-center justify-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/20 bg-white/75 px-3 py-1 text-xs font-semibold text-zinc-800">
                    <User className="h-3.5 w-3.5 text-[#2563eb]" />
                    <span>제작자: {quiz.selectedTopic.creator}</span>
                  </span>
                </div>

                <div className="my-5 flex justify-center">
                  <div className="inline-flex items-center gap-2 rounded-2xl border-[1.5px] border-zinc-900 bg-white px-6 py-3.5 shadow-hard-sm">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black leading-none text-[#2563eb]">
                        {quiz.resultSummary.score}
                      </span>
                      <span className="text-base font-bold text-zinc-400">
                        / {quiz.resultSummary.totalQuestions}
                      </span>
                    </div>
                    <span className="h-5 w-px bg-zinc-200" />
                    <span className="rounded-full bg-[#d9f99d] px-2.5 py-1 text-xs font-extrabold text-zinc-900">
                      {quiz.resultSummary.accuracy}%
                    </span>
                  </div>
                </div>

                <p className="text-[15px] font-bold tracking-tight text-zinc-900">
                  {quiz.resultSummary.headline}
                </p>
                <p className="mt-1.5 text-xs font-normal leading-relaxed text-zinc-700">
                  {quiz.resultSummary.encouragement}
                </p>
              </div>

              {progress.allCompleted && (
                <div className="rounded-2xl border-[1.5px] border-zinc-900 bg-[#d9f99d] p-4 shadow-hard-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-zinc-900 bg-white">
                      <Award className="h-5 w-5 text-[#2563eb]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-900">
                        학습법 찾기 + 모의수업 퀴즈 모두 완료!
                      </p>
                      <p className="text-[11px] font-medium text-zinc-700">
                        부스 스태프에게 이 화면을 보여 주시면 리워드를 안내해 드려요.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onGoToStudy}
                  className="flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-zinc-900 bg-[#2563eb] px-5 py-3.5 text-sm font-bold text-white shadow-hard-sm transition hover:bg-[#1d4ed8] active:translate-y-0.5 active:shadow-none"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {progress.studyCompleted
                      ? '나만의 학습법 찾기 다시 보러 가기'
                      : '나만의 학습법 찾기 체험하러 가기'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={quiz.returnToBoard}
                    className="flex items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-zinc-900 bg-white px-3 py-2.5 text-xs font-bold text-zinc-900 shadow-hard-sm transition active:translate-y-0.5"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#2563eb]" />
                    <span>다른 퀴즈 뽑기</span>
                  </button>
                  <button
                    type="button"
                    onClick={quiz.retryCurrentTopic}
                    className="flex items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-zinc-900 bg-white px-3 py-2.5 text-xs font-bold text-zinc-900 shadow-hard-sm transition active:translate-y-0.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-zinc-700" />
                    <span>이 주제 다시 풀기</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border-[1.5px] border-zinc-900 bg-white p-4 shadow-hard-sm">
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  <span>모의수업 핵심 해설 다시 보기</span>
                </h3>
                <div className="space-y-2.5">
                  {quiz.gradedEntries.map((item) => (
                    <div
                      key={item.questionId}
                      className="rounded-xl border border-zinc-200 bg-[#fdfcf8] p-3 text-xs"
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-bold text-zinc-900">
                          문항 {item.questionNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.isCorrect
                              ? 'bg-[#d9f99d] text-zinc-900'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.isCorrect ? '정답' : '오답'}
                        </span>
                      </div>
                      <p className="font-semibold text-zinc-700">
                        정답: {item.correctDisplay}
                        {!item.isCorrect && (
                          <span className="ml-1.5 font-normal text-zinc-500">
                            (내 답: {item.userDisplay})
                          </span>
                        )}
                      </p>
                      {item.explanation && (
                        <p className="mt-1 font-normal leading-relaxed text-zinc-600">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}