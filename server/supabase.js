import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;

export async function requireUser(req) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase server environment variables are not configured.');
  }
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;

  const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return null;

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  return { user: data.user, client };
}

export function mapQuestion(row) {
  return {
    id: row.id,
    subjectId: row.subject_id,
    type: row.type,
    statement: row.statement,
    alternatives: row.alternatives || [],
    correctAnswer: row.correct_answer,
    explanation: row.explanation || '',
    source: row.source || '',
    difficulty: row.difficulty || 'medium',
    createdAt: row.created_at,
    attemptCount: row.attempt_count || 0,
    correctCount: row.correct_count || 0,
    lastAttempt: row.last_attempt_at ? {
      date: row.last_attempt_at,
      selectedAnswer: row.last_selected_answer,
      isCorrect: row.last_is_correct
    } : null
  };
}

export function questionToRow(question, userId) {
  return {
    user_id: userId,
    id: String(question.id || randomUUID()),
    subject_id: question.subjectId || null,
    type: question.type || 'multiple_choice',
    statement: String(question.statement || '').trim(),
    alternatives: Array.isArray(question.alternatives) ? question.alternatives : [],
    correct_answer: String(question.correctAnswer || ''),
    explanation: String(question.explanation || ''),
    source: String(question.source || ''),
    difficulty: question.difficulty || 'medium',
    created_at: question.createdAt || new Date().toISOString()
  };
}
