import React from 'react';
import { Home, BookOpen, HelpCircle, Check, AlertTriangle } from 'lucide-react';

export default function BoothNavBar({
  activeView,
  progress,
  pendingNavigation,
  onNavigate,
  onConfirmNavigation,
  onCancelNavigation,
}) {
  const navItems = [
    {
      id: 'hub',
      label: '부스 홈',
      icon: Home,
      done: progress.allCompleted,
    },
    {
      id: 'study',
      label: '학습법 찾기',
      icon: BookOpen,
      done: progress.studyCompleted,
    },
    {
      id: 'quiz',
      label: '모의수업 퀴즈',
      icon: HelpCircle,
      done: progress.quizCompleted,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b-2 border-zinc-900 bg-[#fffefb]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-md items-center justify-between gap-1.5 px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-xs tracking-tight transition-all ${
                  isActive
                    ? 'border-zinc-900 bg-zinc-900 font-bold text-white shadow-hard-sm'
                    : 'border-zinc-900/20 bg-white font-semibold text-zinc-700 hover:border-zinc-900 hover:bg-zinc-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.done && (
                  <span
                    aria-label="완료"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-zinc-900 ${
                      isActive
                        ? 'bg-[#bef264] text-zinc-900'
                        : 'bg-[#fef08a] text-zinc-900'
                    }`}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {pendingNavigation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-[2px]">
          <div className="animate-pop-in w-full max-w-sm rounded-2xl border-2 border-zinc-900 bg-[#fffefb] p-5 shadow-hard">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-zinc-900 bg-[#fef08a]">
                <AlertTriangle className="h-5 w-5 text-zinc-900" />
              </div>
              <h3 className="text-base font-bold tracking-tight text-zinc-900">
                {pendingNavigation.title}
              </h3>
            </div>
            <p className="mb-5 text-sm font-normal leading-relaxed text-zinc-600">
              {pendingNavigation.description}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCancelNavigation}
                className="rounded-xl border-2 border-zinc-900 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition active:translate-y-0.5"
              >
                계속 진행하기
              </button>
              <button
                type="button"
                onClick={onConfirmNavigation}
                className="rounded-xl border-2 border-zinc-900 bg-[#2563eb] px-4 py-2.5 text-sm font-bold text-white shadow-hard-sm transition active:translate-y-0.5 active:shadow-none"
              >
                이동하기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}