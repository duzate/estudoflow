import { randomUUID } from 'node:crypto';
import { mapQuestion, questionToRow, requireUser } from '../server/supabase.js';

const MAX_PAGE_SIZE = 100;
const MAX_IMPORT_BATCH = 250;
const QUESTION_COLUMNS = 'id,subject_id,type,statement,alternatives,correct_answer,explanation,source,difficulty,created_at,attempt_count,correct_count,last_is_correct,last_selected_answer,last_attempt_at';

function normalizeSearch(value) {
  return String(value || '').replace(/[%,_*()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST', 'PUT', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const auth = await requireUser(req);
    if (!auth) return res.status(401).json({ error: 'Authentication required' });
    const { user, client } = auth;

    if (req.method === 'GET' && req.query.stats === '1') {
      const [{ data: stats, error: statsError }, { data: missedRows, error: missedError }] = await Promise.all([
        client.rpc('get_question_bank_stats'),
        client.from('questions').select(QUESTION_COLUMNS)
          .eq('user_id', user.id).gt('attempt_count', 0).eq('last_is_correct', false)
          .order('last_attempt_at', { ascending: false }).limit(10)
      ]);
      if (statsError) throw statsError;
      if (missedError) throw missedError;
      return res.status(200).json({
        ...stats,
        accuracyPercent: stats.totalAttempts ? Math.round((stats.totalCorrect / stats.totalAttempts) * 100) : 0,
        missedQuestions: (missedRows || []).map(mapQuestion)
      });
    }

    if (req.method === 'GET' && req.query.random === '1') {
      const { data, error } = await client.rpc('random_user_questions', {
        p_subject_id: req.query.subjectId && req.query.subjectId !== 'all' ? req.query.subjectId : null,
        p_difficulty: req.query.difficulty && req.query.difficulty !== 'all' ? req.query.difficulty : null,
        p_filter: req.query.status || 'all',
        p_limit: Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.count) || 10))
      });
      if (error) throw error;
      return res.status(200).json({ questions: (data || []).map(mapQuestion) });
    }

    if (req.method === 'GET') {
      const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.pageSize) || 50));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      let query = client.from('questions').select(QUESTION_COLUMNS, { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (req.query.subjectId && req.query.subjectId !== 'all') query = query.eq('subject_id', req.query.subjectId);
      if (req.query.difficulty && req.query.difficulty !== 'all') query = query.eq('difficulty', req.query.difficulty);
      if (req.query.status === 'unsolved') query = query.eq('attempt_count', 0);
      if (req.query.status === 'solved') query = query.gt('attempt_count', 0);
      if (req.query.status === 'wrong') query = query.gt('attempt_count', 0).eq('last_is_correct', false);
      const term = normalizeSearch(req.query.search);
      if (term) query = query.or(`statement.ilike.%${term}%,source.ilike.%${term}%,explanation.ilike.%${term}%`);

      const { data, error, count } = await query;
      if (error) throw error;
      return res.status(200).json({
        questions: (data || []).map(mapQuestion),
        total: count || 0,
        offset,
        pageSize,
        hasMore: offset + (data?.length || 0) < (count || 0)
      });
    }

    if (req.method === 'POST' && req.body?.action === 'attempt') {
      const questionId = String(req.body.questionId || '');
      const selectedAnswer = String(req.body.selectedAnswer || '');
      if (!questionId || !selectedAnswer) return res.status(400).json({ error: 'Question and answer are required' });
      const { data: question, error: questionError } = await client.from('questions')
        .select('id,correct_answer').eq('user_id', user.id).eq('id', questionId).maybeSingle();
      if (questionError) throw questionError;
      if (!question) return res.status(404).json({ error: 'Question not found' });

      const { error } = await client.from('question_attempts').insert({
        id: req.body.attemptId || randomUUID(),
        user_id: user.id,
        question_id: questionId,
        selected_answer: selectedAnswer,
        is_correct: selectedAnswer === question.correct_answer,
        attempted_at: new Date().toISOString()
      });
      if (error) throw error;
      const { data: updated, error: updatedError } = await client.from('questions')
        .select(QUESTION_COLUMNS).eq('user_id', user.id).eq('id', questionId).single();
      if (updatedError) throw updatedError;
      return res.status(201).json({ question: mapQuestion(updated) });
    }

    if (req.method === 'POST') {
      const input = Array.isArray(req.body?.questions) ? req.body.questions : [req.body?.question];
      if (!input.length || input.length > MAX_IMPORT_BATCH || input.some((question) => !question?.statement?.trim() || !question.correctAnswer)) {
        return res.status(400).json({ error: `Send 1–${MAX_IMPORT_BATCH} valid questions per batch` });
      }
      const rows = input.map((question) => questionToRow(question, user.id));
      const { error } = await client.from('questions').upsert(rows, { onConflict: 'user_id,id' });
      if (error) throw error;
      return res.status(201).json({ imported: rows.length });
    }

    if (req.method === 'PUT') {
      const question = req.body?.question;
      if (!question?.id || !question.statement?.trim() || !question.correctAnswer) {
        return res.status(400).json({ error: 'A valid question is required' });
      }
      const row = questionToRow(question, user.id);
      delete row.user_id;
      const { data, error } = await client.from('questions').update(row)
        .eq('user_id', user.id).eq('id', String(question.id)).select(QUESTION_COLUMNS).single();
      if (error) throw error;
      return res.status(200).json({ question: mapQuestion(data) });
    }

    if (req.query.all === '1') {
      const { error } = await client.from('questions').delete().eq('user_id', user.id);
      if (error) throw error;
      return res.status(204).end();
    }
    const id = String(req.query.id || req.body?.id || '');
    if (!id) return res.status(400).json({ error: 'Question id is required' });
    const { error } = await client.from('questions').delete().eq('user_id', user.id).eq('id', id);
    if (error) throw error;
    return res.status(204).end();
  } catch (error) {
    console.error('Question API error:', error);
    return res.status(500).json({ error: 'Unable to access questions' });
  }
}
