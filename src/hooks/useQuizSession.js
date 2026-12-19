/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 모의수업 퀴즈 세션 제어 훅
 * ============================================================================
 * 단계 흐름:
 * 'board' (9개 주제 보드) -> 'rolling' (감속 추첨) -> 'reveal' (당첨 전환 카드)
 * -> 'playing' (문항 풀이 + 즉시 채점/해설) -> 'result' (최종 결과 및 해설 요약)
 * ============================================================================
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { QUIZ_TOPICS, getActiveQuizTopics } from '../data/quizTopics';
import {
  pickRandomActiveTopic,
  buildRouletteSequence,
  gradeQuestion,
  summarizeQuizResult,
} from '../utils/quizEngine';
import {
  recordQuizCompletion,
  submitQuizResultToServer,
} from '../utils/boothStorage';

export function useQuizSession({
  completedTopicIds = [],
  lastTopicId = null,
  onBusyChange,
  onQuizComplete,
} = {}) {
  const [phase, setPhase] = useState('board'); // 'board' | 'rolling' | 'reveal' | 'playing' | 'result'
  const [highlightedSlotIndex, setHighlightedSlotIndex] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [shortAnswerInput, setShortAnswerInput] = useState('');
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [gradedEntries, setGradedEntries] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'saving' | 'synced' | 'offline'

  const timersRef = useRef([]);

  const activeTopics = useMemo(() => getActiveQuizTopics(), []);

  // 실행 중인 모든 추첨 타이머 안전 정리
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // 상위 내비게이션에 '진행 중(이탈 경고 필요)' 상태 전달
  useEffect(() => {
    if (typeof onBusyChange === 'function') {
      const busy = phase === 'rolling' || phase === 'playing';
      onBusyChange(busy);
    }
  }, [phase, onBusyChange]);

  const currentQuestion = useMemo(() => {
    if (!selectedTopic || !Array.isArray(selectedTopic.questions)) return null;
    return selectedTopic.questions[currentQuestionIndex] || null;
  }, [selectedTopic, currentQuestionIndex]);

  const totalQuestions = selectedTopic?.questions?.length || 0;

  const progressPercent = useMemo(() => {
    if (totalQuestions <= 0) return 0;
    const answeredCount = currentFeedback
      ? currentQuestionIndex + 1
      : currentQuestionIndex;
    return Math.round((answeredCount / totalQuestions) * 100);
  }, [totalQuestions, currentQuestionIndex, currentFeedback]);

  const resultSummary = useMemo(() => {
    if (phase !== 'result' || !selectedTopic) return null;
    return summarizeQuizResult(selectedTopic, gradedEntries);
  }, [phase, selectedTopic, gradedEntries]);

  // 9개 보드에서 감속 랜덤 추첨 시작
  const startRandomDraw = useCallback(() => {
    if (phase === 'rolling') return;

    const pickedTopic = pickRandomActiveTopic({
      completedTopicIds,
      lastTopicId: selectedTopic?.id || lastTopicId,
    });
    if (!pickedTopic) return;

    clearAllTimers();
    setPhase('rolling');
    setSelectedTopic(null);
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setCurrentFeedback(null);
    setGradedEntries([]);
    setSyncStatus('idle');

    const sequence = buildRouletteSequence(pickedTopic.id, QUIZ_TOPICS.length);
    let elapsedMs = 0;

    sequence.forEach((step) => {
      const stepTimer = setTimeout(() => {
        setHighlightedSlotIndex(step.slotIndex);

        if (step.isFinal) {
          // 최종 카드에 잠시 머물며 당첨감을 강조한 뒤 전환 카드로 이동
          const revealTimer = setTimeout(() => {
            setSelectedTopic(pickedTopic);
            setPhase('reveal');
          }, 520);
          timersRef.current.push(revealTimer);
        }
      }, elapsedMs);

      timersRef.current.push(stepTimer);
      elapsedMs += step.delayMs;
    });
  }, [phase, completedTopicIds, lastTopicId, selectedTopic, clearAllTimers]);

  // 당첨 전환 카드에서 실제 퀴즈 풀이 시작
  const beginQuizPlay = useCallback(() => {
    if (!selectedTopic) return;
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setCurrentFeedback(null);
    setGradedEntries([]);
    setPhase('playing');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedTopic]);

  // 문항 답안 제출 및 즉시 채점·교육적 피드백 표시
  const submitCurrentAnswer = useCallback(
    (answerValue) => {
      if (phase !== 'playing' || !currentQuestion || currentFeedback) return;

      // 단답형은 빈 입력 제출 방지
      if (currentQuestion.type === 'short_answer') {
        const text =
          typeof answerValue === 'string' ? answerValue : shortAnswerInput;
        if (!text.trim()) return;
        const graded = gradeQuestion(currentQuestion, text);
        const entry = {
          questionId: currentQuestion.id,
          questionNumber: currentQuestionIndex + 1,
          questionText: currentQuestion.question,
          type: currentQuestion.type,
          ...graded,
        };
        setCurrentFeedback(entry);
        setGradedEntries((prev) => [...prev, entry]);
        return;
      }

      const graded = gradeQuestion(currentQuestion, answerValue);
      const entry = {
        questionId: currentQuestion.id,
        questionNumber: currentQuestionIndex + 1,
        questionText: currentQuestion.question,
        type: currentQuestion.type,
        selectedRaw: answerValue,
        ...graded,
      };
      setCurrentFeedback(entry);
      setGradedEntries((prev) => [...prev, entry]);
    },
    [phase, currentQuestion, currentFeedback, shortAnswerInput, currentQuestionIndex]
  );

  // 다음 문항으로 이동하거나 마지막 문항이면 결과 확정 + 로컬/서버 기록 저장
  const goToNextQuestion = useCallback(async () => {
    if (!selectedTopic || !currentFeedback) return;

    const isLastQuestion = currentQuestionIndex >= totalQuestions - 1;
    if (!isLastQuestion) {
      setCurrentQuestionIndex((idx) => idx + 1);
      setShortAnswerInput('');
      setCurrentFeedback(null);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    // 최종 문항 완료 -> 결과 화면 전환 및 저장 처리
    const finalEntries = gradedEntries;
    const finalScore = finalEntries.filter((e) => e.isCorrect).length;
    const answersSummary = finalEntries.map((e) => ({
      questionId: e.questionId,
      isCorrect: e.isCorrect,
    }));

    const updatedBoothState = recordQuizCompletion({
      topicId: selectedTopic.id,
      topicTitle: selectedTopic.title,
      creator: selectedTopic.creator,
      score: finalScore,
      totalQuestions,
      answersSummary,
    });

    setPhase('result');
    setSyncStatus('saving');

    if (typeof onQuizComplete === 'function') {
      onQuizComplete(updatedBoothState);
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Supabase 익명 통계 비동기 저장 (실패해도 결과 화면 차단 안 함)
    const { synced } = await submitQuizResultToServer({
      topicId: selectedTopic.id,
      topicTitle: selectedTopic.title,
      creator: selectedTopic.creator,
      score: finalScore,
      totalQuestions,
      answersSummary,
    });
    setSyncStatus(synced ? 'synced' : 'offline');
  }, [
    selectedTopic,
    currentFeedback,
    currentQuestionIndex,
    totalQuestions,
    gradedEntries,
    onQuizComplete,
  ]);

  // 9개 주제 보드로 돌아가기 (다른 퀴즈 뽑기)
  const returnToBoard = useCallback(() => {
    clearAllTimers();
    setPhase('board');
    setHighlightedSlotIndex(null);
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setCurrentFeedback(null);
    setGradedEntries([]);
    setSyncStatus('idle');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [clearAllTimers]);

  // 방금 푼 주제 바로 다시 도전하기
  const retryCurrentTopic = useCallback(() => {
    if (!selectedTopic) return;
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setCurrentFeedback(null);
    setGradedEntries([]);
    setSyncStatus('idle');
    setPhase('playing');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedTopic]);

  return {
    phase,
    allTopics: QUIZ_TOPICS,
    activeTopics,
    highlightedSlotIndex,
    selectedTopic,
    currentQuestion,
    currentQuestionIndex,
    totalQuestions,
    progressPercent,
    shortAnswerInput,
    setShortAnswerInput,
    currentFeedback,
    gradedEntries,
    resultSummary,
    syncStatus,
    startRandomDraw,
    beginQuizPlay,
    submitCurrentAnswer,
    goToNextQuestion,
    returnToBoard,
    retryCurrentTopic,
  };
}