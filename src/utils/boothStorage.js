/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 통합 참여 기록(localStorage) & API 유틸리티
 * ============================================================================
 * - 기존 StudyDnaApp의 로컬 저장 키를 수정·손상하지 않고 자동 감지/연동
 * - iPad Safari 개인정보 보호 모드 / 카카오톡 인앱 브라우저 SecurityError 대응
 * ============================================================================
 */

const memoryFallbackStore = {};

export const safeStorage = {
  getItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // 개인정보 보호 모드·샌드박스 Fallback
    }
    return Object.prototype.hasOwnProperty.call(memoryFallbackStore, key)
      ? memoryFallbackStore[key]
      : null;
  },
  setItem(key, value) {
    const strVal = String(value);
    memoryFallbackStore[key] = strVal;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, strVal);
      }
    } catch {
      // 메모리 저장으로 안전하게 Fallback
    }
  },
  removeItem(key) {
    delete memoryFallbackStore[key];
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // 무시
    }
  },
};

// 기존 학습법 찾기 키(원본과 동일) + 신규 통합 허브·퀴즈 키
export const EXISTING_STUDY_COUNT_KEY = 'gyeongmoe_2026_participant_count';
export const EXISTING_STUDY_RESULTS_KEY = 'gyeongmoe_2026_study_results';
export const BOOTH_STATE_KEY = 'gyeongmoe_2026_booth_state_v1';
export const LOCAL_QUIZ_COUNT_KEY = 'gyeongmoe_2026_quiz_participant_count';

const CHARACTER_TYPE_LABELS = {
  media_surfer: '미디어 서퍼',
  edutech_navigator: '에듀테크 내비게이터',
  handwriting_architect: '손필기 아키텍트',
  blank_recall_alchemist: '백지 인출 연금술사',
  deepwork_strategist: '딥워크 전략가',
  hybrid_explorer: '하이브리드 탐구자',
};

function createEmptyBoothState() {
  return {
    version: 1,
    study: {
      completed: false,
      userName: '',
      characterType: '',
      characterLabel: '',
      summary: '',
      completedAt: null,
    },
    quiz: {
      completed: false,
      lastTopicId: null,
      recordsByTopic: {},
    },
    updatedAt: null,
  };
}

/**
 * 기존 StudyDnaApp이 저장한 최신 결과를 읽어 통합 상태에 안전하게 동기화
 */
function syncStudyRecordFromExistingStorage(state) {
  try {
    const raw = safeStorage.getItem(EXISTING_STUDY_RESULTS_KEY);
    if (!raw) return state;

    const list = JSON.parse(raw);
    if (!Array.isArray(list) || list.length === 0) return state;

    const latest = list[list.length - 1];
    if (!latest || !latest.character_type) return state;

    const existingAt = state.study?.completedAt || '';
    const latestAt = latest.created_at || new Date().toISOString();

    if (!state.study?.completed || latestAt > existingAt) {
      return {
        ...state,
        study: {
          completed: true,
          userName: typeof latest.user_name === 'string' ? latest.user_name : '',
          characterType: latest.character_type,
          characterLabel:
            CHARACTER_TYPE_LABELS[latest.character_type] || latest.character_type,
          summary:
            typeof latest.analysis_summary === 'string'
              ? latest.analysis_summary
              : '',
          completedAt: latestAt,
        },
        updatedAt: latestAt,
      };
    }
  } catch {
    // JSON 파싱 실패 시 기존 상태 유지
  }
  return state;
}

export function loadBoothState() {
  let state = createEmptyBoothState();
  try {
    const raw = safeStorage.getItem(BOOTH_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = {
          ...state,
          ...parsed,
          study: { ...state.study, ...(parsed.study || {}) },
          quiz: {
            ...state.quiz,
            ...(parsed.quiz || {}),
            recordsByTopic: {
              ...(parsed.quiz?.recordsByTopic || {}),
            },
          },
        };
      }
    }
  } catch {
    state = createEmptyBoothState();
  }

  const synced = syncStudyRecordFromExistingStorage(state);
  saveBoothState(synced);
  return synced;
}

export function saveBoothState(nextState) {
  try {
    safeStorage.setItem(BOOTH_STATE_KEY, JSON.stringify(nextState));
  } catch {
    // 무시
  }
  return nextState;
}

/**
 * 퀴즈 완료 기록을 동일 기기 로컬 저장소에 저장
 */
export function recordQuizCompletion({
  topicId,
  topicTitle,
  creator,
  score,
  totalQuestions,
  answersSummary,
}) {
  const current = loadBoothState();
  const completedAt = new Date().toISOString();
  const accuracy =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const prevRecord = current.quiz.recordsByTopic[topicId];
  const attempts = (prevRecord?.attempts || 0) + 1;
  const bestScore = Math.max(prevRecord?.bestScore ?? 0, score);

  const nextState = {
    ...current,
    quiz: {
      completed: true,
      lastTopicId: topicId,
      recordsByTopic: {
        ...current.quiz.recordsByTopic,
        [topicId]: {
          topicId,
          topicTitle,
          creator,
          score,
          bestScore,
          totalQuestions,
          accuracy,
          attempts,
          answersSummary: Array.isArray(answersSummary) ? answersSummary : [],
          completedAt,
        },
      },
    },
    updatedAt: completedAt,
  };

  return saveBoothState(nextState);
}

/**
 * 현재 기기의 두 코너 완료 여부 및 완료한 퀴즈 주제 ID 목록 반환
 */
export function getBoothProgressSummary(boothState) {
  const state = boothState || loadBoothState();
  const studyCompleted = Boolean(state.study?.completed);
  const completedTopicIds = Object.keys(state.quiz?.recordsByTopic || {});
  const quizCompleted = completedTopicIds.length > 0;
  const allCompleted = studyCompleted && quizCompleted;

  return {
    studyCompleted,
    quizCompleted,
    allCompleted,
    completedTopicIds,
    completedQuizCount: completedTopicIds.length,
    latestQuizRecord: state.quiz?.lastTopicId
      ? state.quiz.recordsByTopic[state.quiz.lastTopicId] || null
      : null,
  };
}

/**
 * 공용 태블릿 재체험·방문객 재도전용 로컬 기록 초기화
 * (원격 Supabase 데이터 및 누적 참여자 수는 보존)
 */
export function resetBoothLocalRecords() {
  safeStorage.removeItem(BOOTH_STATE_KEY);
  safeStorage.removeItem(EXISTING_STUDY_RESULTS_KEY);
  return createEmptyBoothState();
}

/**
 * 기존 GET /api/results 호출로 누적 학습법 참여자 수 조회 (조회 전용, 중복 증가 없음)
 */
export async function fetchHubParticipantCount() {
  let timeoutId = null;
  try {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 4000);
    }

    const response = await fetch('/api/results', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });

    if (timeoutId) clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && typeof data.count === 'number' && !Number.isNaN(data.count)) {
        safeStorage.setItem(EXISTING_STUDY_COUNT_KEY, String(data.count));
        return Math.max(0, data.count);
      }
    }
  } catch {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const cached = safeStorage.getItem(EXISTING_STUDY_COUNT_KEY);
  const parsed = cached ? parseInt(cached, 10) : NaN;
  return !Number.isNaN(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * 신규 GET /api/quiz-results 호출로 누적 퀴즈 참여 횟수 조회
 */
export async function fetchQuizParticipantCount() {
  let timeoutId = null;
  try {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 4000);
    }

    const response = await fetch('/api/quiz-results', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });

    if (timeoutId) clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && typeof data.count === 'number' && !Number.isNaN(data.count)) {
        safeStorage.setItem(LOCAL_QUIZ_COUNT_KEY, String(data.count));
        return Math.max(0, data.count);
      }
    }
  } catch {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const cached = safeStorage.getItem(LOCAL_QUIZ_COUNT_KEY);
  const parsed = cached ? parseInt(cached, 10) : NaN;
  return !Number.isNaN(parsed) && parsed >= 0 ? parsed : 0;
}

/**
 * 신규 POST /api/quiz-results 호출로 퀴즈 익명 통계 저장 (실패해도 UX 비차단)
 */
export async function submitQuizResultToServer({
  topicId,
  topicTitle,
  creator,
  score,
  totalQuestions,
  answersSummary,
}) {
  let timeoutId = null;
  try {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 4500);
    }

    const response = await fetch('/api/quiz-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({
        topic_id: topicId,
        topic_title: topicTitle,
        creator_name: creator,
        score,
        total_questions: totalQuestions,
        answers_summary: answersSummary,
      }),
    });

    if (timeoutId) clearTimeout(timeoutId);

    if (response.ok) {
      const prev = parseInt(safeStorage.getItem(LOCAL_QUIZ_COUNT_KEY) || '0', 10);
      safeStorage.setItem(
        LOCAL_QUIZ_COUNT_KEY,
        String((Number.isNaN(prev) ? 0 : prev) + 1)
      );
      return { synced: true };
    }
    return { synced: false };
  } catch {
    if (timeoutId) clearTimeout(timeoutId);
    return { synced: false };
  }
}