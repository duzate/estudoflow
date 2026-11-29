import {
  INITIAL_SUBJECTS,
  INITIAL_FLASHCARDS,
  INITIAL_EXAMS,
  INITIAL_NOTES,
  INITIAL_SETTINGS,
  INITIAL_CYCLE_BLOCKS,
  INITIAL_CYCLE_STATE,
  INITIAL_QUESTIONS
} from '../types/initialData.js';

const STORAGE_KEYS = {
  SUBJECTS: 'estudoflow_subjects',
  FLASHCARDS: 'estudoflow_flashcards',
  EXAMS: 'estudoflow_exams',
  NOTES: 'estudoflow_notes',
  SETTINGS: 'estudoflow_settings',
  LOGS: 'estudoflow_study_logs',
  FOCUS_SESSION: 'estudoflow_focus_session',
  STUDY_CONTENT_PROGRESS: 'estudoflow_study_content_progress',
  CUSTOM_STUDY_CONTENT: 'estudoflow_custom_study_content',
  CYCLE_BLOCKS: 'estudoflow_cycle_blocks',
  CYCLE_STATE: 'estudoflow_cycle_state',
  EDITAL: 'estudoflow_edital',
  QUESTIONS: 'estudoflow_questions'
};

export const StorageService = {
  getSubjects() {
    const data = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    return data ? JSON.parse(data) : INITIAL_SUBJECTS;
  },

  saveSubjects(subjects) {
    localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
  },

  getEdital() {
    const data = localStorage.getItem(STORAGE_KEYS.EDITAL);
    return data ? JSON.parse(data) : null;
  },

  saveEdital(edital) {
    localStorage.setItem(STORAGE_KEYS.EDITAL, JSON.stringify(edital));
  },

  generateCycleFromEdital(totalCycleHours = 6) {
    const edital = this.getEdital();
    if (!edital || !edital.disciplines || edital.disciplines.length === 0) {
      return null;
    }

    // Ensure all disciplines are registered in subjects
    const existingSubjects = this.getSubjects();
    let updatedSubjects = [...existingSubjects];

    edital.disciplines.forEach((disc) => {
      const found = updatedSubjects.find((s) => s.id === disc.id || s.name.toLowerCase() === disc.name.toLowerCase());
      if (!found) {
        updatedSubjects.push({
          id: disc.id,
          name: disc.name,
          color: disc.color || '#6366f1',
          icon: 'BookOpen'
        });
      }
    });
    this.saveSubjects(updatedSubjects);

    // Calculate score based on weight and pending topics
    let totalScore = 0;
    const scores = edital.disciplines.map((disc) => {
      const weight = disc.weight || 3;
      const totalTopics = disc.topics ? disc.topics.length : 1;
      const pendingTopics = disc.topics
        ? disc.topics.filter((t) => !(t.theoryDone && t.questionsDone && t.reviewDone)).length
        : 1;
      const factor = 1 + (pendingTopics / Math.max(1, totalTopics));
      const score = weight * factor;
      totalScore += score;
      return { disc, score, pendingTopics };
    });

    const totalMinutes = totalCycleHours * 60;

    const newBlocks = scores.map(({ disc, score }, idx) => {
      const proportion = score / (totalScore || 1);
      let calculatedMins = Math.round((proportion * totalMinutes) / 15) * 15;
      calculatedMins = Math.max(30, Math.min(120, calculatedMins));

      // Decide default study type based on pending items
      let defaultStudyType = 'teoria';
      if (disc.topics && disc.topics.length > 0) {
        const needsTheory = disc.topics.some((t) => !t.theoryDone);
        const needsQuestions = disc.topics.some((t) => t.theoryDone && !t.questionsDone);
        if (!needsTheory && needsQuestions) defaultStudyType = 'questoes';
        else if (!needsTheory && !needsQuestions) defaultStudyType = 'revisao';
      }

      return {
        id: `block-${disc.id}-${Date.now()}-${idx}`,
        subjectId: disc.id,
        targetMinutes: calculatedMins,
        weight: disc.weight || 3,
        difficulty: 3,
        defaultStudyType
      };
    });

    this.saveCycleBlocks(newBlocks);
    const newState = {
      currentBlockIndex: 0,
      currentBlockMinutesCompleted: 0,
      completedCyclesCount: 0
    };
    this.saveCycleState(newState);

    return { newBlocks, newState };
  },

  // ========== QUESTIONS ==========
  getQuestions() {
    const data = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    return data ? JSON.parse(data) : INITIAL_QUESTIONS;
  },

  saveQuestions(questions) {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
  },

  addQuestionAttempt(questionId, selectedAnswer) {
    const questions = this.getQuestions();
    const qIndex = questions.findIndex((q) => q.id === questionId);
    if (qIndex < 0) return questions;

    const question = questions[qIndex];
    const isCorrect = selectedAnswer === question.correctAnswer;
    const attempt = {
      date: new Date().toISOString(),
      selectedAnswer,
      isCorrect
    };

    questions[qIndex] = {
      ...question,
      attempts: [...(question.attempts || []), attempt]
    };

    this.saveQuestions(questions);
    return questions;
  },

  getQuestionStats(questions = null) {
    const allQuestions = questions || this.getQuestions();
    const totalQuestions = allQuestions.length;
    const attempted = allQuestions.filter((q) => q.attempts && q.attempts.length > 0);
    const totalAttempts = allQuestions.reduce((sum, q) => sum + (q.attempts?.length || 0), 0);
    const totalCorrect = allQuestions.reduce(
      (sum, q) => sum + (q.attempts?.filter((a) => a.isCorrect).length || 0),
      0
    );

    // Per-subject stats
    const bySubject = {};
    allQuestions.forEach((q) => {
      if (!bySubject[q.subjectId]) {
        bySubject[q.subjectId] = { total: 0, attempted: 0, correct: 0, totalAttempts: 0 };
      }
      bySubject[q.subjectId].total++;
      if (q.attempts && q.attempts.length > 0) {
        bySubject[q.subjectId].attempted++;
        bySubject[q.subjectId].totalAttempts += q.attempts.length;
        bySubject[q.subjectId].correct += q.attempts.filter((a) => a.isCorrect).length;
      }
    });

    // Missed questions (last attempt was wrong)
    const missed = allQuestions.filter((q) => {
      if (!q.attempts || q.attempts.length === 0) return false;
      return !q.attempts[q.attempts.length - 1].isCorrect;
    });

    return {
      totalQuestions,
      attemptedCount: attempted.length,
      totalAttempts,
      totalCorrect,
      accuracyPercent: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
      bySubject,
      missed
    };
  },

  // ========== FLASHCARDS ==========
  getFlashcards() {
    const data = localStorage.getItem(STORAGE_KEYS.FLASHCARDS);
    return data ? JSON.parse(data) : INITIAL_FLASHCARDS;
  },

  saveFlashcards(flashcards) {
    localStorage.setItem(STORAGE_KEYS.FLASHCARDS, JSON.stringify(flashcards));
  },

  getExams() {
    const data = localStorage.getItem(STORAGE_KEYS.EXAMS);
    return data ? JSON.parse(data) : INITIAL_EXAMS;
  },

  saveExams(exams) {
    localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
  },

  getNotes() {
    const data = localStorage.getItem(STORAGE_KEYS.NOTES);
    return data ? JSON.parse(data) : INITIAL_NOTES;
  },

  saveNotes(notes) {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  getSettings() {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? { ...INITIAL_SETTINGS, ...JSON.parse(data) } : INITIAL_SETTINGS;
  },

  saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  getCycleBlocks() {
    const data = localStorage.getItem(STORAGE_KEYS.CYCLE_BLOCKS);
    return data ? JSON.parse(data) : INITIAL_CYCLE_BLOCKS;
  },

  saveCycleBlocks(blocks) {
    localStorage.setItem(STORAGE_KEYS.CYCLE_BLOCKS, JSON.stringify(blocks));
  },

  getCycleState() {
    const data = localStorage.getItem(STORAGE_KEYS.CYCLE_STATE);
    return data ? { ...INITIAL_CYCLE_STATE, ...JSON.parse(data) } : INITIAL_CYCLE_STATE;
  },

  saveCycleState(state) {
    localStorage.setItem(STORAGE_KEYS.CYCLE_STATE, JSON.stringify(state));
  },

  advanceCycleBlock() {
    const blocks = this.getCycleBlocks();
    const state = this.getCycleState();
    if (blocks.length === 0) return state;

    let nextIndex = state.currentBlockIndex + 1;
    let cyclesCount = state.completedCyclesCount || 0;

    if (nextIndex >= blocks.length) {
      nextIndex = 0;
      cyclesCount += 1;
    }

    const newState = {
      ...state,
      currentBlockIndex: nextIndex,
      currentBlockMinutesCompleted: 0,
      completedCyclesCount: cyclesCount
    };
    this.saveCycleState(newState);
    return newState;
  },

  previousCycleBlock() {
    const blocks = this.getCycleBlocks();
    const state = this.getCycleState();
    if (blocks.length === 0) return state;

    let prevIndex = state.currentBlockIndex - 1;
    if (prevIndex < 0) {
      prevIndex = blocks.length - 1;
    }

    const newState = {
      ...state,
      currentBlockIndex: prevIndex,
      currentBlockMinutesCompleted: 0
    };
    this.saveCycleState(newState);
    return newState;
  },

  resetCycleRound() {
    const state = this.getCycleState();
    const newState = {
      ...state,
      currentBlockIndex: 0,
      currentBlockMinutesCompleted: 0
    };
    this.saveCycleState(newState);
    return newState;
  },

  recordCycleProgress(minutes, studyType = 'teoria', subjectId = null, goal = '') {
    const state = this.getCycleState();
    const blocks = this.getCycleBlocks();
    const currentBlock = blocks[state.currentBlockIndex];

    const countsTowardCurrentBlock = Boolean(currentBlock && (!subjectId || currentBlock.subjectId === subjectId));
    const currentMins = (state.currentBlockMinutesCompleted || 0) + (countsTowardCurrentBlock ? minutes : 0);
    const targetMins = currentBlock ? currentBlock.targetMinutes : 60;
    const isCompleted = countsTowardCurrentBlock && currentMins >= targetMins;

    const updatedState = {
      ...state,
      currentBlockMinutesCompleted: currentMins
    };
    this.saveCycleState(updatedState);

    // Also register in general study logs with studyType
    this.addStudySession(minutes, subjectId || currentBlock?.subjectId, studyType, goal);

    return {
      updatedState,
      isCompleted,
      excessMinutes: isCompleted ? currentMins - targetMins : 0
    };
  },

  getStudyContentProgress() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.STUDY_CONTENT_PROGRESS) || '{}'); }
    catch { return {}; }
  },

  saveStudyContentProgress(progress) {
    localStorage.setItem(STORAGE_KEYS.STUDY_CONTENT_PROGRESS, JSON.stringify(progress || {}));
  },

  getCustomStudyContent() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_STUDY_CONTENT) || '[]'); }
    catch { return []; }
  },

  saveCustomStudyContent(content) {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_STUDY_CONTENT, JSON.stringify(content || []));
  },

  getFocusSession() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FOCUS_SESSION);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  },

  saveFocusSession(session) {
    localStorage.setItem(STORAGE_KEYS.FOCUS_SESSION, JSON.stringify(session));
  },

  clearFocusSession() {
    localStorage.removeItem(STORAGE_KEYS.FOCUS_SESSION);
  },

  getLogs() {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    return data ? JSON.parse(data) : [];
  },

  saveLogs(logs) {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  },

  addStudySession(minutes, subjectId, studyType = 'teoria', goal = '') {
    const logs = this.getLogs();
    const today = new Date().toISOString().split('T')[0];
    logs.push({
      date: today,
      minutes,
      subjectId,
      studyType,
      goal: String(goal || '').trim(),
      completedAt: new Date().toISOString()
    });
    this.saveLogs(logs);
    return logs;
  },

  exportAllData() {
    const exportObject = {
      version: '1.3',
      exportedAt: new Date().toISOString(),
      ...this.getAllData()
    };
    const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estudoflow_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  },

  importAllData(jsonData) {
    try {
      const parsed = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      if (parsed.subjects) this.saveSubjects(parsed.subjects);
      if (parsed.flashcards) this.saveFlashcards(parsed.flashcards);
      if (parsed.exams) this.saveExams(parsed.exams);
      if (parsed.notes) this.saveNotes(parsed.notes);
      if (parsed.settings) this.saveSettings(parsed.settings);
      if (parsed.logs) this.saveLogs(parsed.logs);
      if (parsed.cycleBlocks) this.saveCycleBlocks(parsed.cycleBlocks);
      if (parsed.cycleState) this.saveCycleState(parsed.cycleState);
      if (parsed.edital) this.saveEdital(parsed.edital);
      if (parsed.questions) this.saveQuestions(parsed.questions);
      if (parsed.studyContentProgress) this.saveStudyContentProgress(parsed.studyContentProgress);
      if (parsed.customStudyContent) this.saveCustomStudyContent(parsed.customStudyContent);
      return true;
    } catch (e) {
      console.error('Falha ao importar dados:', e);
      return false;
    }
  },

  getAllData({ includeQuestions = true } = {}) {
    const data = {
      subjects: this.getSubjects(),
      flashcards: this.getFlashcards(),
      exams: this.getExams(),
      notes: this.getNotes(),
      settings: this.getSettings(),
      logs: this.getLogs(),
      cycleBlocks: this.getCycleBlocks(),
      cycleState: this.getCycleState(),
      edital: this.getEdital(),
      studyContentProgress: this.getStudyContentProgress(),
      customStudyContent: this.getCustomStudyContent()
    };
    if (includeQuestions) data.questions = this.getQuestions();
    return data;
  },

  resetToInitial() {
    this.saveSubjects(INITIAL_SUBJECTS);
    this.saveFlashcards(INITIAL_FLASHCARDS);
    this.saveExams(INITIAL_EXAMS);
    this.saveNotes(INITIAL_NOTES);
    this.saveSettings(INITIAL_SETTINGS);
    this.saveCycleBlocks(INITIAL_CYCLE_BLOCKS);
    this.saveCycleState(INITIAL_CYCLE_STATE);
    this.saveEdital(null);
    this.saveQuestions(INITIAL_QUESTIONS);
    this.saveLogs([]);
    this.clearFocusSession();
    this.saveStudyContentProgress({});
    this.saveCustomStudyContent([]);
  }
};
