import { requireUser } from '../server/supabase.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'PUT') {
    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const auth = await requireUser(req);
    if (!auth) return res.status(401).json({ error: 'Authentication required' });
    const { user, client } = auth;

    if (req.method === 'GET') {
      const { data, error } = await client
        .from('user_data')
        .select('data')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      const {
        questions: _legacyQuestions,
        notes: legacyNotes = [],
        customStudyContent: legacyMaterials = [],
        studyContentProgress: legacyProgress = {},
        ...smallData
      } = data?.data || {};
      const { data: normalized, error: normalizedError } = await client.rpc('get_normalized_study_library');
      if (normalizedError) throw normalizedError;
      const { normalizedReady, ...normalizedData } = normalized || {};
      const hasNormalizedContent = normalized && (
        normalizedData.notes?.length || normalizedData.customStudyContent?.length || Object.keys(normalizedData.studyContentProgress || {}).length
      );
      const normalizedFields = normalizedReady || hasNormalizedContent
        ? normalizedData
        : { notes: legacyNotes, customStudyContent: legacyMaterials, studyContentProgress: legacyProgress };
      const result = { ...smallData, ...normalizedFields };
      return res.status(200).json({ data: data || normalizedReady || hasNormalizedContent ? result : null });
    }

    if (!req.body?.data || typeof req.body.data !== 'object' || Array.isArray(req.body.data)) {
      return res.status(400).json({ error: 'A data object is required' });
    }
    const { questions: _legacyQuestions, notes = [], customStudyContent = [], studyContentProgress = {}, ...rest } = req.body.data;
    const { error: normalizedError } = await client.rpc('save_normalized_study_library', {
      p_notes: notes,
      p_materials: customStudyContent,
      p_progress: studyContentProgress
    });
    if (normalizedError) throw normalizedError;
    const smallData = rest;
    const { error } = await client.rpc('merge_user_study_data', { p_data: smallData });
    if (error) throw error;
    return res.status(204).end();
  } catch (error) {
    console.error('Study data API error:', error);
    return res.status(500).json({ error: 'Unable to access study data' });
  }
}
