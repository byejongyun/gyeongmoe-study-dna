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
  const [selectedMultiIndices, setSelectedMultiIndices] = useState([]);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [gradedEntries, setGradedEntries] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle');

  const timersRef = useRef([]);
  const activeTopics = useMemo(() => getActiveQuizTopics(), []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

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
    setSelectedMultiIndices([]);
    setCurrentFeedback(null);
    setGradedEntries([]);
    setSyncStatus('idle');

    const sequence = buildRouletteSequence(pickedTopic.id, QUIZ_TOPICS.length);
    let elapsedMs = 0;

    sequence.forEach((step) => {
      const stepTimer = setTimeout(() => {
        setHighlightedSlotIndex(step.slotIndex);

        if (step.isFinal) {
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

  const beginQuizPlay = useCallback(() => {
    if (!selectedTopic) return;
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setSelectedMultiIndices([]);
    setCurrentFeedback(null);
    setGradedEntries([]);
    setPhase('playing');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedTopic]);

  const toggleMultiChoiceOption = useCallback(
    (optionIndex) => {
      if (phase !== 'playing' || !currentQuestion || currentFeedback) return;
      if (currentQuestion.type !== 'multi_choice') return;

      const maxCount =
        currentQuestion.requiredCount ||
        currentQuestion.correctIndices?.length ||
        2;

      setSelectedMultiIndices((prev) => {
        if (prev.includes(optionIndex)) {
          return prev.filter((i) => i !== optionIndex);
        }
        if (prev.length >= maxCount) {
          return prev;
        }
        return [...prev, optionIndex].sort((a, b) => a - b);
      });
    },
    [phase, currentQuestion, currentFeedback]
  );

  const submitCurrentAnswer = useCallback(
    (answerValue) => {
      if (phase !== 'playing' || !currentQuestion || currentFeedback) return;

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

      if (currentQuestion.type === 'multi_choice') {
        const picked = Array.isArray(answerValue)
          ? answerValue
          : selectedMultiIndices;
        const requiredCount =
          currentQuestion.requiredCount ||
          currentQuestion.correctIndices?.length ||
          2;
        if (picked.length !== requiredCount) return;

        const graded = gradeQuestion(currentQuestion, picked);
        const entry = {
          questionId: currentQuestion.id,
          questionNumber: currentQuestionIndex + 1,
          questionText: currentQuestion.question,
          type: currentQuestion.type,
          selectedRaw: picked,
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
    [
      phase,
      currentQuestion,
      currentFeedback,
      shortAnswerInput,
      selectedMultiIndices,
      currentQuestionIndex,
    ]
  );

  const goToNextQuestion = useCallback(async () => {
    if (!selectedTopic || !currentFeedback) return;

    const isLastQuestion = currentQuestionIndex >= totalQuestions - 1;
    if (!isLastQuestion) {
      setCurrentQuestionIndex((idx) => idx + 1);
      setShortAnswerInput('');
      setSelectedMultiIndices([]);
      setCurrentFeedback(null);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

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

  const returnToBoard = useCallback(() => {
    clearAllTimers();
    setPhase('board');
    setHighlightedSlotIndex(null);
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setSelectedMultiIndices([]);
    setCurrentFeedback(null);
    setGradedEntries([]);
    setSyncStatus('idle');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [clearAllTimers]);

  const retryCurrentTopic = useCallback(() => {
    if (!selectedTopic) return;
    setCurrentQuestionIndex(0);
    setShortAnswerInput('');
    setSelectedMultiIndices([]);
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
    selectedMultiIndices,
    toggleMultiChoiceOption,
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