/**
 * ============================================================================
 * 2026 경뫼제 × 교육탐구실천 | 모의수업 퀴즈 주제 데이터 (총 9개 슬롯)
 * ============================================================================
 * [지원 문항 유형(type)]
 * - 'ox'           : O / X 선택형 (correctAnswer: 'O' 또는 'X')
 * - 'choice'       : N지선다 객관식 (options: string[] 가변 개수, correctIndex: 0부터 시작)
 * - 'short_answer' : 단답형·짧은 서술형 (displayAnswer: 표기용 정답, acceptedAnswers: 인정 정답 배열)
 *
 * [선택 필드 (모든 문항 유형에 자유롭게 추가 가능)]
 * - caseText       : 제시 사례·지문 박스 (없으면 생략)
 * - imageUrl       : '/quiz-images/파일명.png' 형태 (없으면 이미지 영역 완전 숨김)
 * - imageAlt       : 이미지 대체 텍스트
 * - placeholder    : 단답형 입력창 안내 문구
 * ============================================================================
 */

export const QUIZ_TOPICS = [
  // ==========================================================================
  // [주제 1] 활성 — 이승훈 (총 3문항)
  // ==========================================================================
  {
    id: 'topic_1',
    slotNumber: 1,
    isActive: true,
    title: '역사 교과서 제도의 이해',
    shortTitle: '역사 교과서 제도',
    creator: '이승훈',
    subjectTag: '역사 · 교육정책',
    accentColor: 'blue',
    summary:
      '역사 교과서의 국정화와 검정제가 어떻게 다른지, 각 제도의 특징과 쟁점을 짚어 보는 모의수업 퀴즈입니다.',
    questions: [
      {
        id: 't1_q1',
        type: 'ox',
        question:
          '검정제는 민간 출판사나 교육 전문가가 교과서를 집필하고, 국가가 정한 교육과정과 심사 기준에 따라 검정하는 제도이다.',
        correctAnswer: 'O',
        explanation:
          '검정제는 민간 출판사·전문가가 교과서를 집필하되, 국가가 정한 교육과정과 심사 기준을 통과한 도서만 사용하도록 승인하는 제도입니다.',
      },
      {
        id: 't1_q2',
        type: 'choice',
        question:
          '"국가가 직접 역사 교과서를 발행하고, 전국의 모든 학교가 해당 교과서를 의무적으로 사용하도록 한다." 이 문장 설명에 해당하는 제도는?',
        options: ['국정화', '검정제'],
        correctIndex: 0,
        explanation:
          '국가가 직접 단일 교과서를 발행해 전국 학교에서 의무적으로 사용하도록 하는 방식은 국정제(국정화)에 해당합니다.',
      },
      {
        id: 't1_q3',
        type: 'choice',
        question:
          '다음 중 역사 교과서 국정화와 검정제의 문제점에 대한 설명으로 가장 적절하지 않은 것은?',
        options: [
          '국정화는 국가가 교과서를 관리하므로 집권 세력의 입장에 따라 역사가 왜곡될 가능성이 있다.',
          '검정제는 민간에서 교과서를 제작하기 때문에 출판사 간 경쟁이나 이념 대립이 발생할 수 있다.',
          '국정화는 국제적으로 널리 사용되는 방식이며 OECD 선진국 대부분이 채택하고 있다.',
          '검정제는 국가의 검정 심사 과정에서 오류나 편향된 역사 서술을 충분히 걸러내지 못할 가능성이 있다.',
        ],
        correctIndex: 2,
        explanation:
          'OECD 주요 선진국 대다수는 역사 해석의 다양성과 학문의 자율성을 존중하기 위해 검정제나 자유발행제를 채택하고 있으며, 국정제는 국제적으로 소수 국가에서만 사용됩니다.',
      },
    ],
  },

  // ==========================================================================
  // [주제 2] 활성 — 장승민 (총 9문항)
  // ==========================================================================
  {
    id: 'topic_2',
    slotNumber: 2,
    isActive: true,
    title: '사회·문화 현상을 바라보는 관점',
    shortTitle: '사회·문화의 관점',
    creator: '장승민',
    subjectTag: '사회·문화',
    accentColor: 'lime',
    summary:
      '기능론, 갈등론, 상징적 상호작용론의 핵심 관점을 일상 사례와 개념 문제로 익히는 모의수업 퀴즈입니다.',
    questions: [
      {
        id: 't2_q1',
        type: 'ox',
        question:
          '기능론에서는 사회의 각 부분과 제도가 유기적으로 연결되어 상호 의존하며, 사회 전체의 균형과 통합을 유지하는 방향으로 작동한다고 본다.',
        correctAnswer: 'O',
        explanation:
          '기능론은 사회를 살아 있는 유기체에 비유하며, 각 제도가 맡은 기능을 수행함으로써 사회 전체의 안정과 통합을 유지한다고 봅니다.',
      },
      {
        id: 't2_q2',
        type: 'ox',
        question:
          '갈등론은 법과 사회 규범을 모든 사회 구성원의 자발적 합의와 보편적 가치에 기초한 공통 이익의 산물로 파악한다.',
        correctAnswer: 'X',
        explanation:
          '법과 규범을 구성원의 합의와 공통 이익의 산물로 보는 것은 기능론입니다. 갈등론은 법과 규범이 지배 집단의 기득권과 이익을 유지하는 수단으로 작용할 수 있다고 봅니다.',
      },
      {
        id: 't2_q3',
        type: 'ox',
        question:
          '상징적 상호작용론은 거시적인 사회 구조나 제도적 강제보다, 행위자가 일상 속에서 언어·표정·몸짓 등의 상징을 매개로 주고받으며 부여하는 주관적 의미 해석에 주목한다.',
        correctAnswer: 'O',
        explanation:
          '상징적 상호작용론은 대표적인 미시적 관점으로, 개인이 일상적 상호작용 속에서 상징을 매개로 상황을 해석하고 의미를 구성하는 과정에 초점을 맞춥니다.',
      },
      {
        id: 't2_q4',
        type: 'choice',
        question:
          "다음 중 기능론의 관점에서 '가족'의 역할을 설명한 것으로 가장 적절한 것은?",
        options: [
          '가족은 권력 관계 속에서 구성원 간 이해관계가 충돌하고 대립하는 공간이다.',
          '가족은 부모의 사회·경제적 지위와 자원을 자녀에게 전수하여 불평등을 재생산한다.',
          '가족은 자녀에게 사회의 기본 규범을 내면화시키고 정서적 안정을 제공하여 사회 존속에 기여한다.',
          '가족 구성원은 일상 대화에서 사용하는 호칭과 표현을 통해 서로의 역할과 관계의 의미를 새롭게 구성한다.',
        ],
        correctIndex: 2,
        explanation:
          '기능론은 가족이 자녀의 사회화(규범 내면화)와 정서적 안정을 담당해 사회 존속에 기여하는 순기능에 주목합니다. (①·②는 갈등론, ④는 상징적 상호작용론의 해석입니다.)',
      },
      {
        id: 't2_q5',
        type: 'choice',
        question:
          "다음 중 갈등론의 관점에서 '학교 규칙의 제정과 운영'을 해석한 것으로 가장 적절한 것은?",
        options: [
          '학교 규칙은 학습 분위기를 조성하고 구성원 간의 질서를 유지하기 위한 합의된 기준이다.',
          '학교 규칙은 기득권을 가진 집단이 자신의 이익과 통제력을 유지하는 데 유리한 방식으로 설정될 수 있다.',
          '학교 규칙은 학생과 교사가 대화를 나누며 그 규칙에 어떤 의미를 부여하느냐에 따라 다르게 받아들여진다.',
          '학교 규칙을 준수하는 태도는 공동체 생활에 필요한 규범을 익히게 하는 순기능을 수행한다.',
        ],
        correctIndex: 1,
        explanation:
          '갈등론은 규칙과 제도가 중립적 합의가 아니라 권력을 가진 집단의 통제와 이익 유지에 유리하게 작동할 수 있다고 봅니다. (①·④는 기능론, ③은 상징적 상호작용론입니다.)',
      },
      {
        id: 't2_q6',
        type: 'choice',
        question: '다음 사례를 가장 잘 설명하는 사회·문화적 관점은?',
        caseText:
          "같은 '지각'이라도 늦잠 때문에 늦었을 때와 폭설로 대중교통이 지연되어 늦었을 때, 당사자가 느끼는 부담감과 주변에서 건네는 말의 의미가 다르게 나타난다.",
        options: [
          '기능론',
          '갈등론',
          '상징적 상호작용론',
          '어느 관점에도 해당하지 않음',
        ],
        correctIndex: 2,
        explanation:
          '같은 행동이라도 놓인 상황과 맥락에 따라 행위자와 주변인이 부여하는 주관적 의미가 달라진다는 점에서 상징적 상호작용론에 해당합니다.',
      },
      {
        id: 't2_q7',
        type: 'short_answer',
        question:
          '"같은 구호라도 친구들과 함께 외치며 눈빛과 분위기를 나누는 과정에서 서로에게 특별한 소속감과 의미로 새롭게 만들어지는 거야." — 이 발언에 해당하는 관점은?',
        displayAnswer: '상징적 상호 작용론',
        acceptedAnswers: [
          '상징적 상호 작용론',
          '상징적 상호작용론',
          '상징적상호작용론',
        ],
        placeholder: '관점 이름을 입력해 주세요 (띄어쓰기 무관)',
        explanation:
          '구호·눈빛·분위기 같은 상징을 주고받으며 구성원들이 주관적인 소속감과 의미를 새롭게 만들어 가는 과정이므로 상징적 상호작용론입니다.',
      },
      {
        id: 't2_q8',
        type: 'short_answer',
        question:
          '"AI 기술은 행정과 교육, 산업 현장의 효율성을 높이고 사회 전체의 편의와 안정적 발전을 이끄는 데 도움을 줄 수 있어." — 이 발언에 해당하는 관점은?',
        displayAnswer: '기능론',
        acceptedAnswers: ['기능론', '기능주의', '구조기능론'],
        placeholder: '관점 이름을 입력해 주세요',
        explanation:
          '새로운 기술이 사회 각 분야의 효율성을 높이고 전체의 안정과 발전에 기여하는 순기능에 주목하고 있으므로 기능론입니다.',
      },
      {
        id: 't2_q9',
        type: 'short_answer',
        question:
          '"대중매체는 단순히 사실을 전달하기보다, 특정 권력이나 자본 집단에 유리한 방식으로 사안을 부각하며 기존 질서를 유지·강화하는 수단이 되기도 해." — 이 발언에 해당하는 관점은?',
        displayAnswer: '갈등론',
        acceptedAnswers: ['갈등론', '갈등주의'],
        placeholder: '관점 이름을 입력해 주세요',
        explanation:
          '대중매체가 권력·자본을 가진 지배 집단의 이익을 대변하고 기존 질서를 강화하는 수단으로 작용한다고 보므로 갈등론입니다.',
      },
    ],
  },

  // ==========================================================================
  // [주제 3 ~ 9] 추후 추가 예정 7개 슬롯
  // * 활성화 방법: isActive를 true로 변경하고 title, creator, questions 입력
  // ==========================================================================
  {
    id: 'topic_3',
    slotNumber: 3,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #03',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_4',
    slotNumber: 4,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #04',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_5',
    slotNumber: 5,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #05',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_6',
    slotNumber: 6,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #06',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_7',
    slotNumber: 7,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #07',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_8',
    slotNumber: 8,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #08',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
  {
    id: 'topic_9',
    slotNumber: 9,
    isActive: false,
    title: '주제 공개 예정',
    shortTitle: '모의수업 #09',
    creator: '교탐실 동아리원',
    subjectTag: '준비 중',
    accentColor: 'yellow',
    summary: '곧 공개될 교탐실 동아리원의 모의수업 퀴즈입니다.',
    questions: [],
  },
];

export function getActiveQuizTopics() {
  return QUIZ_TOPICS.filter(
    (topic) => topic.isActive && Array.isArray(topic.questions) && topic.questions.length > 0
  );
}

export function getQuizTopicById(topicId) {
  return QUIZ_TOPICS.find((topic) => topic.id === topicId) || null;
}