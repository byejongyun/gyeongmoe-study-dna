// api/results.js
const ALLOWED_TYPES = new Set([
  'media_surfer',
  'edutech_navigator',
  'handwriting_architect',
  'blank_recall_alchemist',
  'deepwork_strategist',
  'hybrid_explorer',
]);

// 동일 IP 3초 이내 연속 도배 제출 방지
const recentSubmissions = new Map();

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

  // 1. GET 요청: 누적 참여자 수만 조회
  if (req.method === 'GET') {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/get_participant_count`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });
      if (!response.ok) throw new Error('RPC failed');
      const count = await response.json();
      return res.status(200).json({ count: Number(count) || 0 });
    } catch {
      return res.status(500).json({ error: 'Failed to fetch count' });
    }
  }

  // 2. POST 요청: 입력값 검증 후 DB 저장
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

    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const now = Date.now();
    if (now - (recentSubmissions.get(ip) || 0) < 3000) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    recentSubmissions.set(ip, now);

    let body = req.body || {};
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON' });
      }
    }

    const { user_name, agreed_privacy, answers, character_type } = body;
    const summaryText = body.analysis_summary ?? body.ai_summary ?? '';

    const cleanName = typeof user_name === 'string'
      ? user_name.replace(/[\u0000-\u001F\u007F]/g, '').trim()
      : '';

    if (cleanName.length < 1 || cleanName.length > 20) {
      return res.status(400).json({ error: 'Invalid name' });
    }
    if (agreed_privacy !== true) {
      return res.status(400).json({ error: 'Privacy agreement required' });
    }
    if (!ALLOWED_TYPES.has(character_type)) {
      return res.status(400).json({ error: 'Invalid character type' });
    }
    if (!answers || typeof answers !== 'object' || JSON.stringify(answers).length > 2000) {
      return res.status(400).json({ error: 'Invalid answers' });
    }

    const safeSummary = typeof summaryText === 'string' ? summaryText.slice(0, 1000) : '';

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/study_results`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          user_name: cleanName,
          agreed_privacy: true,
          answers,
          character_type,
          analysis_summary: safeSummary,
        }),
      });

      if (!response.ok) {
        return res.status(400).json({ error: 'Database rejected insert' });
      }
      return res.status(201).json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Failed to save result' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}