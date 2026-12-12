/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 나만의 학습법 찾기 (My Study DNA)
 * ============================================================================
 * - 100% 자체 교육학 분석 알고리즘 (외부 AI API 및 API 키 미사용)
 * - Vercel Serverless API (/api/results) 연동 + 로컬 safeStorage Fallback
 * - HTML5 Canvas 2D 고화질(2x) 결과 카드 PNG 저장 + 모바일 길게 눌러 저장 모달
 * ============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Share2,
  RotateCcw,
  Sparkles,
  BookOpen,
  ShieldCheck,
  X,
  Loader2,
  Lightbulb,
  Wrench,
  CheckCircle2,
  FileText,
} from 'lucide-react';

// ============================================================================
// 1. 안전한 스토리지 헬퍼 (iPad Safari / 카카오톡 인앱 / 샌드박스 iframe 대응)
// ============================================================================

const memoryFallbackStore = {};

const safeStorage = {
  getItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      // 개인정보 보호 모드 또는 샌드박스 SecurityError 대응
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
    } catch (e) {
      // 메모리 저장으로 안전하게 Fallback
    }
  },
};

const LOCAL_COUNT_KEY = 'gyeongmoe_2026_participant_count';
const LOCAL_RESULTS_KEY = 'gyeongmoe_2026_study_results';
const BASELINE_COUNT = 128;

// ============================================================================
// 2. Vercel Serverless API (/api/results) 연동 + 로컬 Fallback
// ============================================================================

async function fetchParticipantCount() {
  let timeoutId = null;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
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
        safeStorage.setItem(LOCAL_COUNT_KEY, String(data.count));
        return Math.max(0, data.count);
      }
    }
  } catch (e) {
    if (timeoutId) clearTimeout(timeoutId);
    // 로컬 미리보기 또는 네트워크 지연 시 safeStorage Fallback 사용
  }

  const saved = safeStorage.getItem(LOCAL_COUNT_KEY);
  if (saved) {
    const parsed = parseInt(saved, 10);
    if (!Number.isNaN(parsed)) return parsed;
  }
  safeStorage.setItem(LOCAL_COUNT_KEY, String(BASELINE_COUNT));
  return BASELINE_COUNT;
}

async function saveStudyResult(payload) {
  let savedToRemote = false;
  let timeoutId = null;

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 4500);
    }

    const response = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({
        user_name: payload.user_name,
        agreed_privacy: true,
        answers: payload.answers,
        character_type: payload.character_type,
        analysis_summary: payload.analysis_summary,
      }),
    });

    if (timeoutId) clearTimeout(timeoutId);
    if (response.ok) {
      savedToRemote = true;
    }
  } catch (e) {
    if (timeoutId) clearTimeout(timeoutId);
    // 서버 저장 실패 시에도 결과 화면 전환을 막지 않고 로컬에 백업
  }

  try {
    const currentRaw = safeStorage.getItem(LOCAL_COUNT_KEY);
    const currentCount = parseInt(currentRaw || String(BASELINE_COUNT), 10);
    const nextCount = (Number.isNaN(currentCount) ? BASELINE_COUNT : currentCount) + 1;
    safeStorage.setItem(LOCAL_COUNT_KEY, String(nextCount));

    const prevRaw = safeStorage.getItem(LOCAL_RESULTS_KEY);
    const existing = prevRaw ? JSON.parse(prevRaw) : [];
    existing.push({
      ...payload,
      created_at: new Date().toISOString(),
      synced: savedToRemote,
    });
    safeStorage.setItem(LOCAL_RESULTS_KEY, JSON.stringify(existing.slice(-50)));
  } catch (e) {
    // 무시
  }

  return savedToRemote;
}

// ============================================================================
// 3. 교육학 기반 8문항 상황극 설문 데이터 (정보 선호 + 메타인지 + 에듀테크)
// ============================================================================

const SURVEY_QUESTIONS = [
  {
    id: 1,
    category: '정보 수용',
    question: '시험 2주 전, 처음 보는 어려운 과학·사회 개념을 마주했을 때 가장 먼저 손이 가는 것은?',
    options: [
      {
        label: '유튜브 요약 강의나 애니메이션·도표로 전체 그림부터 본다',
        tag: '시각·영상',
        scores: { media_surfer: 3, edutech_navigator: 1, hybrid_explorer: 1 },
        dims: { visualMedia: 3, edutech: 1, metacognition: 0, routine: 0 },
      },
      {
        label: '교과서 핵심 문장에 형광펜을 치고 노트에 손 필기로 옮겨 적는다',
        tag: '손 필기',
        scores: { handwriting_architect: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 1, routine: 2 },
      },
      {
        label: '태블릿이나 스마트폰으로 요약 자료를 찾고 디지털 노트에 정리한다',
        tag: '에듀테크',
        scores: { edutech_navigator: 3, media_surfer: 1 },
        dims: { visualMedia: 1, edutech: 3, metacognition: 1, routine: 0 },
      },
      {
        label: '목차를 훑어본 뒤, 오늘 공부할 분량과 순서를 플래너에 먼저 나눈다',
        tag: '계획·구조',
        scores: { deepwork_strategist: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 1, routine: 3 },
      },
    ],
  },
  {
    id: 2,
    category: '정보 수용',
    question: '영어 단어나 한국사 연표를 외울 때, 내 머리에 가장 오래 남는 방법은?',
    options: [
      {
        label: '관련 이미지나 영상, 스토리와 연결해서 머릿속에 그려 본다',
        tag: '이미지 연상',
        scores: { media_surfer: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 3, edutech: 0, metacognition: 1, routine: 0 },
      },
      {
        label: '노트나 단어장에 직접 손으로 여러 번 써 보며 손의 감각으로 외운다',
        tag: '반복 필기',
        scores: { handwriting_architect: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 1, routine: 2 },
      },
      {
        label: 'Anki·퀴즐렛 같은 플래시카드 앱으로 등하교 시간에 틈틈이 푼다',
        tag: '암기 앱',
        scores: { edutech_navigator: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 1, edutech: 3, metacognition: 1, routine: 1 },
      },
      {
        label: '뜻을 가리고 소리 내어 말해 보며 내가 틀린 것만 따로 체크한다',
        tag: '인출 테스트',
        scores: { blank_recall_alchemist: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 3, routine: 1 },
      },
    ],
  },
  {
    id: 3,
    category: '기억 인출',
    question: '공부한 내용을 진짜 내 것으로 만들었는지 확인할 때 나는 주로?',
    options: [
      {
        label: '아무것도 없는 백지에 방금 배운 개념과 흐름을 처음부터 그려 본다',
        tag: '백지 복습',
        scores: { blank_recall_alchemist: 3, handwriting_architect: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 3, routine: 1 },
      },
      {
        label: '내가 손 필기한 요약 노트를 다시 읽으며 색깔 펜으로 보충한다',
        tag: '노트 회독',
        scores: { handwriting_architect: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 1, routine: 2 },
      },
      {
        label: '온라인 기출문제 앱이나 디지털 퀴즈를 바로 풀며 오답을 모은다',
        tag: '디지털 퀴즈',
        scores: { edutech_navigator: 3, blank_recall_alchemist: 1 },
        dims: { visualMedia: 0, edutech: 3, metacognition: 2, routine: 1 },
      },
      {
        label: '과목에 따라 어떤 날은 문제집, 어떤 날은 요약 영상으로 유연하게 점검한다',
        tag: '유연한 점검',
        scores: { hybrid_explorer: 3, media_surfer: 1 },
        dims: { visualMedia: 2, edutech: 1, metacognition: 2, routine: 1 },
      },
    ],
  },
  {
    id: 4,
    category: '기억 인출',
    question: '시험 기간, 친구가 모르는 문제를 물어보거나 같이 공부하자고 할 때 나는?',
    options: [
      {
        label: '신나서 칠판이나 연습장에 설명해 준다! 말로 풀다 보면 나도 더 확실히 이해된다',
        tag: '설명·토론',
        scores: { blank_recall_alchemist: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 3, routine: 0 },
      },
      {
        label: '내가 정리해 둔 깔끔한 필기 노트를 보여 주며 핵심 포인트를 짚어 준다',
        tag: '필기 공유',
        scores: { handwriting_architect: 3, blank_recall_alchemist: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 2, routine: 1 },
      },
      {
        label: '이해하기 좋은 유튜브 강의 링크나 정리된 노션 페이지를 공유해 준다',
        tag: '자료 큐레이션',
        scores: { media_surfer: 2, edutech_navigator: 2 },
        dims: { visualMedia: 2, edutech: 3, metacognition: 1, routine: 0 },
      },
      {
        label: '각자 정해진 시간 동안 알림을 끄고 집중한 뒤, 쉬는 시간에만 질문하자고 한다',
        tag: '딥워크 몰입',
        scores: { deepwork_strategist: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 1, routine: 3 },
      },
    ],
  },
  {
    id: 5,
    category: '에듀테크 궁합',
    question: '나에게 가장 이상적인 "공부 책상 위 필수템" 조합은?',
    options: [
      {
        label: '태블릿이나 노트북 + 삼성노트·굿노트 + 노션 정리 템플릿',
        tag: '디지털 세팅',
        scores: { edutech_navigator: 3, media_surfer: 1 },
        dims: { visualMedia: 1, edutech: 3, metacognition: 0, routine: 1 },
      },
      {
        label: '사각거리는 모눈 노트 + 3색 볼펜 + 파스텔 형광펜 + 포스트잇',
        tag: '아날로그 문구',
        scores: { handwriting_architect: 3, blank_recall_alchemist: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 1, routine: 2 },
      },
      {
        label: '이어폰·헤드폰 + 개념 영상이나 인강 화면 + 핵심 요약 카드',
        tag: '미디어 몰입',
        scores: { media_surfer: 3, edutech_navigator: 1 },
        dims: { visualMedia: 3, edutech: 2, metacognition: 0, routine: 1 },
      },
      {
        label: '종이 문제집 옆에 기본 타이머와 디지털 자료를 함께 두는 하이브리드 세팅',
        tag: '온·오프 조합',
        scores: { hybrid_explorer: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 1, edutech: 2, metacognition: 1, routine: 2 },
      },
    ],
  },
  {
    id: 6,
    category: '에듀테크 궁합',
    question: '야자 시간에 도저히 안 풀리는 문제가 나왔다! 나의 해결 루트는?',
    options: [
      {
        label: '풀이 검색 앱이나 디지털 오답 노트로 단계별 해설을 바로 확인하고 기록한다',
        tag: '디지털 해결',
        scores: { edutech_navigator: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 1, edutech: 3, metacognition: 1, routine: 1 },
      },
      {
        label: '해설지를 보기 전에 조건을 하나씩 다시 쓰며 끝까지 스스로 추론해 본다',
        tag: '메타인지 추론',
        scores: { blank_recall_alchemist: 3, handwriting_architect: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 3, routine: 1 },
      },
      {
        label: '해당 단원의 짧은 개념 해설 영상을 찾아보며 놓친 원리를 확인한다',
        tag: '영상 복습',
        scores: { media_surfer: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 3, edutech: 1, metacognition: 1, routine: 0 },
      },
      {
        label: '별표 쳐 두고 정해진 시간 안에 다음 문제로 넘어간 뒤, 오답 시간에 몰아서 해결한다',
        tag: '전략적 스킵',
        scores: { deepwork_strategist: 3, blank_recall_alchemist: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 2, routine: 3 },
      },
    ],
  },
  {
    id: 7,
    category: '집중 & 메타인지',
    question: '시험 기간 스터디 플래너를 작성할 때 나의 스타일은?',
    options: [
      {
        label: '시간대별로 과목과 분량을 촘촘히 세우고 방해 요소를 차단한 채 체크한다',
        tag: '체계적 루틴',
        scores: { deepwork_strategist: 3, handwriting_architect: 1 },
        dims: { visualMedia: 0, edutech: 0, metacognition: 1, routine: 3 },
      },
      {
        label: '열품타·투두메이트 같은 앱으로 공부 시간을 기록하고 통계로 확인한다',
        tag: '디지털 트래킹',
        scores: { edutech_navigator: 2, deepwork_strategist: 2 },
        dims: { visualMedia: 1, edutech: 3, metacognition: 1, routine: 2 },
      },
      {
        label: '그날 꼭 끝낼 핵심 목표 3개만 포스트잇에 적고, 컨디션에 따라 유연하게 움직인다',
        tag: '유연한 목표',
        scores: { hybrid_explorer: 3, blank_recall_alchemist: 1 },
        dims: { visualMedia: 1, edutech: 1, metacognition: 2, routine: 2 },
      },
      {
        label: '계획표에 얽매이기보다 지금 가장 흥미롭고 급한 과목에 한 번에 확 몰입한다',
        tag: '흥미 몰입',
        scores: { media_surfer: 2, blank_recall_alchemist: 2 },
        dims: { visualMedia: 2, edutech: 1, metacognition: 2, routine: 0 },
      },
    ],
  },
  {
    id: 8,
    category: '집중 & 메타인지',
    question: '공부 효율이 폭발하는 나만의 최적 집중 모드는?',
    options: [
      {
        label: '스마트폰 방해 금지 모드를 켜고 50분 집중 + 10분 휴식 타이머로 몰입할 때',
        tag: '딥워크 모드',
        scores: { deepwork_strategist: 3, hybrid_explorer: 1 },
        dims: { visualMedia: 0, edutech: 1, metacognition: 1, routine: 3 },
      },
      {
        label: '조용한 공간에서 나만의 손 필기 요약본을 구조적으로 완성해 나갈 때',
        tag: '구조화 몰입',
        scores: { handwriting_architect: 3, deepwork_strategist: 1 },
        dims: { visualMedia: 1, edutech: 0, metacognition: 1, routine: 2 },
      },
      {
        label: '배속 영상으로 핵심을 빠르게 훑고, 바로 말로 되짚어 보며 흐름을 잡을 때',
        tag: '멀티 감각',
        scores: { media_surfer: 2, blank_recall_alchemist: 2 },
        dims: { visualMedia: 3, edutech: 1, metacognition: 2, routine: 0 },
      },
      {
        label: '디지털 도구로 자료를 정리하고, 중요한 암기만 손으로 직접 써 보는 균형 잡힌 흐름일 때',
        tag: '하이브리드',
        scores: { hybrid_explorer: 3, edutech_navigator: 1 },
        dims: { visualMedia: 1, edutech: 2, metacognition: 2, routine: 2 },
      },
    ],
  },
];

// ============================================================================
// 4. 6가지 학습 캐릭터 프로필 데이터 (DB character_type 키와 100% 일치)
// ============================================================================

const CHARACTER_PROFILES = {
  media_surfer: {
    id: 'media_surfer',
    name: '미디어 서퍼',
    englishTag: 'MEDIA SURFER',
    catchphrase: '영상과 도표로 개념의 파도를 타는 시각적 직관러',
    pastelBg: '#FECACA',
    topMethods: [
      {
        title: '개념 영상 시청 직후 3줄 마인드맵',
        desc: '영상을 끝까지 보기만 하면 쉽게 잊혀져요! 시청 직후 핵심 키워드 3가지만 화살표로 연결해 인출 연습을 더하세요.',
      },
      {
        title: '교과서 도표·그래프 먼저 읽기',
        desc: '긴 줄글을 읽기 전에 그림·표·지도부터 훑고 전체 구조를 잡으면 이해 속도가 훨씬 빨라집니다.',
      },
      {
        title: '3색 시각 코딩 요약',
        desc: '원인(파랑), 결과(초록), 예외(빨강)처럼 3가지 색 규칙을 정해 시각 정보와 언어 정보를 함께 기억하세요.',
      },
    ],
    tools: ['#유튜브학습목록', '#EBSi', '#마인드맵', '#삼성노트·굿노트', '#3색형광펜'],
    pedagogyTip: {
      theory: '이중 부호화 이론 (Dual Coding Theory)',
      content:
        'VARK 선호도는 공부의 진입 장벽을 낮춰 주는 출발점이에요. 실제 기억력을 높이는 핵심은 언어 정보와 시각 이미지를 함께 처리하는 이중 부호화입니다. 영상을 본 뒤 간단한 도식을 직접 그려 보세요!',
    },
  },
  edutech_navigator: {
    id: 'edutech_navigator',
    name: '에듀테크 네비게이터',
    englishTag: 'EDUTECH NAVIGATOR',
    catchphrase: '디지털 도구와 학습 앱을 똑똑하게 다루는 스마트 학습러',
    pastelBg: '#E9D5FF',
    topMethods: [
      {
        title: '분산 학습 플래시카드 루틴',
        desc: 'Anki·퀴즐렛(무료 기능) 또는 종이 암기 카드로 등하교 시간 15분을 간격 반복 복습 시간으로 바꾸세요.',
      },
      {
        title: '디지털·클라우드 오답 아카이브',
        desc: '틀린 문제를 사진으로 찍어 노션이나 기본 메모 앱에 과목별 태그로 모아 두면 시험 직전 최고의 무기가 됩니다.',
      },
      {
        title: '스스로 퀴즈 만들어 점검하기',
        desc: '자료를 예쁘게 정리하는 데 그치지 말고, 정리한 내용의 핵심 단어를 가려 빈칸 퀴즈로 인출 연습을 하세요.',
      },
    ],
    tools: ['#노션(무료)', '#Anki·퀴즐렛', '#삼성노트·굿노트', '#열품타', '#기본메모앱'],
    pedagogyTip: {
      theory: '분산 학습 (Spaced Practice)',
      content:
        '벼락치기보다 일정한 간격을 두고 여러 번 나누어 복습할 때 장기 기억이 훨씬 단단해집니다. 디지털 도구는 꾸미기보다 "틀린 문제를 다시 꺼내 보는 복습 알림"으로 활용할 때 효과가 가장 큽니다!',
    },
  },
  handwriting_architect: {
    id: 'handwriting_architect',
    name: '손필기 아키텍트',
    englishTag: 'HANDWRITING ARCHITECT',
    catchphrase: '직접 쓰고 구조화하며 지식을 설계하는 정통 필기 장인',
    pastelBg: '#FEF08A',
    topMethods: [
      {
        title: '코넬 노트(Cornell Note) 3분할 손 필기',
        desc: '본문(오른쪽), 핵심 키워드(왼쪽), 3줄 요약(하단)으로 나누어 적으면 복습할 때 핵심만 빠르게 인출할 수 있습니다.',
      },
      {
        title: '베끼기 금지, 내 언어로 번역 필기',
        desc: '교과서 문장을 그대로 옮기기보다 한 문단을 읽고 책을 덮은 뒤 내 말로 압축해 적어 보세요.',
      },
      {
        title: '단권화 포스트잇 레이어링',
        desc: '문제집에서 자주 틀리는 개념만 포스트잇에 적어 교과서 해당 페이지에 붙여 시험 직전 단권화를 완성하세요.',
      },
    ],
    tools: ['#모눈노트', '#코넬노트', '#3색볼펜', '#포스트잇단권화', '#기본타이머'],
    pedagogyTip: {
      theory: '생성 효과 & 이중 부호화',
      content:
        '눈으로 읽기만 할 때보다 손으로 직접 정보를 재구성하며 적을 때 기억에 오래 남습니다. 예쁘게 베껴 쓰는 것보다 "책을 덮고 내 말로 줄여 쓰기"가 메타인지를 깨우는 핵심 포인트입니다!',
    },
  },
  blank_recall_alchemist: {
    id: 'blank_recall_alchemist',
    name: '백지복습 연금술사',
    englishTag: 'RECALL ALCHEMIST',
    catchphrase: '인출 연습과 말로 설명하기에 강한 메타인지 끝판왕',
    pastelBg: '#CCFBF1',
    topMethods: [
      {
        title: '파인만 테크닉: 1분 미니 강의',
        desc: '중학생 친구에게 설명한다고 상상하며 개념을 소리 내어 말해 보세요. 말이 막히는 지점이 바로 보완할 약점입니다.',
      },
      {
        title: '2색 백지 복습 루틴',
        desc: '검정 펜으로 기억나는 내용을 다 적은 뒤, 책을 보고 빠뜨린 부분만 빨간 펜으로 채우면 구멍이 한눈에 보입니다.',
      },
      {
        title: '목차 보고 질문 만들기',
        desc: '소단원 제목을 "왜 ~가 일어났을까?" 같은 질문으로 바꾸고 스스로 답해 보며 메타인지를 키우세요.',
      },
    ],
    tools: ['#백지A4용지', '#2색볼펜', '#스마트폰음성메모', '#질문카드', '#오답말로풀기'],
    pedagogyTip: {
      theory: '인출 연습 & 메타인지 (Retrieval Practice)',
      content:
        '교육심리학 연구에서 가장 강력한 학습법 중 하나로 꼽히는 것이 바로 인출 연습입니다. 머릿속에서 기억을 "꺼내려는 노력" 자체가 장기 기억을 강화하므로 지금의 백지 복습 습관을 꼭 유지하세요!',
    },
  },
  deepwork_strategist: {
    id: 'deepwork_strategist',
    name: '딥워크 전략가',
    englishTag: 'DEEPWORK STRATEGIST',
    catchphrase: '방해 요소를 차단하고 몰입을 설계하는 체계적 루틴 마스터',
    pastelBg: '#DBEAFE',
    topMethods: [
      {
        title: '알림 차단 50/10 딥워크 사이클',
        desc: '스마트폰을 시야 밖으로 치우고 실제 시험 시간과 비슷한 50분 완전 몰입 + 10분 휴식 루틴을 실천해 보세요.',
      },
      {
        title: '버퍼 타임(여유 시간) 20% 배치',
        desc: '계획이 틀어져도 무너지지 않도록 매일 밤 30분이나 일요일 오후는 밀린 과제를 메우는 완충 시간으로 비워 두세요.',
      },
      {
        title: '우선순위 3-2-1 데일리 플래닝',
        desc: '오늘 반드시 끝낼 핵심 개념 3가지, 실전 문제 2세트, 자기 전 10분 인출 복습 1가지로 명확하게 마감하세요.',
      },
    ],
    tools: ['#기본타이머', '#종이플래너', '#방해금지모드', '#열품타', '#타임블로킹'],
    pedagogyTip: {
      theory: '딥워크 & 자기조절학습 (Deep Work & SRL)',
      content:
        '딥워크의 본질은 빽빽한 계획표가 아니라 방해 요소가 없는 몰입 환경을 설계하는 것입니다. 목표 설정 → 몰입 실행 → 자기 성찰의 순환을 반복하면 공부 시간 대비 효율이 극대화됩니다!',
    },
  },
  hybrid_explorer: {
    id: 'hybrid_explorer',
    name: '하이브리드 탐구자',
    englishTag: 'HYBRID EXPLORER',
    catchphrase: '아날로그와 디지털을 과목별로 유연하게 넘나드는 올라운더',
    pastelBg: '#FFEDD5',
    topMethods: [
      {
        title: '과목별 투트랙 전략',
        desc: '탐구·암기 과목은 영상과 플래시카드로 빠르게 훑고, 수학·국어는 종이와 펜으로 깊이 파고드세요.',
      },
      {
        title: '디지털 수집 → 아날로그 인출',
        desc: '디지털 도구로 자료를 모으고 정리하되, 시험 3일 전 최종 점검은 종이에 백지 복습으로 마무리하세요.',
      },
      {
        title: '컨디션별 학습 모드 스위칭',
        desc: '집중력이 높을 땐 방해 금지 모드로 고난도 문제를 풀고, 피곤할 땐 짧은 개념 영상이나 단어 카드로 에너지를 관리하세요.',
      },
    ],
    tools: ['#종이노트+디지털', '#노션(무료)', '#유튜브요약', '#포스트잇', '#기본타이머'],
    pedagogyTip: {
      theory: '인지적 유연성 & 메타인지 전략',
      content:
        'VARK 선호도에 갇히지 않고 과목 특성에 맞춰 전략을 바꿀 수 있는 능력은 최상위권 학습자의 핵심 강점입니다. 나만의 "과목별 필승 조합"을 미리 정해 두면 고민 없이 더 빠르게 몰입할 수 있어요!',
    },
  },
};

// ============================================================================
// 5. 자체 교육학 점수 계산 & 개인화 맞춤 코멘트 생성 알고리즘 (외부 API 없음)
// ============================================================================

function calculateStudyProfile(answers) {
  const typeScores = {
    media_surfer: 0,
    edutech_navigator: 0,
    handwriting_architect: 0,
    blank_recall_alchemist: 0,
    deepwork_strategist: 0,
    hybrid_explorer: 0,
  };

  const dimRaw = {
    visualMedia: 0,
    edutech: 0,
    metacognition: 0,
    routine: 0,
  };

  answers.forEach((ans) => {
    if (!ans) return;
    Object.entries(ans.scores || {}).forEach(([k, v]) => {
      if (typeScores[k] !== undefined) typeScores[k] += v;
    });
    Object.entries(ans.dims || {}).forEach(([k, v]) => {
      if (dimRaw[k] !== undefined) dimRaw[k] += v;
    });
  });

  const sortedTypes = Object.entries(typeScores).sort((a, b) => b[1] - a[1]);
  const primaryType = sortedTypes[0][0];
  const secondaryType = sortedTypes[1][0];

  const normalize = (val, maxExpected) => {
    const ratio = Math.min(1, val / maxExpected);
    return Math.round(34 + ratio * 62);
  };

  const dimensionScores = {
    visualMedia: normalize(dimRaw.visualMedia, 14),
    edutech: normalize(dimRaw.edutech, 14),
    metacognition: normalize(dimRaw.metacognition, 14),
    routine: normalize(dimRaw.routine, 14),
  };

  return {
    primaryType,
    secondaryType,
    profile: CHARACTER_PROFILES[primaryType],
    secondaryProfile: CHARACTER_PROFILES[secondaryType],
    dimensionScores,
  };
}

function buildPersonalizedAnalysis(userName, profile, secondaryProfile, dimensionScores, answers) {
  const dimMeta = [
    {
      key: 'visualMedia',
      name: '시각·미디어 활용력',
      val: dimensionScores.visualMedia,
      boostAdvice: '시각 자료로 큰 그림을 잡은 뒤 1분만 손으로 도식을 그려 보면 기억 유지력이 훨씬 높아집니다.',
    },
    {
      key: 'edutech',
      name: '디지털·에듀테크 친화도',
      val: dimensionScores.edutech,
      boostAdvice: '디지털 자료 정리에 간격 반복(분산 학습) 복습 알림을 결합하면 시험 직전 부담이 크게 줄어듭니다.',
    },
    {
      key: 'metacognition',
      name: '인출·메타인지 감각',
      val: dimensionScores.metacognition,
      boostAdvice: '내가 아는 것과 모르는 것을 정확히 구분하는 강점이 있으니, 오답 원인을 말로 설명해 보는 루틴을 이어 가세요.',
    },
    {
      key: 'routine',
      name: '계획·딥워크 실행력',
      val: dimensionScores.routine,
      boostAdvice: '방해 요소를 차단하고 몰입하는 힘이 좋으니, 집중 시간 끝에 5분 백지 복습을 붙이면 효과가 배가 됩니다.',
    },
  ].sort((a, b) => b.val - a.val);

  const topDim = dimMeta[0];
  const secondDim = dimMeta[1];

  const chosenTags = answers
    .map((a) => (a ? a.tag : ''))
    .filter(Boolean);
  const uniqueTags = Array.from(new Set(chosenTags)).slice(0, 2);
  const tagPhrase =
    uniqueTags.length >= 2 ? `'${uniqueTags[0]}'과 '${uniqueTags[1]}' 방식` : '자신만의 학습 리듬';

  return `${userName}님은 ${tagPhrase}을 선호하며 공부의 진입 장벽을 자연스럽게 낮추는 '${profile.name}' 유형이에요! 특히 ${topDim.name}(${topDim.val}%)과 ${secondDim.name}(${secondDim.val}%)이 두드러지고 '${secondaryProfile.name}' 성향도 함께 갖추고 있어요. ${topDim.boostAdvice}`;
}

// ============================================================================
// 6. 커스텀 인라인 SVG 일러스트 (랜딩 1종 + 6종 캐릭터)
// ============================================================================

function LandingIllustrationSVG() {
  return (
    <svg
      viewBox="0 0 320 196"
      className="w-full max-w-[285px] h-auto mx-auto select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="스터디 노트와 형광펜 일러스트"
    >
      <circle cx="165" cy="102" r="72" fill="#D9F99D" fillOpacity="0.48" />
      <circle cx="88" cy="126" r="35" fill="#DBEAFE" fillOpacity="0.85" />

      <g transform="rotate(-4 160 108)">
        <rect
          x="64"
          y="56"
          width="172"
          height="108"
          rx="10"
          fill="#FFFFFF"
          stroke="#1A1A1A"
          strokeWidth="2.5"
        />
        <line x1="150" y1="56" x2="150" y2="164" stroke="#1A1A1A" strokeWidth="2" />
        <rect x="78" y="74" width="56" height="10" rx="3" fill="#D9F99D" />
        <line x1="78" y1="79" x2="130" y2="79" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="78" y1="96" x2="134" y2="96" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
        <line x1="78" y1="110" x2="124" y2="110" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
        <rect x="78" y="126" width="11" height="11" rx="2.5" fill="#2563EB" stroke="#1A1A1A" strokeWidth="1.8" />
        <path
          d="M81 131.5L83 133.5L86.5 129.5"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="95" y1="131.5" x2="132" y2="131.5" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
        <rect x="78" y="144" width="11" height="11" rx="2.5" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="1.8" />
        <line x1="95" y1="149.5" x2="122" y2="149.5" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />

        <rect x="164" y="72" width="58" height="36" rx="6" fill="#FAF9F5" stroke="#1A1A1A" strokeWidth="1.8" />
        <path
          d="M174 98L186 86L198 92L212 78"
          stroke="#2563EB"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="212" cy="78" r="3" fill="#2563EB" />
        <line x1="164" y1="124" x2="220" y2="124" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
        <line x1="164" y1="138" x2="206" y2="138" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
        <rect x="164" y="147" width="38" height="9" rx="4.5" fill="#FECACA" />
      </g>

      <g transform="rotate(8 242 50)">
        <rect x="216" y="28" width="54" height="50" rx="4" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2.2" />
        <rect x="232" y="21" width="22" height="10" rx="2" fill="#E9D5FF" stroke="#1A1A1A" strokeWidth="1.5" />
        <path
          d="M235 53C235 47 240 43 244 43C248 43 253 47 253 53C253 57 250 59 249 62H239C238 59 235 57 235 53Z"
          fill="#FFFFFF"
          stroke="#1A1A1A"
          strokeWidth="1.8"
        />
        <line x1="241" y1="66" x2="247" y2="66" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g transform="rotate(-32 58 74)">
        <rect x="44" y="32" width="16" height="76" rx="4" fill="#2563EB" stroke="#1A1A1A" strokeWidth="2.2" />
        <polygon points="44,108 60,108 52,124" fill="#FAF9F5" stroke="#1A1A1A" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="49,118 55,118 52,124" fill="#1A1A1A" />
        <rect x="44" y="44" width="16" height="8" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="1.8" />
      </g>

      <path d="M278 126L281 133L288 136L281 139L278 146L275 139L268 136L275 133L278 126Z" fill="#2563EB" />
      <path d="M40 142L42 147L47 149L42 151L40 156L38 151L33 149L38 147L40 142Z" fill="#1A1A1A" />
      <circle cx="152" cy="26" r="4" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="1.8" />
    </svg>
  );
}

function CharacterSVG({ type, svgRef }) {
  switch (type) {
    case 'media_surfer':
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M22 146C45 128 70 154 96 138C122 122 150 152 198 134V164H22V146Z" fill="#60A5FA" stroke="#1A1A1A" strokeWidth="2.5" strokeLinejoin="round" />
          <g transform="rotate(-8 110 132)">
            <rect x="56" y="122" width="108" height="24" rx="12" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
            <polygon points="105,128 118,134 105,140" fill="#2563EB" stroke="#1A1A1A" strokeWidth="1.8" strokeLinejoin="round" />
          </g>
          <rect x="78" y="54" width="64" height="68" rx="30" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <path d="M74 84C74 52 90 38 110 38C130 38 146 52 146 84" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
          <path d="M74 84C74 52 90 38 110 38C130 38 146 52 146 84" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
          <rect x="64" y="74" width="14" height="26" rx="7" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2.5" />
          <rect x="142" y="74" width="14" height="26" rx="7" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2.5" />
          <circle cx="98" cy="86" r="4" fill="#1A1A1A" />
          <circle cx="122" cy="86" r="4" fill="#1A1A1A" />
          <circle cx="99.5" cy="84.5" r="1.3" fill="#FFFFFF" />
          <circle cx="123.5" cy="84.5" r="1.3" fill="#FFFFFF" />
          <ellipse cx="90" cy="94" rx="5" ry="3" fill="#FCA5A5" />
          <ellipse cx="130" cy="94" rx="5" ry="3" fill="#FCA5A5" />
          <path d="M104 95C107 99 113 99 116 95" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M174 44L177 51L184 54L177 57L174 64L171 57L164 54L171 51L174 44Z" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="1.5" />
          <circle cx="42" cy="60" r="6" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2" />
        </svg>
      );

    case 'edutech_navigator':
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="110" cy="94" rx="82" ry="34" transform="rotate(-12 110 94)" stroke="#1A1A1A" strokeWidth="1.8" strokeDasharray="5 5" />
          <rect x="76" y="42" width="68" height="76" rx="28" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <line x1="110" y1="42" x2="110" y2="26" stroke="#1A1A1A" strokeWidth="2.5" />
          <circle cx="110" cy="22" r="6" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2.2" />
          <rect x="86" y="68" width="20" height="14" rx="5" fill="#DBEAFE" stroke="#1A1A1A" strokeWidth="2.2" />
          <rect x="114" y="68" width="20" height="14" rx="5" fill="#DBEAFE" stroke="#1A1A1A" strokeWidth="2.2" />
          <line x1="106" y1="75" x2="114" y2="75" stroke="#1A1A1A" strokeWidth="2.2" />
          <circle cx="96" cy="75" r="2.5" fill="#1A1A1A" />
          <circle cx="124" cy="75" r="2.5" fill="#1A1A1A" />
          <path d="M104 92C107 95 113 95 116 92" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="64" y="106" width="92" height="52" rx="8" fill="#2563EB" stroke="#1A1A1A" strokeWidth="2.6" />
          <rect x="72" y="113" width="76" height="38" rx="4" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="1.8" />
          <line x1="80" y1="125" x2="116" y2="125" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="80" y1="135" x2="104" y2="135" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="122" y="121" width="18" height="22" rx="3" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="1.6" />
          <rect x="154" y="42" width="40" height="20" rx="10" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2" />
          <text x="174" y="56" textAnchor="middle" fill="#1A1A1A" fontSize="10" fontWeight="800" fontFamily="sans-serif">APP</text>
          <path d="M40 54L43 60L49 63L43 66L40 72L37 66L31 63L37 60L40 54Z" fill="#2563EB" />
        </svg>
      );

    case 'handwriting_architect':
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="38" y="52" width="144" height="104" rx="10" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
          <line x1="56" y1="74" x2="104" y2="74" stroke="#D9F99D" strokeWidth="8" strokeLinecap="round" />
          <line x1="56" y1="74" x2="100" y2="74" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
          <line x1="56" y1="92" x2="94" y2="92" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="114" cy="96" r="38" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <path d="M84 70C92 50 136 50 144 70Z" fill="#2563EB" stroke="#1A1A1A" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="114" cy="52" r="4" fill="#1A1A1A" />
          <circle cx="102" cy="94" r="3.8" fill="#1A1A1A" />
          <circle cx="126" cy="94" r="3.8" fill="#1A1A1A" />
          <ellipse cx="94" cy="102" rx="5" ry="3" fill="#FECACA" />
          <ellipse cx="134" cy="102" rx="5" ry="3" fill="#FECACA" />
          <path d="M108 104C111 108 117 108 120 104" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <g transform="rotate(28 164 104)">
            <rect x="154" y="52" width="18" height="78" rx="4" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2.5" />
            <polygon points="154,130 172,130 163,148" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="160,141 166,141 163,148" fill="#1A1A1A" />
          </g>
        </svg>
      );

    case 'blank_recall_alchemist':
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="110" cy="34" r="14" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2.3" />
          <line x1="104" y1="51" x2="116" y2="51" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="110" y1="12" x2="110" y2="16" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="130" y1="22" x2="126" y2="25" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="90" y1="22" x2="94" y2="25" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="76" y="64" width="68" height="66" rx="32" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <circle cx="98" cy="92" r="4" fill="#1A1A1A" />
          <circle cx="122" cy="92" r="4" fill="#1A1A1A" />
          <path d="M104 102C107 106 113 106 116 102" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="52" y="122" width="116" height="36" rx="6" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
          <text x="110" y="145" textAnchor="middle" fill="#2563EB" fontSize="12" fontWeight="800" fontFamily="sans-serif">A → B → C !</text>
          <rect x="24" y="68" width="38" height="22" rx="11" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2" />
          <text x="43" y="83" textAnchor="middle" fill="#1A1A1A" fontSize="11" fontWeight="800" fontFamily="sans-serif">왜?</text>
          <rect x="158" y="72" width="40" height="22" rx="11" fill="#E9D5FF" stroke="#1A1A1A" strokeWidth="2" />
          <text x="178" y="87" textAnchor="middle" fill="#1A1A1A" fontSize="11" fontWeight="800" fontFamily="sans-serif">핵심!</text>
        </svg>
      );

    case 'deepwork_strategist':
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="74" y="46" width="72" height="78" rx="30" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <circle cx="97" cy="82" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.4" />
          <circle cx="123" cy="82" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.4" />
          <line x1="108" y1="82" x2="112" y2="82" stroke="#1A1A1A" strokeWidth="2.4" />
          <circle cx="97" cy="82" r="3" fill="#1A1A1A" />
          <circle cx="123" cy="82" r="3" fill="#1A1A1A" />
          <path d="M105 100H115" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="48" cy="126" r="24" fill="#FECACA" stroke="#1A1A1A" strokeWidth="2.5" />
          <circle cx="48" cy="126" r="17" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="1.8" />
          <path d="M48 126V114L57 126Z" fill="#2563EB" />
          <line x1="48" y1="98" x2="48" y2="102" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
          <rect x="144" y="102" width="48" height="54" rx="6" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="2.4" />
          <path d="M153 118L157 122L164 114" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="169" y1="118" x2="183" y2="118" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M153 134L157 138L164 130" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="169" y1="134" x2="183" y2="134" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="153" y="144" width="30" height="5" rx="2.5" fill="#2563EB" />
        </svg>
      );

    case 'hybrid_explorer':
    default:
      return (
        <svg ref={svgRef} viewBox="0 0 220 180" width="220" height="180" className="w-48 h-40 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M110 18L113 26L121 29L113 32L110 40L107 32L99 29L107 26L110 18Z" fill="#2563EB" />
          <circle cx="110" cy="88" r="38" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="2.8" />
          <circle cx="97" cy="84" r="4" fill="#1A1A1A" />
          <circle cx="123" cy="84" r="4" fill="#1A1A1A" />
          <ellipse cx="89" cy="92" rx="5" ry="3" fill="#FDBA74" />
          <ellipse cx="131" cy="92" rx="5" ry="3" fill="#FDBA74" />
          <path d="M103 94C107 99 113 99 117 94" stroke="#1A1A1A" strokeWidth="2.4" strokeLinecap="round" />
          <g transform="rotate(-10 52 126)">
            <rect x="28" y="106" width="46" height="42" rx="5" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2.4" />
            <line x1="51" y1="106" x2="51" y2="148" stroke="#1A1A1A" strokeWidth="2" />
            <line x1="35" y1="118" x2="45" y2="118" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
            <line x1="57" y1="118" x2="67" y2="118" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g transform="rotate(10 168 126)">
            <rect x="146" y="106" width="46" height="42" rx="6" fill="#2563EB" stroke="#1A1A1A" strokeWidth="2.4" />
            <rect x="152" y="112" width="34" height="30" rx="3" fill="#FFFFFF" />
            <circle cx="169" cy="127" r="7" fill="#D9F99D" stroke="#1A1A1A" strokeWidth="1.8" />
          </g>
        </svg>
      );
  }
}

// ============================================================================
// 7. HTML5 Canvas 2D 고화질(2x) 결과 카드 PNG 렌더러 (외부 라이브러리 없음)
// ============================================================================

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapKoreanText(ctx, text, maxWidth) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lines.push(line.trimEnd());
      line = ch === ' ' ? '' : ch;
    } else {
      line = testLine;
    }
  }
  if (line.length > 0) {
    lines.push(line.trimEnd());
  }
  return lines;
}

function loadSvgElementAsImage(svgElement) {
  return new Promise((resolve) => {
    if (!svgElement) {
      resolve(null);
      return;
    }
    try {
      const serializer = new XMLSerializer();
      let svgString = serializer.serializeToString(svgElement);
      if (svgString.indexOf('xmlns=') === -1) {
        svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
    } catch (e) {
      resolve(null);
    }
  });
}

async function generateResultCardPngDataUrl(resultData, svgElement) {
  // 웹폰트 로딩 완료 대기 (Pretendard 깨짐 방지)
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (e) {
      // 폰트 준비 실패 시 시스템 폰트로 진행
    }
  }

  const scale = 2;
  const W = 420;
  const pad = 20;
  const innerW = W - pad * 2;
  const fontStack =
    "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  mCtx.font = `500 13px ${fontStack}`;
  const summaryLines = wrapKoreanText(mCtx, resultData.analysisSummary, innerW - 32);
  const summaryBoxH = 44 + summaryLines.length * 21 + 14;

  const methodBlocks = resultData.profile.topMethods.map((m) => {
    mCtx.font = `800 13px ${fontStack}`;
    const titleLines = wrapKoreanText(mCtx, m.title, innerW - 76);
    mCtx.font = `500 12px ${fontStack}`;
    const descLines = wrapKoreanText(mCtx, m.desc, innerW - 76);
    const blockH = 18 + titleLines.length * 18 + descLines.length * 17 + 12;
    return { titleLines, descLines, blockH };
  });
  const topMethodsBoxH = 44 + methodBlocks.reduce((acc, b) => acc + b.blockH + 8, 0) + 8;

  mCtx.font = `700 11.5px ${fontStack}`;
  const tagRows = [[]];
  let rowW = 0;
  resultData.profile.tools.forEach((tag) => {
    const tagW = mCtx.measureText(tag).width + 22;
    if (rowW + tagW > innerW && tagRows[tagRows.length - 1].length > 0) {
      tagRows.push([{ tag, tagW }]);
      rowW = tagW + 7;
    } else {
      tagRows[tagRows.length - 1].push({ tag, tagW });
      rowW += tagW + 7;
    }
  });
  const toolsSectionH = 26 + tagRows.length * 32 + 6;

  mCtx.font = `600 12px ${fontStack}`;
  const tipLines = wrapKoreanText(mCtx, resultData.profile.pedagogyTip.content, innerW - 32);
  const tipBoxH = 44 + tipLines.length * 19 + 14;

  const headerH = 38;
  const heroH = 286;
  const dnaBoxH = 148;
  const totalH =
    pad +
    headerH +
    14 +
    heroH +
    14 +
    dnaBoxH +
    14 +
    summaryBoxH +
    14 +
    topMethodsBoxH +
    14 +
    toolsSectionH +
    14 +
    tipBoxH +
    pad +
    12;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = totalH * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // 1. 배경 크림 화이트 + 모눈종이 패턴
  ctx.fillStyle = '#FAF9F5';
  ctx.fillRect(0, 0, W, totalH);

  ctx.strokeStyle = 'rgba(214, 209, 196, 0.52)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, totalH);
    ctx.stroke();
  }
  for (let gy = 0; gy <= totalH; gy += 20) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  drawRoundedRect(ctx, 8, 8, W - 16, totalH - 16, 22);
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  let curY = pad + 4;

  // 2. 상단 워터마크 헤더
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `800 12px ${fontStack}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('2026 경뫼제 | 교육탐구실천', pad + 2, curY + 11);

  drawRoundedRect(ctx, W - pad - 92, curY, 90, 22, 11);
  ctx.fillStyle = '#1A1A1A';
  ctx.fill();
  ctx.fillStyle = '#FAF9F5';
  ctx.font = `900 10px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText('MY STUDY DNA', W - pad - 47, curY + 11.5);
  ctx.textAlign = 'left';

  curY += 30;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(26,26,26,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, curY);
  ctx.lineTo(W - pad, curY);
  ctx.stroke();
  ctx.restore();
  curY += 14;

  // 3. 파스텔 캐릭터 히어로 카드
  drawRoundedRect(ctx, pad, curY, innerW, heroH, 18);
  ctx.fillStyle = resultData.profile.pastelBg;
  ctx.fill();
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `900 10px ${fontStack}`;
  const engW = ctx.measureText(resultData.profile.englishTag).width + 24;
  drawRoundedRect(ctx, W / 2 - engW / 2, curY + 14, engW, 20, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#1A1A1A';
  ctx.textAlign = 'center';
  ctx.fillText(resultData.profile.englishTag, W / 2, curY + 24.5);

  const charImg = await loadSvgElementAsImage(svgElement);
  if (charImg) {
    ctx.drawImage(charImg, W / 2 - 86, curY + 38, 172, 140);
  } else {
    ctx.beginPath();
    ctx.arc(W / 2, curY + 108, 48, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1A1A1A';
    ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.font = `900 18px ${fontStack}`;
    ctx.fillText('STUDY DNA', W / 2, curY + 110);
  }

  ctx.fillStyle = '#1A1A1A';
  ctx.font = `900 24px ${fontStack}`;
  ctx.fillText(resultData.profile.name, W / 2, curY + 198);

  ctx.fillStyle = 'rgba(26,26,26,0.82)';
  ctx.font = `700 12.5px ${fontStack}`;
  ctx.fillText(`“${resultData.profile.catchphrase}”`, W / 2, curY + 224);

  const pillText = `${resultData.userName}님을 위한 맞춤 학습 전략`;
  ctx.font = `800 12px ${fontStack}`;
  const pillW = Math.min(innerW - 24, ctx.measureText(pillText).width + 28);
  drawRoundedRect(ctx, W / 2 - pillW / 2, curY + 244, pillW, 26, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();
  ctx.fillStyle = '#2563EB';
  ctx.fillText(pillText, W / 2, curY + 257.5);
  ctx.textAlign = 'left';

  curY += heroH + 14;

  // 4. 4축 학습 성향 지표 카드
  drawRoundedRect(ctx, pad, curY, innerW, dnaBoxH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pad + 18, curY + 22, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#2563EB';
  ctx.fill();

  ctx.fillStyle = '#1A1A1A';
  ctx.font = `800 12.5px ${fontStack}`;
  ctx.fillText(`${resultData.userName}님의 학습 성향 지표`, pad + 28, curY + 22.5);

  const metrics = [
    { label: '시각·미디어 활용', val: resultData.dimensionScores.visualMedia, color: '#F87171' },
    { label: '디지털·에듀테크', val: resultData.dimensionScores.edutech, color: '#A855F7' },
    { label: '인출·메타인지', val: resultData.dimensionScores.metacognition, color: '#14B8A6' },
    { label: '계획·딥워크', val: resultData.dimensionScores.routine, color: '#2563EB' },
  ];

  metrics.forEach((m, i) => {
    const rowY = curY + 48 + i * 24;
    ctx.fillStyle = '#444444';
    ctx.font = `700 11.5px ${fontStack}`;
    ctx.fillText(m.label, pad + 14, rowY + 4);

    const barX = pad + 114;
    const barW = innerW - 164;
    drawRoundedRect(ctx, barX, rowY - 2, barW, 10, 5);
    ctx.fillStyle = '#F3F4F6';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(26,26,26,0.16)';
    ctx.stroke();

    drawRoundedRect(ctx, barX, rowY - 2, (barW * m.val) / 100, 10, 5);
    ctx.fillStyle = m.color;
    ctx.fill();

    ctx.fillStyle = '#1A1A1A';
    ctx.font = `800 11.5px ${fontStack}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${m.val}%`, pad + innerW - 14, rowY + 4);
    ctx.textAlign = 'left';
  });

  curY += dnaBoxH + 14;

  // 5. 맞춤 학습 전략 코멘트 박스
  drawRoundedRect(ctx, pad, curY, innerW, summaryBoxH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();

  ctx.fillStyle = '#2563EB';
  ctx.font = `800 12.5px ${fontStack}`;
  ctx.fillText('✦ 맞춤 학습 전략 코멘트', pad + 16, curY + 23);

  ctx.fillStyle = '#222222';
  ctx.font = `500 13px ${fontStack}`;
  summaryLines.forEach((line, idx) => {
    ctx.fillText(line, pad + 16, curY + 48 + idx * 21);
  });

  curY += summaryBoxH + 14;

  // 6. 추천 학습법 TOP 3
  drawRoundedRect(ctx, pad, curY, innerW, topMethodsBoxH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();

  ctx.fillStyle = '#1A1A1A';
  ctx.font = `800 12.5px ${fontStack}`;
  ctx.fillText('바로 실천하는 추천 학습법 TOP 3', pad + 16, curY + 23);

  let mY = curY + 42;
  methodBlocks.forEach((block, idx) => {
    drawRoundedRect(ctx, pad + 12, mY, innerW - 24, block.blockH, 12);
    ctx.fillStyle = '#FAF9F5';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(26,26,26,0.16)';
    ctx.stroke();

    drawRoundedRect(ctx, pad + 22, mY + 11, 26, 20, 6);
    ctx.fillStyle = '#D9F99D';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#1A1A1A';
    ctx.stroke();

    ctx.fillStyle = '#1A1A1A';
    ctx.font = `900 11px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText(`0${idx + 1}`, pad + 35, mY + 21.5);
    ctx.textAlign = 'left';

    ctx.font = `800 13px ${fontStack}`;
    block.titleLines.forEach((line, li) => {
      ctx.fillText(line, pad + 56, mY + 21 + li * 18);
    });

    const descStartY = mY + 21 + block.titleLines.length * 18 + 2;
    ctx.fillStyle = '#555555';
    ctx.font = `500 12px ${fontStack}`;
    block.descLines.forEach((line, li) => {
      ctx.fillText(line, pad + 56, descStartY + li * 17);
    });

    mY += block.blockH + 8;
  });

  curY += topMethodsBoxH + 14;

  // 7. 찰떡궁합 공부 도구 & 에듀테크 태그
  ctx.fillStyle = '#1A1A1A';
  ctx.font = `800 12.5px ${fontStack}`;
  ctx.fillText('찰떡궁합 공부 도구 & 에듀테크', pad + 4, curY + 10);

  let tagY = curY + 26;
  tagRows.forEach((row) => {
    let tagX = pad;
    row.forEach(({ tag, tagW }) => {
      drawRoundedRect(ctx, tagX, tagY, tagW, 25, 12.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#1A1A1A';
      ctx.stroke();
      ctx.fillStyle = '#1A1A1A';
      ctx.font = `700 11.5px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.fillText(tag, tagX + tagW / 2, tagY + 13);
      ctx.textAlign = 'left';
      tagX += tagW + 7;
    });
    tagY += 32;
  });

  curY += toolsSectionH + 10;

  // 8. 교육탐구실천 동아리의 교육학 팁 (포스트잇 스타일)
  drawRoundedRect(ctx, pad, curY, innerW, tipBoxH, 14);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();

  ctx.save();
  ctx.translate(W - pad - 56, curY - 6);
  ctx.rotate(0.05);
  ctx.fillStyle = 'rgba(233, 213, 255, 0.92)';
  ctx.fillRect(0, 0, 48, 13);
  ctx.strokeStyle = 'rgba(26,26,26,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, 48, 13);
  ctx.restore();

  ctx.fillStyle = '#1A1A1A';
  ctx.font = `900 11.5px ${fontStack}`;
  ctx.fillText(
    `교육탐구실천의 교육학 팁 · ${resultData.profile.pedagogyTip.theory}`,
    pad + 16,
    curY + 23
  );

  ctx.fillStyle = 'rgba(26,26,26,0.9)';
  ctx.font = `600 12px ${fontStack}`;
  tipLines.forEach((line, idx) => {
    ctx.fillText(line, pad + 16, curY + 46 + idx * 19);
  });

  return canvas.toDataURL('image/png', 1.0);
}

// ============================================================================
// 8. 메인 애플리케이션 컴포넌트
// ============================================================================

export default function App() {
  const [screen, setScreen] = useState('landing');
  const [userName, setUserName] = useState('');
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const [participantCount, setParticipantCount] = useState(BASELINE_COUNT);
  const [isLoadingCount, setIsLoadingCount] = useState(true);

  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(null);

  const [loadingStep, setLoadingStep] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);

  const [resultData, setResultData] = useState(null);

  const [isSavingImage, setIsSavingImage] = useState(false);
  const [savedImagePreviewUrl, setSavedImagePreviewUrl] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const characterSvgRef = useRef(null);

  useEffect(() => {
    try {
      if (typeof document !== 'undefined' && !document.getElementById('pretendard-font-css')) {
        const link = document.createElement('link');
        link.id = 'pretendard-font-css';
        link.rel = 'stylesheet';
        link.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css';
        document.head.appendChild(link);
      }
    } catch (e) {
      // 시스템 폰트 Fallback
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchParticipantCount().then((count) => {
      if (active) {
        setParticipantCount(count);
        setIsLoadingCount(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  const scrollToTopSafe = () => {
    try {
      if (typeof window !== 'undefined' && window.scrollTo) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      // 무시
    }
  };

  const handleStartSurvey = () => {
    if (!userName.trim() || !agreedPrivacy) return;
    setCurrentQIndex(0);
    setAnswers([]);
    setSelectedOptionIdx(null);
    setScreen('survey');
    scrollToTopSafe();
  };

  const handleSelectOption = (option, optionIdx) => {
    if (selectedOptionIdx !== null) return;
    setSelectedOptionIdx(optionIdx);

    const updatedAnswers = [...answers];
    updatedAnswers[currentQIndex] = option;
    setAnswers(updatedAnswers);

    setTimeout(() => {
      setSelectedOptionIdx(null);
      if (currentQIndex < SURVEY_QUESTIONS.length - 1) {
        setCurrentQIndex((prev) => prev + 1);
      } else {
        startAnalysisFlow(updatedAnswers);
      }
    }, 240);
  };

  const handlePrevQuestion = () => {
    if (currentQIndex === 0) {
      setScreen('landing');
    } else {
      setCurrentQIndex((prev) => prev - 1);
      setSelectedOptionIdx(null);
    }
  };

  const startAnalysisFlow = (finalAnswers) => {
    setScreen('loading');
    setLoadingStep(0);
    setLoadingProgress(15);
    scrollToTopSafe();

    const trimmedName = userName.trim();
    const computed = calculateStudyProfile(finalAnswers);
    const analysisSummary = buildPersonalizedAnalysis(
      trimmedName,
      computed.profile,
      computed.secondaryProfile,
      computed.dimensionScores,
      finalAnswers
    );

    // 백엔드 저장은 비동기로 실행 (네트워크 오류 시에도 결과 화면 전환 보장)
    saveStudyResult({
      user_name: trimmedName,
      agreed_privacy: true,
      answers: finalAnswers.map((a, i) => ({
        q: i + 1,
        category: SURVEY_QUESTIONS[i].category,
        tag: a ? a.tag : '',
        label: a ? a.label : '',
      })),
      character_type: computed.primaryType,
      analysis_summary: analysisSummary,
    });

    const t1 = setTimeout(() => {
      setLoadingStep(1);
      setLoadingProgress(56);
    }, 950);

    const t2 = setTimeout(() => {
      setLoadingStep(2);
      setLoadingProgress(92);
    }, 1900);

    setTimeout(() => {
      clearTimeout(t1);
      clearTimeout(t2);
      setLoadingProgress(100);
      setResultData({
        ...computed,
        analysisSummary,
        userName: trimmedName,
      });
      setParticipantCount((prev) => prev + 1);
      setScreen('result');
      scrollToTopSafe();
    }, 2800);
  };

  const triggerPngDownload = (dataUrl) => {
    try {
      const link = document.createElement('a');
      const safeName = (resultData ? resultData.userName : '학생').replace(/[^a-zA-Z0-9가-힣_-]/g, '');
      link.download = `2026경뫼제_나만의학습법_${safeName}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      // 다운로드가 제한된 인앱 브라우저에서는 미리보기 모달에서 길게 눌러 저장
    }
  };

  const handleSaveImage = async () => {
    if (!resultData || isSavingImage) return;
    setIsSavingImage(true);

    try {
      const dataUrl = await generateResultCardPngDataUrl(resultData, characterSvgRef.current);
      triggerPngDownload(dataUrl);
      setSavedImagePreviewUrl(dataUrl);
      showToast('고화질 결과 카드 이미지가 준비되었어요!');
    } catch (e) {
      showToast('이미지 생성 중 문제가 발생했어요. 다시 시도해 주세요.');
    } finally {
      setIsSavingImage(false);
    }
  };

  const handleShare = async () => {
    const shareTitle = '2026 경뫼제 × 교육탐구실천 | 나만의 학습법 찾기';
    const shareText = resultData
      ? `${resultData.userName}님의 학습 캐릭터는 [${resultData.profile.name}]! 너의 공부 성향도 지금 확인해 봐!`
      : '내 머리에 딱 맞는 공부 캐릭터와 학습 전략은? 지금 바로 테스트해 보세요!';
    const shareUrl = typeof window !== 'undefined' && window.location ? window.location.href : '';

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (e) {
        // 공유 창 닫음
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showToast('링크가 복사되었어요! 친구에게 공유해 보세요.');
        return;
      }
    } catch (e) {
      // 클립보드 미지원 환경
    }

    showToast('링크를 복사할 수 없어요. 주소창 링크를 공유해 주세요!');
  };

  const handleReset = () => {
    setScreen('landing');
    setCurrentQIndex(0);
    setAnswers([]);
    setSelectedOptionIdx(null);
    setResultData(null);
    setSavedImagePreviewUrl('');
    fetchParticipantCount().then((c) => setParticipantCount(c));
    scrollToTopSafe();
  };

  const canStart = userName.trim().length > 0 && agreedPrivacy;
  const currentQuestion = SURVEY_QUESTIONS[currentQIndex];

  return (
    <div
      className="min-h-screen w-full bg-[#EFECE4] flex justify-center items-start sm:py-6 sm:px-4 text-[#1A1A1A]"
      style={{
        fontFamily:
          "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
      }}
    >
      <style>{`
        .study-grid-bg {
          background-color: #FAF9F5;
          background-image:
            linear-gradient(to right, rgba(214, 209, 196, 0.44) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(214, 209, 196, 0.44) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        .highlighter-lime {
          background: linear-gradient(180deg, rgba(255,255,255,0) 54%, #D9F99D 54%, #D9F99D 94%, rgba(255,255,255,0) 94%);
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-up {
          animation: fadeSlideUp 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes gentleFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        .animate-float {
          animation: gentleFloat 2.8s ease-in-out infinite;
        }
      `}</style>

      {/* 모바일 퍼스트 430px 중앙 정렬 프레임 */}
      <main className="w-full max-w-[430px] min-h-screen sm:min-h-[820px] study-grid-bg sm:rounded-[28px] sm:border-2 sm:border-[#1A1A1A] sm:shadow-[8px_8px_0px_rgba(26,26,26,0.12)] relative overflow-x-hidden flex flex-col">
        {/* ================================================================
            SCREEN 1: 시작 화면 (LANDING PAGE)
           ================================================================ */}
        {screen === 'landing' && (
          <div className="flex-1 flex flex-col justify-between px-5 pt-7 pb-8 animate-fade-up">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="inline-flex items-center gap-1.5 bg-white border-2 border-[#1A1A1A] rounded-full px-3 py-1 shadow-[2px_2px_0px_#1A1A1A]">
                  <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={2.5} />
                  <span className="text-xs font-extrabold tracking-tight">
                    2026 경뫼제 × 교육탐구실천
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-[#FEF08A] border border-[#1A1A1A] -rotate-2">
                  12.24 부스
                </span>
              </div>

              <div className="text-center mb-4">
                <p className="text-xs font-bold text-[#2563EB] tracking-widest uppercase mb-1.5">
                  MY STUDY DNA TEST
                </p>
                <h1 className="text-[32px] leading-[1.2] font-black tracking-tight text-[#1A1A1A] mb-2.5">
                  <span className="highlighter-lime px-1.5">나만의 학습법 찾기</span>
                </h1>
                <p className="text-[15px] font-medium text-[#555555] leading-snug">
                  내 머리에 딱 맞는 공부 캐릭터와
                  <br />
                  학습 전략은?
                </p>
              </div>

              <div className="my-4 animate-float">
                <LandingIllustrationSVG />
              </div>

              {/* 이름 입력 & 개인정보 동의 카드 */}
              <div className="relative bg-white border-2 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_#1A1A1A] mt-3">
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#D9F99D]/90 border border-[#1A1A1A]/30 -rotate-1"
                  aria-hidden="true"
                />

                <label
                  htmlFor="participant-name"
                  className="block text-xs font-extrabold text-[#1A1A1A] mb-2"
                >
                  이름 또는 닉네임
                </label>
                <input
                  id="participant-name"
                  type="text"
                  maxLength={20}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="이름 또는 닉네임을 입력해 주세요"
                  className="w-full bg-[#FAF9F5] border-2 border-[#1A1A1A] rounded-xl px-4 py-3 text-[15px] font-semibold text-[#1A1A1A] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition"
                />

                <div className="mt-4 pt-3.5 border-t border-dashed border-[#D6D1C4] flex items-center justify-between gap-2">
                  <div
                    role="checkbox"
                    tabIndex={0}
                    aria-checked={agreedPrivacy}
                    onClick={() => setAgreedPrivacy((prev) => !prev)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setAgreedPrivacy((prev) => !prev);
                      }
                    }}
                    className="flex items-center gap-2.5 cursor-pointer select-none py-1"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border-2 border-[#1A1A1A] flex items-center justify-center transition-colors shrink-0 ${
                        agreedPrivacy ? 'bg-[#2563EB] text-white' : 'bg-white'
                      }`}
                    >
                      {agreedPrivacy && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#1A1A1A] leading-tight">
                      <span className="text-[#2563EB] font-bold">[필수]</span> 개인정보 수집 및 이용에 동의합니다.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="text-xs font-bold text-[#555555] underline underline-offset-2 hover:text-[#1A1A1A] shrink-0 py-1 px-1"
                  >
                    내용 보기
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                disabled={!canStart}
                onClick={handleStartSurvey}
                className={`w-full py-4 rounded-full border-2 font-extrabold text-[17px] flex items-center justify-center gap-2 transition-all ${
                  canStart
                    ? 'bg-[#2563EB] text-white border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none hover:bg-[#1D4ED8] cursor-pointer'
                    : 'bg-[#E5E7EB] text-[#9CA3AF] border-[#9CA3AF] cursor-not-allowed'
                }`}
              >
                <span>시작하기</span>
                <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
              </button>

              {!canStart && (
                <p className="text-center text-[11px] font-medium text-[#777777] mt-2">
                  이름 또는 닉네임을 입력하고 개인정보 동의에 체크하면 시작할 수 있어요
                </p>
              )}

              <div className="mt-5 flex justify-center">
                <div className="inline-flex items-center gap-2 bg-white/95 border border-[#1A1A1A]/20 rounded-full px-4 py-1.5 text-xs font-bold text-[#444444]">
                  <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
                  <span>
                    현재{' '}
                    <strong className="text-[#2563EB] font-extrabold">
                      {isLoadingCount ? '...' : participantCount.toLocaleString()}명
                    </strong>
                    이 참여했어요!
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            SCREEN 2: 설문 화면 (SURVEY PAGE — 8문항)
           ================================================================ */}
        {screen === 'survey' && currentQuestion && (
          <div className="flex-1 flex flex-col px-5 pt-5 pb-8">
            <div className="sticky top-0 z-10 bg-[#FAF9F5]/95 pb-4 pt-1">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={handlePrevQuestion}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#555555] hover:text-[#1A1A1A] py-1.5 px-3 rounded-full border border-[#1A1A1A]/25 bg-white active:scale-95 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>이전</span>
                </button>

                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#D9F99D] border border-[#1A1A1A] text-[#1A1A1A]">
                  {currentQuestion.category}
                </span>

                <span className="text-xs font-extrabold text-[#2563EB] tabular-nums">
                  {currentQIndex + 1} / {SURVEY_QUESTIONS.length}
                </span>
              </div>

              <div className="w-full h-2.5 bg-[#E6E2D8] rounded-full overflow-hidden border border-[#1A1A1A]/20">
                <div
                  className="h-full bg-[#2563EB] rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${((currentQIndex + 1) / SURVEY_QUESTIONS.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div key={currentQuestion.id} className="flex-1 flex flex-col justify-center mt-2 animate-fade-up">
              <div className="mb-6">
                <span className="inline-block text-sm font-black text-[#2563EB] mb-1.5">
                  Q{currentQuestion.id}.
                </span>
                <h2 className="text-[21px] leading-[1.4] font-extrabold text-[#1A1A1A] tracking-tight break-keep">
                  {currentQuestion.question}
                </h2>
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOptionIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(option, idx)}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-150 flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#D9F99D] border-[#1A1A1A] shadow-none translate-x-[2px] translate-y-[2px]'
                          : 'bg-white border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] hover:bg-[#FAF9F5] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full border-2 border-[#1A1A1A] text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected ? 'bg-[#2563EB] text-white' : 'bg-[#FAF9F5] text-[#1A1A1A]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-[14.5px] font-bold text-[#1A1A1A] leading-snug break-keep">
                          {option.label}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-center text-[11px] font-semibold text-[#888888] mt-6">
              정답은 없어요! 평소 공부할 때 가장 먼저 떠오르는 선택지를 골라 주세요.
            </p>
          </div>
        )}

        {/* ================================================================
            SCREEN 3: 학습 성향 데이터 분석 중 화면 (LOADING PAGE)
           ================================================================ */}
        {screen === 'loading' && (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 animate-fade-up">
            <div className="w-32 h-32 mb-6 relative flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full bg-[#D9F99D]/55 animate-ping"
                style={{ animationDuration: '2.2s' }}
              />
              <div className="relative w-28 h-28 bg-white border-2 border-[#1A1A1A] rounded-3xl shadow-[4px_4px_0px_#1A1A1A] flex items-center justify-center animate-float">
                <Sparkles className="w-12 h-12 text-[#2563EB]" strokeWidth={2.2} />
              </div>
            </div>

            <p className="text-xs font-extrabold text-[#2563EB] tracking-widest uppercase mb-2">
              STUDY DATA ANALYSIS
            </p>
            <h2 className="text-xl font-black text-[#1A1A1A] text-center mb-6">
              {userName.trim()}님의 학습 성향을
              <br />
              분석하고 있어요
            </h2>

            <div className="w-full bg-white border-2 border-[#1A1A1A] rounded-2xl p-4 shadow-[3px_3px_0px_#1A1A1A] space-y-3 mb-6">
              {[
                `${userName.trim()}님의 8문항 학습 성향 데이터를 정리하고 있어요...`,
                '정보 선호 스타일(VARK 기반)과 메타인지 지표를 계산 중이에요...',
                `${userName.trim()}님만의 학습 캐릭터와 전략을 완성했어요!`,
              ].map((msg, idx) => {
                const isDone = loadingStep > idx;
                const isCurrent = loadingStep === idx;
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 text-[13px] font-bold transition-opacity duration-300 ${
                      isDone || isCurrent ? 'opacity-100 text-[#1A1A1A]' : 'opacity-35 text-[#777777]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" strokeWidth={2.5} />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 text-[#2563EB] animate-spin shrink-0 mt-0.5" strokeWidth={2.5} />
                    ) : (
                      <div className="w-4 h-4 rounded-full border-2 border-[#CCCCCC] shrink-0 mt-0.5" />
                    )}
                    <span className="leading-snug break-keep">{msg}</span>
                  </div>
                );
              })}
            </div>

            <div className="w-full h-3 bg-[#E6E2D8] rounded-full overflow-hidden border border-[#1A1A1A]">
              <div
                className="h-full bg-[#2563EB] transition-all duration-700 ease-out"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* ================================================================
            SCREEN 4: 분석 결과 화면 (RESULT PAGE)
           ================================================================ */}
        {screen === 'result' && resultData && (
          <div className="flex-1 flex flex-col px-4 pt-5 pb-10 animate-fade-up">
            <div className="study-grid-bg border-2 border-[#1A1A1A] rounded-[24px] p-4 shadow-[5px_5px_0px_#1A1A1A] overflow-hidden">
              {/* 상단 워터마크 */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-dashed border-[#1A1A1A]/25">
                <span className="text-[11px] font-extrabold text-[#1A1A1A] tracking-tight">
                  2026 경뫼제 | 교육탐구실천
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#1A1A1A] text-[#FAF9F5]">
                  MY STUDY DNA
                </span>
              </div>

              {/* 캐릭터 헤더 파스텔 카드 */}
              <div
                className="rounded-2xl border-2 border-[#1A1A1A] p-4 text-center relative mb-4"
                style={{ backgroundColor: resultData.profile.pastelBg }}
              >
                <span className="inline-block text-[10px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-white border border-[#1A1A1A] text-[#1A1A1A] mb-2">
                  {resultData.profile.englishTag}
                </span>

                <div className="my-1">
                  <CharacterSVG type={resultData.profile.id} svgRef={characterSvgRef} />
                </div>

                <h2 className="text-[26px] font-black text-[#1A1A1A] tracking-tight leading-tight mt-1">
                  {resultData.profile.name}
                </h2>
                <p className="text-[13px] font-bold text-[#1A1A1A]/80 mt-1 break-keep">
                  “{resultData.profile.catchphrase}”
                </p>

                <div className="mt-3 inline-block bg-white/95 border border-[#1A1A1A] rounded-full px-3.5 py-1 text-xs font-extrabold text-[#2563EB]">
                  {resultData.userName}님을 위한 맞춤 학습 전략
                </div>
              </div>

              {/* 4축 학습 성향 지표 그래프 */}
              <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl p-3.5 mb-3.5">
                <p className="text-xs font-extrabold text-[#1A1A1A] mb-2.5 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                  <span>{resultData.userName}님의 학습 성향 지표</span>
                </p>
                <div className="space-y-2">
                  {[
                    { label: '시각·미디어 활용', val: resultData.dimensionScores.visualMedia, color: '#F87171' },
                    { label: '디지털·에듀테크', val: resultData.dimensionScores.edutech, color: '#A855F7' },
                    { label: '인출·메타인지', val: resultData.dimensionScores.metacognition, color: '#14B8A6' },
                    { label: '계획·딥워크', val: resultData.dimensionScores.routine, color: '#2563EB' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-[11.5px]">
                      <span className="w-24 font-bold text-[#444444] shrink-0">{item.label}</span>
                      <div className="flex-1 h-2.5 bg-[#F3F4F6] rounded-full overflow-hidden border border-[#1A1A1A]/15">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${item.val}%`, backgroundColor: item.color }}
                        />
                      </div>
                      <span className="w-8 text-right font-extrabold text-[#1A1A1A] tabular-nums">
                        {item.val}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 맞춤 학습 전략 코멘트 */}
              <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl p-3.5 mb-3.5">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="w-4 h-4 text-[#2563EB]" strokeWidth={2.5} />
                  <h3 className="text-xs font-extrabold text-[#1A1A1A]">
                    맞춤 학습 전략 코멘트
                  </h3>
                </div>
                <p className="text-[13px] font-medium text-[#222222] leading-[1.6] break-keep">
                  {resultData.analysisSummary}
                </p>
              </div>

              {/* 추천 학습법 TOP 3 */}
              <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl p-3.5 mb-3.5">
                <h3 className="text-xs font-extrabold text-[#1A1A1A] mb-2.5 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#2563EB]" strokeWidth={2.5} />
                  <span>바로 실천하는 추천 학습법 TOP 3</span>
                </h3>
                <div className="space-y-2.5">
                  {resultData.profile.topMethods.map((method, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#FAF9F5] border border-[#1A1A1A]/15"
                    >
                      <span className="text-[11px] font-black px-1.5 py-0.5 rounded-md bg-[#D9F99D] border border-[#1A1A1A] text-[#1A1A1A] shrink-0">
                        0{idx + 1}
                      </span>
                      <div>
                        <p className="text-[13px] font-extrabold text-[#1A1A1A] leading-snug">
                          {method.title}
                        </p>
                        <p className="text-[12px] font-medium text-[#555555] leading-snug mt-0.5 break-keep">
                          {method.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 찰떡궁합 공부 도구/에듀테크 추천 */}
              <div className="mb-4">
                <h3 className="text-xs font-extrabold text-[#1A1A1A] mb-2 flex items-center gap-1.5 px-1">
                  <Wrench className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={2.5} />
                  <span>찰떡궁합 공부 도구 & 에듀테크</span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {resultData.profile.tools.map((tool) => (
                    <span
                      key={tool}
                      className="text-[11.5px] font-bold px-2.5 py-1 rounded-full bg-white border border-[#1A1A1A] text-[#1A1A1A]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* 교육탐구실천 동아리의 교육학 팁 (포스트잇 스타일) */}
              <div className="relative bg-[#FEF08A] border-2 border-[#1A1A1A] rounded-xl p-3.5 mt-2">
                <div
                  className="absolute -top-2.5 right-6 w-14 h-4 bg-[#E9D5FF]/90 border border-[#1A1A1A]/30 rotate-2"
                  aria-hidden="true"
                />
                <div className="flex items-center gap-1.5 mb-1">
                  <Lightbulb className="w-4 h-4 text-[#1A1A1A]" strokeWidth={2.5} />
                  <span className="text-[11.5px] font-black text-[#1A1A1A]">
                    교육탐구실천의 교육학 팁 · {resultData.profile.pedagogyTip.theory}
                  </span>
                </div>
                <p className="text-[12px] font-semibold text-[#1A1A1A]/90 leading-relaxed break-keep">
                  {resultData.profile.pedagogyTip.content}
                </p>
              </div>
            </div>

            {/* 하단 액션 버튼 */}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleSaveImage}
                disabled={isSavingImage}
                className="w-full py-3.5 rounded-full bg-[#2563EB] text-white border-2 border-[#1A1A1A] font-extrabold text-[15px] shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center justify-center gap-2 transition hover:bg-[#1D4ED8]"
              >
                {isSavingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>고화질 카드 생성 중...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" strokeWidth={2.5} />
                    <span>결과 이미지 저장하기</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="w-full py-3.5 rounded-full bg-[#D9F99D] text-[#1A1A1A] border-2 border-[#1A1A1A] font-extrabold text-[15px] shadow-[3px_3px_0px_#1A1A1A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center justify-center gap-2 transition hover:bg-[#BEF264]"
              >
                <Share2 className="w-4 h-4" strokeWidth={2.5} />
                <span>공유하기</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="w-full py-3 rounded-full bg-white text-[#555555] border border-[#1A1A1A]/30 font-bold text-sm flex items-center justify-center gap-1.5 hover:text-[#1A1A1A] hover:border-[#1A1A1A] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>처음으로 돌아가기</span>
              </button>
            </div>
          </div>
        )}

        {/* ================================================================
            개인정보 수집·이용 동의 상세 모달
           ================================================================ */}
        {showPrivacyModal && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setShowPrivacyModal(false)}
          >
            <div
              className="w-full max-w-[380px] bg-[#FAF9F5] border-2 border-[#1A1A1A] rounded-2xl p-5 shadow-[6px_6px_0px_#1A1A1A] animate-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-dashed border-[#1A1A1A]/25">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-[#2563EB]" strokeWidth={2.5} />
                  <h3 className="text-base font-extrabold text-[#1A1A1A]">
                    개인정보 수집·이용 안내
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  className="p-1 rounded-full hover:bg-black/5"
                  aria-label="닫기"
                >
                  <X className="w-5 h-5 text-[#555555]" />
                </button>
              </div>

              <div className="space-y-3 text-[12.5px] text-[#333333] leading-relaxed max-h-[55vh] overflow-y-auto pr-1">
                <div className="bg-white p-3 rounded-xl border border-[#1A1A1A]/15">
                  <p className="font-extrabold text-[#1A1A1A] mb-0.5">1. 수집 항목</p>
                  <p>이름 또는 닉네임, 설문 응답 내역, 분석된 학습 유형</p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-[#1A1A1A]/15">
                  <p className="font-extrabold text-[#1A1A1A] mb-0.5">2. 수집 및 이용 목적</p>
                  <p>
                    2026 경뫼제 ‘교육탐구실천’ 부스 맞춤형 학습법 분석 제공 및 동아리 활동
                    통계(익명화) 활용
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-[#1A1A1A]/15">
                  <p className="font-extrabold text-[#1A1A1A] mb-0.5">3. 보유 및 이용 기간</p>
                  <p>
                    축제 종료 후 7일 이내(<strong>2026년 12월 31일</strong>) 이름 등 개인 식별
                    정보 즉시 파기 (통계용 비식별 데이터만 보관)
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-[#1A1A1A]/15">
                  <p className="font-extrabold text-[#1A1A1A] mb-0.5">4. 동의 거부 권리 안내</p>
                  <p>
                    개인정보 수집·이용 동의를 거부할 수 있으나, 거부 시 맞춤형 학습법 테스트 참여가
                    제한됩니다.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  className="flex-1 py-2.5 rounded-full bg-white border-2 border-[#1A1A1A] text-xs font-extrabold text-[#1A1A1A]"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAgreedPrivacy(true);
                    setShowPrivacyModal(false);
                  }}
                  className="flex-1 py-2.5 rounded-full bg-[#2563EB] border-2 border-[#1A1A1A] text-xs font-extrabold text-white shadow-[2px_2px_0px_#1A1A1A]"
                >
                  동의하고 닫기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            생성된 고화질 결과 이미지 미리보기 모달 (iOS Safari / 카카오톡 대응)
           ================================================================ */}
        {savedImagePreviewUrl && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setSavedImagePreviewUrl('')}
          >
            <div
              className="w-full max-w-[390px] max-h-[88vh] bg-[#FAF9F5] border-2 border-[#1A1A1A] rounded-2xl p-4 shadow-[6px_6px_0px_#1A1A1A] flex flex-col animate-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-dashed border-[#1A1A1A]/25">
                <span className="text-sm font-extrabold text-[#1A1A1A]">
                  결과 카드 이미지 (PNG)
                </span>
                <button
                  type="button"
                  onClick={() => setSavedImagePreviewUrl('')}
                  className="p-1 rounded-full hover:bg-black/5"
                  aria-label="닫기"
                >
                  <X className="w-5 h-5 text-[#555555]" />
                </button>
              </div>

              <p className="text-[11.5px] font-semibold text-[#555555] mb-2.5 text-center">
                모바일·인앱 브라우저에서는 아래 이미지를 <strong>길게 눌러 ‘사진에 저장’</strong>할 수도 있어요!
              </p>

              <div className="flex-1 overflow-y-auto rounded-xl border border-[#1A1A1A]/20 bg-white p-1">
                <img
                  src={savedImagePreviewUrl}
                  alt="나만의 학습법 결과 카드"
                  className="w-full h-auto rounded-lg block"
                />
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => triggerPngDownload(savedImagePreviewUrl)}
                  className="flex-1 py-2.5 rounded-full bg-[#2563EB] text-white border-2 border-[#1A1A1A] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-[2px_2px_0px_#1A1A1A]"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>PNG 다시 다운로드</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSavedImagePreviewUrl('')}
                  className="px-4 py-2.5 rounded-full bg-white text-[#1A1A1A] border-2 border-[#1A1A1A] text-xs font-extrabold"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 토스트 알림 */}
        {toastMessage && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-[380px] bg-[#1A1A1A] text-white text-xs font-bold px-4 py-3 rounded-full shadow-lg text-center animate-fade-up">
            {toastMessage}
          </div>
        )}
      </main>
    </div>
  );
}