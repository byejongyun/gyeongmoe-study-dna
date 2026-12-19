// api/quiz-results.js
const ALLOWED_TOPIC_IDS = new Set([
  'topic_1',
  'topic_2',
  'topic_3',
  'topic_4',
  'topic_5',
  'topic_6',
  'topic_7',
  'topic_8',
  'topic_9',
]);

// 동일 IP 2초 이내 중복 제출 방지
const recentQuizSubmissions = new Map();

function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(503).json({ error: 'Database not configured' });
  }

  // 새 Publishable 키(sb_publishable_...)와 기존 Legacy 키(eyJ...) 모두 호환
  const headers = {
    apikey: supabaseKey,
    'Content-Type': 'application/json',
  };
  if (supabaseKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${supabaseKey}`;
  }

  // 1. GET 요청: 누적 퀴즈 참여 횟수 조회 (조회 전용, 중복 증가 없음)
  if (req.method === 'GET') {
    try {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/get_quiz_participant_count`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({}),
        }
      );
      if (!response.ok) throw new Error('Quiz count RPC failed');
      const count = await response.json();
      return res.status(200).json({ count: Number(count) || 0 });
    } catch {
      return res.status(500).json({ error: 'Failed to fetch quiz count' });
    }
  }

  // 2. POST 요청: 퀴즈 익명 참여 기록 저장
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return res.status(403).json({ error: 'Forbidden origin' });
        }
      } catch {
        return res.status(403).json({ error: 'Invalid origin' });
      }
    }

    const ip =
      (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const now = Date.now();
    if (now - (recentQuizSubmissions.get(ip) || 0) < 2000) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    recentQuizSubmissions.set(ip, now);

    let body = req.body || {};
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON' });
      }
    }

    const topicId = sanitizeText(body.topic_id, 20);
    const topicTitle = sanitizeText(body.topic_title, 80);
    const creatorName = sanitizeText(body.creator_name, 20);
    const score = Number(body.score);
    const totalQuestions = Number(body.total_questions);

    if (!ALLOWED_TOPIC_IDS.has(topicId)) {
      return res.status(400).json({ error: 'Invalid topic_id' });
    }
    if (topicTitle.length < 1 || creatorName.length < 1) {
      return res.status(400).json({ error: 'Invalid topic metadata' });
    }
    if (
      !Number.isInteger(totalQuestions) ||
      totalQuestions < 1 ||
      totalQuestions > 50 ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > totalQuestions
    ) {
      return res.status(400).json({ error: 'Invalid score range' });
    }

    const accuracy = Math.round((score / totalQuestions) * 100);
    const rawSummary = Array.isArray(body.answers_summary)
      ? body.answers_summary.slice(0, 50)
      : [];

    const safeSummary = rawSummary.map((item, idx) => ({
      q: typeof item?.questionId === 'string' ? item.questionId.slice(0, 30) : `q_${idx + 1}`,
      ok: Boolean(item?.isCorrect),
    }));

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/quiz_results`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          topic_id: topicId,
          topic_title: topicTitle,
          creator_name: creatorName,
          score,
          total_questions: totalQuestions,
          accuracy,
          answers_summary: safeSummary,
        }),
      });

      if (!response.ok) {
        return res.status(400).json({ error: 'Database rejected insert' });
      }
      return res.status(201).json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Failed to save quiz result' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}