/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 모의수업 퀴즈 핵심 엔진
 * ============================================================================
 * - 9개 주제 보드 감속 랜덤 추첨 시퀀스 (최종 당첨은 활성 주제만 선정)
 * - O/X, 가변 N지선다(2~5지선다+), 단답·서술형(띄어쓰기 무시·복수 정답) 채점
 * - 이미지 포함 문항 조건부 판별 및 교육학적 피드백 생성
 * ============================================================================
 */

import { QUIZ_TOPICS, getActiveQuizTopics } from '../data/quizTopics';

/**
 * 단답형·짧은 서술형 정규화:
 * 앞뒤 공백 및 모든 내부 띄어쓰기 제거, 영문 소문자화, 일반 구두점 제거
 * 예) '상징적 상호 작용론' / '상징적 상호작용론' / '상징적상호작용론' -> '상징적상호작용론'
 */
export function normalizeAnswerText(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[,!?'"`~()[\]{}·\-_/]/g, '')
    .replace(/\.+$/g, '');
}

/**
 * 문항에 표시할 이미지가 있는지 안전하게 확인
 */
export function hasQuestionImage(question) {
  return (
    Boolean(question) &&
    typeof question.imageUrl === 'string' &&
    question.imageUrl.trim().length > 0
  );
}

/**
 * 문항 유형 한글 배지 라벨 반환
 */
export function getQuestionTypeLabel(question) {
  if (!question) return '퀴즈';
  switch (question.type) {
    case 'ox':
      return 'O / X 퀴즈';
    case 'choice': {
      const count = Array.isArray(question.options) ? question.options.length : 0;
      return count > 0 ? `${count}지선다` : '객관식';
    }
    case 'short_answer':
      return '단답형';
    default:
      return '퀴즈';
  }
}

/**
 * 문항별 사용자 응답을 채점하고 교육적 피드백 메타데이터를 반환
 * - userAnswer 규격:
 *   - ox           : 'O' 또는 'X'
 *   - choice       : 선택한 보기 인덱스 (0부터 시작하는 정수)
 *   - short_answer : 사용자가 입력한 문자열
 */
export function gradeQuestion(question, userAnswer) {
  if (!question) {
    return {
      isCorrect: false,
      correctDisplay: '',
      userDisplay: '',
      explanation: '',
    };
  }

  // 1) O/X 선택형
  if (question.type === 'ox') {
    const normalizedUser = String(userAnswer || '').trim().toUpperCase();
    const normalizedCorrect = String(question.correctAnswer || '')
      .trim()
      .toUpperCase();
    const isCorrect =
      normalizedUser.length > 0 && normalizedUser === normalizedCorrect;

    return {
      isCorrect,
      correctDisplay: normalizedCorrect,
      userDisplay: normalizedUser || '미응답',
      explanation: question.explanation || '',
    };
  }

  // 2) 가변 N지선다 객관식 (2지선다, 3지선다, 4지선다, 5지선다 등 모두 지원)
  if (question.type === 'choice') {
    const options = Array.isArray(question.options) ? question.options : [];
    const selectedIdx =
      typeof userAnswer === 'number' ? userAnswer : Number.NaN;
    const correctIdx = question.correctIndex;
    const isCorrect =
      Number.isInteger(selectedIdx) && selectedIdx === correctIdx;

    const correctText =
      options[correctIdx] !== undefined
        ? `${correctIdx + 1}번 · ${options[correctIdx]}`
        : `${correctIdx + 1}번`;

    const userText =
      Number.isInteger(selectedIdx) && options[selectedIdx] !== undefined
        ? `${selectedIdx + 1}번 · ${options[selectedIdx]}`
        : '미응답';

    return {
      isCorrect,
      correctDisplay: correctText,
      userDisplay: userText,
      explanation: question.explanation || '',
    };
  }

  // 3) 단답형 및 짧은 서술형
  if (question.type === 'short_answer') {
    const rawInput = typeof userAnswer === 'string' ? userAnswer.trim() : '';
    const normalizedUser = normalizeAnswerText(rawInput);

    const acceptedList = Array.isArray(question.acceptedAnswers)
      ? [...question.acceptedAnswers]
      : [];
    if (
      typeof question.displayAnswer === 'string' &&
      question.displayAnswer.trim().length > 0
    ) {
      acceptedList.push(question.displayAnswer);
    }

    let isCorrect = false;
    if (normalizedUser.length > 0) {
      // 기본: 복수 인정 정답 목록과 띄어쓰기 무시 비교
      isCorrect = acceptedList.some(
        (candidate) => normalizeAnswerText(candidate) === normalizedUser
      );

      // 확장: 추후 짧은 서술형 문항에서 requiredKeywords 배열을 지정한 경우 키워드 모두 포함 시 정답 인정
      if (
        !isCorrect &&
        Array.isArray(question.requiredKeywords) &&
        question.requiredKeywords.length > 0
      ) {
        isCorrect = question.requiredKeywords.every((keyword) =>
          normalizedUser.includes(normalizeAnswerText(keyword))
        );
      }
    }

    return {
      isCorrect,
      correctDisplay:
        question.displayAnswer || acceptedList[0] || '정답 확인',
      userDisplay: rawInput || '미응답',
      explanation: question.explanation || '',
    };
  }

  return {
    isCorrect: false,
    correctDisplay: '',
    userDisplay: String(userAnswer ?? ''),
    explanation: question.explanation || '',
  };
}

/**
 * 활성화된 주제 중에서만 최종 당첨 주제를 선정 (추첨 안전장치)
 * 1순위: 현재 기기에서 아직 완료하지 않은 활성 주제
 * 2순위: 모든 활성 주제를 이미 완료했다면 직전에 푼 주제를 가급적 제외한 활성 주제
 */
export function pickRandomActiveTopic({
  completedTopicIds = [],
  lastTopicId = null,
} = {}) {
  const activeTopics = getActiveQuizTopics();
  if (activeTopics.length === 0) return null;
  if (activeTopics.length === 1) return activeTopics[0];

  const completedSet = new Set(completedTopicIds);
  const uncompletedActive = activeTopics.filter(
    (topic) => !completedSet.has(topic.id)
  );

  let pool = uncompletedActive.length > 0 ? uncompletedActive : activeTopics;

  if (pool.length > 1 && lastTopicId) {
    const withoutLast = pool.filter((topic) => topic.id !== lastTopicId);
    if (withoutLast.length > 0) {
      pool = withoutLast;
    }
  }

  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

/**
 * 9개 주제 보드 전체를 빠르게 순회하다가 서서히 감속하며
 * 최종 당첨 주제 인덱스에 정확히 정지하는 애니메이션 스텝 배열 생성
 */
export function buildRouletteSequence(targetTopicId, totalSlots = QUIZ_TOPICS.length) {
  const targetIndex = QUIZ_TOPICS.findIndex((t) => t.id === targetTopicId);
  if (targetIndex < 0 || totalSlots <= 0) return [];

  // 최소 2바퀴 이상 순회한 뒤 목표 카드에 안착하도록 총 스텝 계산
  const startOffset = Math.floor(Math.random() * totalSlots);
  const fullLaps = 2;
  const distanceToTarget =
    (targetIndex - startOffset + totalSlots) % totalSlots;
  const totalSteps = fullLaps * totalSlots + distanceToTarget + 1;

  const steps = [];
  for (let i = 0; i < totalSteps; i += 1) {
    const slotIndex = (startOffset + i) % totalSlots;
    const progress = totalSteps > 1 ? i / (totalSteps - 1) : 1;

    // Ease-out 감속 곡선: 초반 55ms -> 후반 360ms까지 경쾌하게 감속
    const delayMs = Math.round(55 + Math.pow(progress, 2.7) * 305);

    steps.push({
      step: i,
      slotIndex,
      topicId: QUIZ_TOPICS[slotIndex]?.id || null,
      delayMs,
      isFinal: i === totalSteps - 1,
    });
  }

  return steps;
}

/**
 * 퀴즈 최종 점수 및 교육학적 피드백 메시지 계산
 */
export function summarizeQuizResult(topic, gradedEntries) {
  const totalQuestions = Array.isArray(topic?.questions)
    ? topic.questions.length
    : 0;
  const score = gradedEntries.filter((entry) => entry.isCorrect).length;
  const accuracy =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  let badgeLabel = '수업 탐구 완료';
  let headline = '모의수업 핵심 개념을 함께 탐구했어요!';
  let encouragement =
    '틀린 문항의 해설을 한 번 더 훑어보면 수업의 핵심 원리가 훨씬 선명하게 정리됩니다.';

  if (accuracy === 100) {
    badgeLabel = '만점 마스터';
    headline = '완벽해요! 모의수업 핵심을 정확히 꿰뚫었어요.';
    encouragement =
      '개념의 차이와 실제 사례까지 흔들림 없이 연결해 냈어요. 교탐실 부스의 다른 전시와 체험도 함께 둘러보세요!';
  } else if (accuracy >= 70) {
    badgeLabel = '우수 탐구자';
    headline = '훌륭해요! 핵심 개념을 탄탄하게 이해하고 있어요.';
    encouragement =
      '조금 헷갈렸던 문항만 해설로 가볍게 짚고 넘어가면 모의수업 내용이 완전히 내 것이 됩니다.';
  } else if (accuracy >= 40) {
    badgeLabel = '성실한 실험가';
    headline = '좋은 시도예요! 퀴즈를 풀며 핵심 개념에 한 걸음 다가갔어요.';
    encouragement =
      '교육학에서 틀린 뒤 해설을 확인하는 과정은 기억을 오래 남기는 가장 효과적인 인출 학습입니다.';
  } else {
    badgeLabel = '첫걸음 탐구자';
    headline = '새로운 주제를 만나는 즐거운 첫걸음이었어요!';
    encouragement =
      '처음 접하거나 헷갈리기 쉬운 개념이 많았을 거예요. 아래 핵심 해설을 보고 한 번 더 도전해 보면 금방 감이 잡힐 거예요.';
  }

  return {
    score,
    totalQuestions,
    accuracy,
    badgeLabel,
    headline,
    encouragement,
  };
}