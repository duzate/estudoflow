import React, { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import Header from './components/Header.jsx';

import { StorageService } from './services/storage.js';
import AuthScreen from './components/AuthScreen.jsx';
import { isSupabaseConfigured, loadUserData, saveUserData, supabase } from './services/supabase.js';
import { createQuestion, deleteAllQuestions, deleteQuestion, getQuestionStats, getRandomQuestions, importQuestions, listQuestions, recordQuestionAttempt, updateQuestion } from './services/questions.js';
const StudyLibrary = lazy(() => import('./components/Library/StudyLibrary.jsx'));
const PomodoroTimer = lazy(() => import('./components/Pomodoro/PomodoroTimer.jsx'));
const PomodoroSettings = lazy(() => import('./components/Pomodoro/PomodoroSettings.jsx'));
const FlashcardDeck = lazy(() => import('./components/Flashcards/FlashcardDeck.jsx'));
const ExamCountdown = lazy(() => import('./components/Exams/ExamCountdown.jsx'));
const NotesEditor = lazy(() => import('./components/Notes/NotesEditor.jsx'));
const GoalsTracker = lazy(() => import('./components/Goals/GoalsTracker.jsx'));
const CyclePage = lazy(() => import('./components/Cycle/CyclePage.jsx'));
const EditalVerticalizado = lazy(() => import('./components/Edital/EditalVerticalizado.jsx'));
const QuestionBank = lazy(() => import('./components/Questions/QuestionBank.jsx'));

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('saved');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      setDataReady(true);
      return undefined;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setLoadError(error.message);
      setSession(data?.session ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!session?.user) {
      setDataReady(true);
      return;
    }
    let active = true;
    setDataReady(false);
    loadUserData(session.access_token)
      .then(async (remoteData) => {
        if (!active) return;
        if (remoteData && Object.keys(remoteData).length > 0) {
          StorageService.importAllData(remoteData);
        } else {
          const localData = StorageService.getAllData();
          if (localData.questions?.length) await importQuestions(session.access_token, localData.questions);
          await saveUserData(session.access_token, StorageService.getAllData({ includeQuestions: false }));
        }
        if (active) {
          setCloudStatus('saved');
          setDataReady(true);
        }
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(`Não foi possível carregar seus dados: ${error.message}`);
        setDataReady(true);
      });
    return () => { active = false; };
  }, [authReady, session?.user?.id, loadAttempt]);

  if (loadError && session?.user) {
    return (
      <div className="auth-page"><section className="auth-card glass-panel">
        <h1>Falha ao carregar os dados</h1>
        <p className="auth-message">{loadError}</p>
        <button className="btn btn-primary" onClick={() => { setLoadError(''); setLoadAttempt((value) => value + 1); }}>Tentar novamente</button>
      </section></div>
    );
  }
  if (!authReady || !dataReady) {
    return <div className="auth-page"><div className="auth-card glass-panel">Carregando seus dados…</div></div>;
  }
  if (isSupabaseConfigured && !session) return <AuthScreen />;

  return (
    <>
      {loadError && <div className="cloud-notice" role="alert">{loadError}</div>}
      <StudyApp
        key={session?.user?.id || 'local'}
        user={session?.user ?? null}
        accessToken={session?.access_token ?? null}
        cloudStatus={cloudStatus}
        setCloudStatus={setCloudStatus}
        onSignOut={() => supabase?.auth.signOut()}
      />
    </>
  );
}

function StudyApp({ user, accessToken, cloudStatus, setCloudStatus, onSignOut }) {
  const [subjects, setSubjects] = useState(() => StorageService.getSubjects());
  const [flashcards, setFlashcards] = useState(() => StorageService.getFlashcards());
  const [exams, setExams] = useState(() => StorageService.getExams());
  const [notes, setNotes] = useState(() => StorageService.getNotes());
  const [settings, setSettings] = useState(() => StorageService.getSettings());
  const [logs, setLogs] = useState(() => StorageService.getLogs());
  const [questions, setQuestions] = useState(() => user ? [] : StorageService.getQuestions());
  const [questionStats, setQuestionStats] = useState(null);
  const [totalQuestionCount, setTotalQuestionCount] = useState(user ? 0 : StorageService.getQuestions().length);
  const [hasMoreQuestions, setHasMoreQuestions] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionFilters, setQuestionFilters] = useState({ search: '', subjectId: 'all', difficulty: 'all', status: 'all' });
  const [questionOffset, setQuestionOffset] = useState(0);
  const questionRequestId = useRef(0);

  // Cycle of studies states
  const [cycleBlocks, setCycleBlocks] = useState(() => StorageService.getCycleBlocks());
  const [cycleState, setCycleState] = useState(() => StorageService.getCycleState());
  const [activeStudyType, setActiveStudyType] = useState('teoria');

  // Edital state
  const [edital, setEdital] = useState(() => StorageService.getEdital());

  const [activeTab, setActiveTab] = useState('dashboard');
  const [reviewQuestions, setReviewQuestions] = useState(null);
  const [studyContentProgress, setStudyContentProgress] = useState(() => StorageService.getStudyContentProgress());
  const [customStudyContent, setCustomStudyContent] = useState(() => StorageService.getCustomStudyContent());
  const [questionSubjectPreset, setQuestionSubjectPreset] = useState('all');
  const [theme, setTheme] = useState(settings.theme || 'dark');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [activeSubjectId, setActiveSubjectId] = useState(subjects[0]?.id || '');

  useEffect(() => {
    if (!user) return undefined;
    const timeout = window.setTimeout(async () => {
      setCloudStatus('saving');
      try {
        await saveUserData(accessToken, StorageService.getAllData({ includeQuestions: false }));
        setCloudStatus('saved');
      } catch (error) {
        console.error('Falha ao sincronizar com Supabase:', error);
        setCloudStatus('error');
      }
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [user, accessToken, subjects, flashcards, exams, notes, settings, logs, cycleBlocks, cycleState, edital, studyContentProgress, customStudyContent, setCloudStatus]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setCloudStatus('saving');
    try {
      // Flush pending cycle progress and all other local changes before unmounting.
      await saveUserData(accessToken, StorageService.getAllData({ includeQuestions: false }));
      await onSignOut();
    } catch (error) {
      console.error('Falha ao salvar antes de sair:', error);
      setCloudStatus('error');
      setIsSigningOut(false);
    }
  };

  useEffect(() => {
    if (!user || activeTab !== 'questions') return undefined;
    const requestId = ++questionRequestId.current;
    setIsLoadingQuestions(true);
    Promise.all([listQuestions(accessToken, { ...questionFilters, offset: questionOffset }), getQuestionStats(accessToken)])
      .then(([page, stats]) => {
        if (questionRequestId.current !== requestId) return;
        setQuestions((current) => questionOffset ? [...current, ...page.questions] : page.questions);
        setTotalQuestionCount(page.total); setHasMoreQuestions(page.hasMore); setQuestionStats(stats);
      })
      .catch((error) => console.error('Falha ao carregar questões:', error))
      .finally(() => { if (questionRequestId.current === requestId) setIsLoadingQuestions(false); });
    return () => { questionRequestId.current += 1; };
  }, [user, accessToken, activeTab, questionFilters, questionOffset]);

  // Sync theme with DOM document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    StorageService.saveSettings({ ...settings, theme });
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Calculate today's completed study minutes
  const today = new Date().toISOString().split('T')[0];
  const todayMinutes = logs
    .filter((log) => log.date === today)
    .reduce((sum, log) => sum + (log.minutes || 0), 0);

  // Calculate study streak (consecutive days)
  const calculateStreak = () => {
    const uniqueDates = Array.from(new Set(logs.map((l) => l.date))).sort().reverse();
    if (uniqueDates.length === 0) return 0;

    let count = 0;
    let checkDate = new Date();

    const todayStr = checkDate.toISOString().split('T')[0];
    if (!uniqueDates.includes(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayStr = checkDate.toISOString().split('T')[0];
      if (!uniqueDates.includes(yesterdayStr)) {
        return 0;
      }
    }

    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (uniqueDates.includes(dateStr)) {
        count++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return count;
  };

  const streak = calculateStreak();

  // Handlers
  const handleCompletePomodoro = (minutes, subjectId, studyType = 'teoria', goal = '') => {
    const { updatedState, isCompleted } = StorageService.recordCycleProgress(minutes, studyType, subjectId, goal);
    setCycleState({ ...updatedState });
    setLogs([...StorageService.getLogs()]);

    if (isCompleted) {
      const currentBlock = cycleBlocks[updatedState.currentBlockIndex];
      const sub = subjects.find((s) => s.id === currentBlock?.subjectId);
      alert(`🎉 Bloco do Ciclo Concluído com Sucesso!\nVocê completou a meta de estudos de ${sub?.name || 'sua disciplina'}. O ciclo avançará para a próxima matéria.`);
      handleAdvanceCycleBlock();
    }
  };

  const handleSaveStudyContentProgress = (nextProgress) => {
    setStudyContentProgress(nextProgress);
    StorageService.saveStudyContentProgress(nextProgress);
  };

  const handleSaveCustomStudyContent = (nextContent) => {
    setCustomStudyContent(nextContent);
    StorageService.saveCustomStudyContent(nextContent);
  };

  const handleOpenSubjectQuestions = (subjectName) => {
    const matchedSubject = subjects.find((subject) => subject.name.toLowerCase() === subjectName.toLowerCase());
    setQuestionSubjectPreset(matchedSubject?.id || 'all');
    setQuestionOffset(0);
    setActiveTab('questions');
  };

  const handleStartLibraryStudy = (subjectName) => {
    let subject = subjects.find((item) => item.name.trim().toLocaleLowerCase('pt-BR') === subjectName.trim().toLocaleLowerCase('pt-BR'));
    if (!subject) {
      subject = { id: `subject-${globalThis.crypto?.randomUUID?.() || Date.now()}`, name: subjectName.trim(), color: '#6366f1', icon: 'BookOpen' };
      const nextSubjects = [...subjects, subject];
      setSubjects(nextSubjects);
      StorageService.saveSubjects(nextSubjects);
    }
    setActiveSubjectId(subject.id);
    setActiveStudyType('teoria');
    setActiveTab('pomodoro');
  };

  const handleSendLibraryCardsToFlashcards = (material, content) => {
    const recallCards = content?.recallCards || [];
    if (!recallCards.length) { alert('Este material ainda não tem cartões de revisão.'); return; }
    let subject = subjects.find((item) => item.name.trim().toLocaleLowerCase('pt-BR') === material.subject.trim().toLocaleLowerCase('pt-BR'));
    let nextSubjects = subjects;
    if (!subject) {
      subject = { id: `subject-${globalThis.crypto?.randomUUID?.() || Date.now()}`, name: material.subject.trim(), color: '#6366f1', icon: 'BookOpen' };
      nextSubjects = [...subjects, subject];
      setSubjects(nextSubjects);
      StorageService.saveSubjects(nextSubjects);
    }
    const existingById = new Map(flashcards.map((card) => [card.id, card]));
    const imported = recallCards.map((card, index) => {
      const id = `library-${material.id}-${index}`;
      const existing = existingById.get(id);
      return {
        ...existing,
        id,
        subjectId: subject.id,
        deckName: `Biblioteca · ${material.title}`,
        front: card.question,
        back: card.answer,
        repetitions: existing?.repetitions || 0,
        easeFactor: existing?.easeFactor || 2.5,
        intervalDays: existing?.intervalDays || 0,
        dueDate: existing?.dueDate || new Date().toISOString()
      };
    });
    const materialCardPrefix = `library-${material.id}-`;
    const updated = [...imported, ...flashcards.filter((card) => !String(card.id).startsWith(materialCardPrefix))];
    setFlashcards(updated);
    StorageService.saveFlashcards(updated);
    setActiveTab('flashcards');
  };

  const handleDeleteLibraryFlashcards = (material) => {
    const prefix = `library-${material.id}-`;
    const updated = flashcards.filter((card) => !String(card.id).startsWith(prefix));
    setFlashcards(updated);
    StorageService.saveFlashcards(updated);
  };

  const handleStartRecommendedFocus = () => {
    const block = cycleBlocks[cycleState?.currentBlockIndex || 0];
    setActiveSubjectId(block?.subjectId || subjects[0]?.id || '');
    setActiveStudyType(block?.defaultStudyType || 'teoria');
    setActiveTab('pomodoro');
  };

  const handleReviewRecentMistakes = async () => {
    try {
      const stats = user ? await getQuestionStats(accessToken) : null;
      const missed = stats?.missedQuestions || StorageService.getQuestions().filter((question) => question.attempts?.length && !question.attempts.at(-1).isCorrect).sort((a, b) => new Date(b.attempts.at(-1).date) - new Date(a.attempts.at(-1).date)).slice(0, 10);
      if (!missed.length) { alert('Nenhuma questão com erro recente para revisar.'); return; }
      setReviewQuestions(missed);
      setActiveTab('questions');
    } catch (error) { alert(`Não foi possível buscar questões para revisão: ${error.message}`); }
  };

  const handleStartCycleBlock = (block, subject) => {
    setActiveSubjectId(block.subjectId);
    setActiveStudyType(block.defaultStudyType || 'teoria');
    setActiveTab('pomodoro');
  };

  const handleAdvanceCycleBlock = () => {
    const newState = StorageService.advanceCycleBlock();
    setCycleState({ ...newState });
  };

  const handlePreviousCycleBlock = () => {
    const newState = StorageService.previousCycleBlock();
    setCycleState({ ...newState });
  };

  const handleResetCycleRound = () => {
    const newState = StorageService.resetCycleRound();
    setCycleState({ ...newState });
  };

  const handleSaveCycleBlocks = (newBlocks) => {
    setCycleBlocks(newBlocks);
    StorageService.saveCycleBlocks(newBlocks);
  };

  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    StorageService.saveSettings(newSettings);
  };

  // Edital handlers
  const handleSaveEdital = (editalData) => {
    setEdital(editalData);
    StorageService.saveEdital(editalData);
    // If edital was deleted (null), also refresh subjects in case they changed
    if (editalData) {
      setSubjects(StorageService.getSubjects());
    }
  };

  const handleGenerateCycleFromEdital = () => {
    const result = StorageService.generateCycleFromEdital(6);
    if (result) {
      setCycleBlocks(result.newBlocks);
      setCycleState(result.newState);
      setSubjects(StorageService.getSubjects());
      setActiveTab('cycle');
      alert('✅ Ciclo de Estudos gerado com sucesso a partir do Edital!\nAs matérias e pesos foram sincronizados automaticamente.');
    }
  };

  const handleDataReset = async () => {
    StorageService.resetToInitial();
    setSubjects(StorageService.getSubjects());
    setFlashcards(StorageService.getFlashcards());
    setExams(StorageService.getExams());
    setNotes(StorageService.getNotes());
    setSettings(StorageService.getSettings());
    setLogs(StorageService.getLogs());
    setCycleBlocks(StorageService.getCycleBlocks());
    setCycleState(StorageService.getCycleState());
    setEdital(StorageService.getEdital());
    setStudyContentProgress({});
    setCustomStudyContent([]);
    if (user) { await deleteAllQuestions(accessToken); setQuestions([]); setTotalQuestionCount(0); setQuestionStats(null); }
    else setQuestions(StorageService.getQuestions());
  };

  // Paginated question API for signed-in users; local mode keeps browser storage.
  const refreshQuestionList = async () => {
    if (!user) return;
    setQuestionOffset(0);
    const [page, stats] = await Promise.all([listQuestions(accessToken, { ...questionFilters, offset: 0 }), getQuestionStats(accessToken)]);
    setQuestions(page.questions); setTotalQuestionCount(page.total); setHasMoreQuestions(page.hasMore); setQuestionStats(stats);
  };
  const handleQuestionQueryChange = useCallback((filters) => { setQuestionFilters(filters); setQuestionOffset(0); }, []);
  const handleLoadMoreQuestions = () => setQuestionOffset((offset) => offset + 50);
  const handleSaveQuestion = async (question) => {
    if (user) {
      if (questions.some((q) => q.id === question.id)) await updateQuestion(accessToken, question);
      else await createQuestion(accessToken, question);
      await refreshQuestionList(); return;
    }
    const index = questions.findIndex((q) => q.id === question.id);
    const updated = index >= 0 ? questions.map((q) => q.id === question.id ? question : q) : [question, ...questions];
    setQuestions(updated); StorageService.saveQuestions(updated); setTotalQuestionCount(updated.length);
  };
  const handleDeleteQuestion = async (id) => {
    if (user) { await deleteQuestion(accessToken, id); await refreshQuestionList(); return; }
    const updated = questions.filter((q) => q.id !== id); setQuestions(updated); StorageService.saveQuestions(updated); setTotalQuestionCount(updated.length);
  };
  const handleImportQuestions = async (newQuestions, onProgress) => {
    if (user) { await importQuestions(accessToken, newQuestions, onProgress); await refreshQuestionList(); return; }
    const updated = [...newQuestions, ...questions]; setQuestions(updated); StorageService.saveQuestions(updated); setTotalQuestionCount(updated.length);
    onProgress?.(newQuestions.length, newQuestions.length);
  };
  const handleRecordQuestionAttempt = async (questionId, selectedAnswer) => {
    if (user) { await recordQuestionAttempt(accessToken, questionId, selectedAnswer); await refreshQuestionList(); return; }
    const updated = StorageService.addQuestionAttempt(questionId, selectedAnswer); setQuestions([...updated]);
  };
  const handleGetRandomQuestions = (filters) => user
    ? getRandomQuestions(accessToken, filters)
    : Promise.resolve(questions.filter((q) => (filters.subjectId === 'all' || q.subjectId === filters.subjectId) && (filters.difficulty === 'all' || q.difficulty === filters.difficulty) && (filters.status !== 'unsolved' || !q.attempts?.length) && (filters.status !== 'missed' || q.attempts?.length && !q.attempts.at(-1).isCorrect)).sort(() => Math.random() - 0.5).slice(0, filters.count));

  // Flashcards CRUD
  const handleSaveFlashcard = (card) => {
    const existingIndex = flashcards.findIndex((c) => c.id === card.id);
    let updated;
    if (existingIndex >= 0) {
      updated = [...flashcards];
      updated[existingIndex] = card;
    } else {
      updated = [card, ...flashcards];
    }
    setFlashcards(updated);
    StorageService.saveFlashcards(updated);
  };

  const handleDeleteFlashcard = (id) => {
    const updated = flashcards.filter((c) => c.id !== id);
    setFlashcards(updated);
    StorageService.saveFlashcards(updated);
  };

  // Exams CRUD
  const handleSaveExam = (exam) => {
    const existingIndex = exams.findIndex((e) => e.id === exam.id);
    let updated;
    if (existingIndex >= 0) {
      updated = [...exams];
      updated[existingIndex] = exam;
    } else {
      updated = [exam, ...exams];
    }
    setExams(updated);
    StorageService.saveExams(updated);
  };

  const handleDeleteExam = (id) => {
    const updated = exams.filter((e) => e.id !== id);
    setExams(updated);
    StorageService.saveExams(updated);
  };

  // Notes CRUD
  const handleSaveNotes = (updatedNotes) => {
    setNotes(updatedNotes);
    StorageService.saveNotes(updatedNotes);
  };

  const activeCycleBlock = cycleBlocks[cycleState?.currentBlockIndex || 0];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {user ? (
        <div className="account-bar">
          <span className={`sync-indicator ${cloudStatus}`}>
            {cloudStatus === 'saving' ? 'Salvando…' : cloudStatus === 'error' ? 'Falha ao sincronizar' : 'Sincronizado'}
          </span>
          <span>{user.email}</span>
          <button className="auth-switch" onClick={handleSignOut} disabled={isSigningOut}>
            {isSigningOut ? 'Salvando…' : 'Sair'}
          </button>
        </div>
      ) : (
        <div className="cloud-notice">Modo local: configure as credenciais do Supabase para sincronizar seus dados entre dispositivos.</div>
      )}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        toggleTheme={toggleTheme}
        streak={streak}
        todayMinutes={todayMinutes}
        dailyGoalMinutes={settings.dailyGoalMinutes}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <Suspense fallback={<div role="status" className="glass-panel" style={{ flex: 1, minHeight: 240, maxWidth: 1300, width: '100%', margin: '0 auto', padding: 24 }}>Carregando seção…</div>}>
      <main style={{ flex: 1, padding: '0 20px 40px 20px', maxWidth: '1300px', margin: '0 auto', width: '100%' }}>
        {activeTab === 'dashboard' && (
          <GoalsTracker
            todayMinutes={todayMinutes}
            dailyGoalMinutes={settings.dailyGoalMinutes}
            streak={streak}
            logs={logs}
            subjects={subjects}
            exams={exams}
            cards={flashcards}
            cycleBlocks={cycleBlocks}
            cycleState={cycleState}
            onStartCycleBlock={handleStartCycleBlock}
            onAdvanceCycleBlock={handleAdvanceCycleBlock}
            onNavigate={(tab) => setActiveTab(tab)}
            onStartRecommendedFocus={handleStartRecommendedFocus}
            focusDuration={settings.pomodoroMinutes}
            recommendedBlock={cycleBlocks[cycleState?.currentBlockIndex || 0]}
          />
        )}

        {activeTab === 'edital' && (
          <EditalVerticalizado
            edital={edital}
            onSaveEdital={handleSaveEdital}
            onGenerateCycle={handleGenerateCycleFromEdital}
            subjects={subjects}
            accessToken={accessToken}
          />
        )}

        {activeTab === 'library' && (
          <StudyLibrary
            subjects={subjects}
            progress={studyContentProgress}
            customMaterials={customStudyContent}
            edital={edital}
            activeCycleBlock={activeCycleBlock}
            onSaveMaterials={handleSaveCustomStudyContent}
            onSaveProgress={handleSaveStudyContentProgress}
            onViewQuestions={handleOpenSubjectQuestions}
            onStartStudy={handleStartLibraryStudy}
            onAddToFlashcards={handleSendLibraryCardsToFlashcards}
            onDeleteLibraryFlashcards={handleDeleteLibraryFlashcards}
            accessToken={accessToken}
          />
        )}

        {activeTab === 'questions' && (
          <QuestionBank
            questions={questions}
            subjects={subjects}
            onSaveQuestion={handleSaveQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onImportQuestions={handleImportQuestions}
            onRecordAttempt={handleRecordQuestionAttempt}
            totalQuestionCount={totalQuestionCount}
            questionStats={questionStats}
            hasMoreQuestions={hasMoreQuestions}
            isLoadingQuestions={isLoadingQuestions}
            onQueryChange={user ? handleQuestionQueryChange : undefined}
            onLoadMore={user ? handleLoadMoreQuestions : undefined}
            onGetRandomQuestions={handleGetRandomQuestions}
            reviewQuestions={reviewQuestions}
            initialSubjectFilter={questionSubjectPreset}
          />
        )}

        {activeTab === 'cycle' && (
          <CyclePage
            blocks={cycleBlocks}
            state={cycleState}
            subjects={subjects}
            logs={logs}
            onStartBlock={handleStartCycleBlock}
            onAdvanceBlock={handleAdvanceCycleBlock}
            onPreviousBlock={handlePreviousCycleBlock}
            onResetRound={handleResetCycleRound}
            onSaveCycle={handleSaveCycleBlocks}
          />
        )}

        {activeTab === 'pomodoro' && (
          <PomodoroTimer
            settings={settings}
            subjects={subjects}
            activeSubjectId={activeSubjectId}
            setActiveSubjectId={setActiveSubjectId}
            studyType={activeStudyType}
            setStudyType={setActiveStudyType}
            activeCycleBlock={activeCycleBlock}
            cycleState={cycleState}
            onAdvanceCycleBlock={handleAdvanceCycleBlock}
            onCompleteSession={handleCompletePomodoro}
            onReviewMistakes={handleReviewRecentMistakes}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardDeck
            cards={flashcards}
            subjects={subjects}
            onSaveCard={handleSaveFlashcard}
            onDeleteCard={handleDeleteFlashcard}
          />
        )}

        {activeTab === 'exams' && (
          <ExamCountdown
            exams={exams}
            subjects={subjects}
            onSaveExam={handleSaveExam}
            onDeleteExam={handleDeleteExam}
          />
        )}

        {activeTab === 'notes' && (
          <NotesEditor
            notes={notes}
            subjects={subjects}
            onSaveNotes={handleSaveNotes}
          />
        )}
      </main>
      </Suspense>

      <Suspense fallback={null}>
      {isSettingsOpen && <PomodoroSettings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onDataReset={handleDataReset}
      />}
      </Suspense>
    </div>
  );
}
