/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 통합 허브·코너 전환 및 상태 동기화 훅
 * ============================================================================
 * - 허브(hub) ↔ 나만의 학습법 찾기(study) ↔ 모의수업 퀴즈(quiz) 상시 전환
 * - 기존 96KB StudyDnaApp 코드를 수정하지 않고 완료 상태 자동 동기화
 * - 진행 중 이탈 방지 확인 상태(pendingNavigation) 및 공용 기기 초기화 제공
 * ============================================================================
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  loadBoothState,
  getBoothProgressSummary,
  resetBoothLocalRecords,
  fetchHubParticipantCount,
  fetchQuizParticipantCount,
} from '../utils/boothStorage';

export function useBoothNavigation() {
  const [activeView, setActiveView] = useState('hub'); // 'hub' | 'study' | 'quiz'
  const [boothState, setBoothState] = useState(() => loadBoothState());

  // 누적 참여자 수 (기존 Supabase study_results + 신규 quiz_results)
  const [studyParticipantCount, setStudyParticipantCount] = useState(null);
  const [quizParticipantCount, setQuizParticipantCount] = useState(0);

  // 진행 중 오터치 이탈 방지용 플래그
  const [isQuizBusy, setIsQuizBusy] = useState(false);
  const [isStudyDirty, setIsStudyDirty] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);

  // 기존 StudyDnaApp 및 퀴즈 코너를 안전하게 초기화(리마운트)하기 위한 키 카운터
  const [studyResetNonce, setStudyResetNonce] = useState(0);
  const [quizResetNonce, setQuizResetNonce] = useState(0);

  const progress = useMemo(
    () => getBoothProgressSummary(boothState),
    [boothState]
  );

  // 로컬 저장소와 최신 상태 동기화
  const refreshBoothState = useCallback(() => {
    const latest = loadBoothState();
    setBoothState((prev) => {
      const prevJson = JSON.stringify(prev);
      const nextJson = JSON.stringify(latest);
      return prevJson === nextJson ? prev : latest;
    });
    return latest;
  }, []);

  // 허브 진입 시 1회 및 코너 전환 시 누적 참여자 수 조회 (GET 조회 전용, 중복 증가 없음)
  const refreshParticipantCounts = useCallback(async () => {
    const [studyCount, quizCount] = await Promise.all([
      fetchHubParticipantCount(),
      fetchQuizParticipantCount(),
    ]);
    if (studyCount !== null) {
      setStudyParticipantCount(studyCount);
    }
    if (typeof quizCount === 'number') {
      setQuizParticipantCount(quizCount);
    }
  }, []);

  useEffect(() => {
    refreshParticipantCounts();
  }, [refreshParticipantCounts]);

  // 기존 StudyDnaApp이 검사를 마치고 localStorage에 결과를 기록하면 자동으로 감지
  useEffect(() => {
    if (activeView !== 'study') return undefined;

    const timerId = setInterval(() => {
      const latest = loadBoothState();
      if (latest.study?.completed) {
        setBoothState((prev) => {
          if (
            prev.study?.completed &&
            prev.study?.completedAt === latest.study?.completedAt
          ) {
            return prev;
          }
          return latest;
        });
        setIsStudyDirty(false);
      }
    }, 1200);

    return () => clearInterval(timerId);
  }, [activeView]);

  // 다른 탭에서 기록이 변경되었을 때도 동기화
  useEffect(() => {
    const handleStorage = () => {
      refreshBoothState();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshBoothState]);

  // 실제 화면 전환 실행
  const commitNavigation = useCallback(
    (targetView) => {
      setPendingNavigation(null);
      setIsQuizBusy(false);
      setIsStudyDirty(false);
      setActiveView(targetView);
      refreshBoothState();

      if (targetView === 'hub') {
        refreshParticipantCounts();
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [refreshBoothState, refreshParticipantCounts]
  );

  // 상단 내비게이션 또는 전환 버튼 클릭 시 호출 (진행 중이면 확인 모달 요청)
  const requestNavigation = useCallback(
    (targetView, options = {}) => {
      const { force = false } = options;
      if (targetView === activeView) return;

      const shouldWarnQuiz =
        !force && activeView === 'quiz' && isQuizBusy;
      const shouldWarnStudy =
        !force &&
        activeView === 'study' &&
        isStudyDirty &&
        !progress.studyCompleted;

      if (shouldWarnQuiz) {
        setPendingNavigation({
          targetView,
          title: '진행 중인 퀴즈에서 나갈까요?',
          description:
            '지금 다른 코너로 이동하면 현재 풀고 있는 퀴즈 응답이 초기화됩니다.',
        });
        return;
      }

      if (shouldWarnStudy) {
        setPendingNavigation({
          targetView,
          title: '학습법 검사를 중단하고 이동할까요?',
          description:
            '아직 검사가 완료되지 않았어요. 이동하면 현재 입력 중인 내용이 초기화될 수 있습니다.',
        });
        return;
      }

      commitNavigation(targetView);
    },
    [
      activeView,
      isQuizBusy,
      isStudyDirty,
      progress.studyCompleted,
      commitNavigation,
    ]
  );

  const confirmPendingNavigation = useCallback(() => {
    if (!pendingNavigation) return;
    commitNavigation(pendingNavigation.targetView);
  }, [pendingNavigation, commitNavigation]);

  const cancelPendingNavigation = useCallback(() => {
    setPendingNavigation(null);
  }, []);

  // 학습법 코너 내에서 사용자가 클릭·입력을 시작했음을 기록(시작 화면 즉시 이동 시 불필요한 경고 방지)
  const markStudyInteracted = useCallback(() => {
    if (!progress.studyCompleted) {
      setIsStudyDirty(true);
    }
  }, [progress.studyCompleted]);

  // 퀴즈 완료 시 통합 상태 및 누적 통계 갱신
  const handleQuizCompleted = useCallback(
    (nextBoothState) => {
      if (nextBoothState) {
        setBoothState(nextBoothState);
      } else {
        refreshBoothState();
      }
      setIsQuizBusy(false);
      refreshParticipantCounts();
    },
    [refreshBoothState, refreshParticipantCounts]
  );

  // 공용 태블릿 재체험 및 방문객 재도전용 로컬 기록 전체 초기화
  const handleResetAllRecords = useCallback(() => {
    const emptyState = resetBoothLocalRecords();
    setBoothState(emptyState);
    setPendingNavigation(null);
    setIsQuizBusy(false);
    setIsStudyDirty(false);
    setStudyResetNonce((n) => n + 1);
    setQuizResetNonce((n) => n + 1);
    setActiveView('hub');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    activeView,
    boothState,
    progress,
    studyParticipantCount,
    quizParticipantCount,
    pendingNavigation,
    studyResetNonce,
    quizResetNonce,
    setIsQuizBusy,
    markStudyInteracted,
    requestNavigation,
    confirmPendingNavigation,
    cancelPendingNavigation,
    handleQuizCompleted,
    handleResetAllRecords,
    refreshBoothState,
  };
}