async function request(accessToken, url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Não foi possível acessar as questões.');
  return body;
}

export function listQuestions(accessToken, filters = {}) {
  const params = new URLSearchParams({
    pageSize: String(filters.pageSize || 50),
    offset: String(filters.offset || 0),
    search: filters.search || '',
    subjectId: filters.subjectId || 'all',
    difficulty: filters.difficulty || 'all',
    status: filters.status || 'all'
  });
  return request(accessToken, `/api/questions?${params}`);
}

export function getQuestionStats(accessToken) {
  return request(accessToken, '/api/questions?stats=1');
}

export async function getRandomQuestions(accessToken, filters = {}) {
  const params = new URLSearchParams({
    random: '1',
    count: String(filters.count || 10),
    subjectId: filters.subjectId || 'all',
    difficulty: filters.difficulty || 'all',
    status: filters.status || 'all'
  });
  const result = await request(accessToken, `/api/questions?${params}`);
  return result.questions;
}

export function createQuestion(accessToken, question) {
  return request(accessToken, '/api/questions', { method: 'POST', body: JSON.stringify({ question }) });
}

export function updateQuestion(accessToken, question) {
  return request(accessToken, '/api/questions', { method: 'PUT', body: JSON.stringify({ question }) });
}

export function deleteQuestion(accessToken, id) {
  return request(accessToken, `/api/questions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function recordQuestionAttempt(accessToken, questionId, selectedAnswer) {
  return request(accessToken, '/api/questions', {
    method: 'POST',
    body: JSON.stringify({ action: 'attempt', questionId, selectedAnswer, attemptId: crypto.randomUUID() })
  });
}

export async function importQuestions(accessToken, questions, onProgress = () => {}) {
  const batchSize = 250;
  for (let index = 0; index < questions.length; index += batchSize) {
    const batch = questions.slice(index, index + batchSize);
    await request(accessToken, '/api/questions', {
      method: 'POST',
      body: JSON.stringify({ questions: batch })
    });
    onProgress(Math.min(index + batch.length, questions.length), questions.length);
  }
}

export function deleteAllQuestions(accessToken) {
  return request(accessToken, '/api/questions?all=1', { method: 'DELETE' });
}
