import React, { lazy, Suspense, useState, useMemo, useEffect } from 'react';
import {
  HelpCircle,
  Plus,
  Upload,
  Play,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  BarChart3,
  Lightbulb,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Award,
  Layers,
  ExternalLink,
  Zap,
  RotateCcw,
  Check
} from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';
const QuestionForm = lazy(() => import('./QuestionForm.jsx'));
const QuestionImport = lazy(() => import('./QuestionImport.jsx'));
const QuestionSolve = lazy(() => import('./QuestionSolve.jsx'));
const QuestionStats = lazy(() => import('./QuestionStats.jsx'));

const DIFFICULTY_CONFIG = {
  easy: { label: 'Fácil', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
  medium: { label: 'Médio', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' },
  hard: { label: 'Difícil', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.12)' }
};

export default function QuestionBank({
  questions,
  subjects,
  onSaveQuestion,
  onDeleteQuestion,
  onImportQuestions,
  onRecordAttempt,
  totalQuestionCount,
  questionStats,
  hasMoreQuestions = false,
  isLoadingQuestions = false,
  onQueryChange,
  onLoadMore,
  onGetRandomQuestions,
  reviewQuestions = null,
  initialSubjectFilter = 'all'
}) {
  const [activeSubTab, setActiveSubTab] = useState('bank'); // 'bank' | 'solve_setup' | 'stats' | 'guide'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState(initialSubjectFilter);
  const [selectedDifficultyFilter, setSelectedDifficultyFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all'); // 'all' | 'unsolved' | 'solved' | 'wrong'

  // Modals & Solving states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  
  // Active solve session
  const [activeSolvingList, setActiveSolvingList] = useState(null);
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);

  // Simulado config state
  const [simuladoSubject, setSimuladoSubject] = useState('all');
  const [simuladoDifficulty, setSimuladoDifficulty] = useState('all');
  const [simuladoCount, setSimuladoCount] = useState(10);
  const [simuladoFilterType, setSimuladoFilterType] = useState('all'); // 'all' | 'unsolved' | 'missed'
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [isStartingSimulation, setIsStartingSimulation] = useState(false);

  useEffect(() => { setSelectedSubjectFilter(initialSubjectFilter); }, [initialSubjectFilter]);

  useEffect(() => {
    if (!onQueryChange) return undefined;
    const timeout = window.setTimeout(() => onQueryChange({
      search: searchQuery,
      subjectId: selectedSubjectFilter,
      difficulty: selectedDifficultyFilter,
      status: selectedStatusFilter
    }), 250);
    return () => window.clearTimeout(timeout);
  }, [onQueryChange, searchQuery, selectedSubjectFilter, selectedDifficultyFilter, selectedStatusFilter]);

  useEffect(() => {
    if (reviewQuestions?.length) {
      setActiveSolvingList(reviewQuestions);
      setActiveSubTab('bank');
    }
  }, [reviewQuestions]);

  const attemptCountFor = (question) => question.attemptCount ?? question.attempts?.length ?? 0;
  const correctCountFor = (question) => question.correctCount ?? question.attempts?.filter((attempt) => attempt.isCorrect).length ?? 0;
  const lastAttemptFor = (question) => question.lastAttempt ?? question.attempts?.[question.attempts.length - 1] ?? null;

  // Filtered Questions for the Bank view
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesStatement = q.statement?.toLowerCase().includes(query);
        const matchesSource = q.source?.toLowerCase().includes(query);
        const matchesExplanation = q.explanation?.toLowerCase().includes(query);
        if (!matchesStatement && !matchesSource && !matchesExplanation) return false;
      }

      // Subject
      if (selectedSubjectFilter !== 'all' && q.subjectId !== selectedSubjectFilter) {
        return false;
      }

      // Difficulty
      if (selectedDifficultyFilter !== 'all' && q.difficulty !== selectedDifficultyFilter) {
        return false;
      }

      // Status
      if (selectedStatusFilter === 'unsolved') {
        if (attemptCountFor(q) > 0) return false;
      } else if (selectedStatusFilter === 'solved') {
        if (attemptCountFor(q) === 0) return false;
      } else if (selectedStatusFilter === 'wrong') {
        if (attemptCountFor(q) === 0 || lastAttemptFor(q)?.isCorrect) return false;
      }

      return true;
    });
  }, [questions, searchQuery, selectedSubjectFilter, selectedDifficultyFilter, selectedStatusFilter]);

  // Overall quick stats
  const totalQuestions = totalQuestionCount ?? questions.length;
  const totalAttempts = questionStats?.totalAttempts ?? questions.reduce((sum, q) => sum + attemptCountFor(q), 0);
  const totalCorrect = questionStats?.totalCorrect ?? questions.reduce((sum, q) => sum + correctCountFor(q), 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const missedCount = questionStats?.missedCount ?? questions.filter((q) => attemptCountFor(q) > 0 && lastAttemptFor(q)?.isCorrect === false).length;

  const handleOpenNewForm = () => {
    setEditingQuestion(null);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (question) => {
    setEditingQuestion(question);
    setIsFormOpen(true);
  };

  const handleSaveQuestion = (questionData) => {
    onSaveQuestion(questionData);
    setIsFormOpen(false);
    setEditingQuestion(null);
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Tem certeza que deseja remover esta questão?')) {
      onDeleteQuestion(id);
    }
  };

  const handleStartSimulado = async () => {
    if (onGetRandomQuestions) {
      setIsStartingSimulation(true);
      try {
        const selected = await onGetRandomQuestions({
          subjectId: simuladoSubject,
          difficulty: simuladoDifficulty,
          status: simuladoFilterType,
          count: simuladoCount
        });
        if (!selected.length) {
          alert('Nenhuma questão encontrada com os filtros selecionados! Ajuste as opções ou cadastre mais questões.');
        } else {
          setActiveSolvingList(selected);
        }
      } catch (error) {
        alert(`Não foi possível iniciar o simulado: ${error.message}`);
      } finally {
        setIsStartingSimulation(false);
      }
      return;
    }
    let pool = [...questions];

    if (simuladoSubject !== 'all') {
      pool = pool.filter((q) => q.subjectId === simuladoSubject);
    }
    if (simuladoDifficulty !== 'all') {
      pool = pool.filter((q) => q.difficulty === simuladoDifficulty);
    }
    if (simuladoFilterType === 'unsolved') {
      pool = pool.filter((q) => attemptCountFor(q) === 0);
    } else if (simuladoFilterType === 'missed') {
      pool = pool.filter(
        (q) => attemptCountFor(q) > 0 && lastAttemptFor(q)?.isCorrect === false
      );
    }

    if (pool.length === 0) {
      alert('Nenhuma questão encontrada com os filtros selecionados! Ajuste as opções ou cadastre mais questões.');
      return;
    }

    // Shuffle pool
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(simuladoCount, shuffled.length));

    setActiveSolvingList(selected);
  };

  const handleSolveSingle = (question) => {
    setActiveSolvingList([question]);
  };

  const toggleExpand = (id) => {
    setExpandedQuestionId((prev) => (prev === id ? null : id));
  };

  // If currently in solving mode
  if (activeSolvingList && activeSolvingList.length > 0) {
    return (
      <Suspense fallback={<div role="status" className="glass-panel" style={{ padding: 24 }}>Carregando simulado…</div>}>
      <QuestionSolve
        questions={activeSolvingList}
        subjects={subjects}
        timerEnabled={timerEnabled}
        onRecordAttempt={onRecordAttempt}
        onFinish={() => {
          setActiveSolvingList(null);
          setActiveSubTab('bank');
        }}
      />
      </Suspense>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Header Card */}
      <div
        className="glass-panel"
        style={{
          padding: '24px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.04) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.2)'
        }}
      >
        <div style={{ maxWidth: '600px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.35)'
              }}
            >
              <HelpCircle size={20} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)', margin: 0 }}>
              Banco de Questões & Simulados
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
            Cadastre questões de concursos, importe lotes de PDFs ou bancas, resolva no modo simulado com cronômetro e acompanhe sua taxa de acerto por matéria.
          </p>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveSubTab('solve_setup')}
            className="btn btn-primary"
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 600,
              gap: '8px',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)'
            }}
          >
            <Play size={17} fill="currentColor" />
            Iniciar Simulado
          </button>
          <button
            onClick={() => setIsImportOpen(true)}
            className="btn btn-secondary"
            style={{
              padding: '10px 16px',
              fontSize: '0.9rem',
              fontWeight: 600,
              gap: '8px'
            }}
          >
            <Upload size={17} />
            Importar em Lote
          </button>
          <button
            onClick={handleOpenNewForm}
            className="btn btn-secondary"
            style={{
              padding: '10px 16px',
              fontSize: '0.9rem',
              fontWeight: 600,
              gap: '8px'
            }}
          >
            <Plus size={17} />
            Nova Questão
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs & Metrics bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        {/* Sub-tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--bg-secondary)',
            padding: '4px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)'
          }}
        >
          <button
            onClick={() => setActiveSubTab('bank')}
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              backgroundColor: activeSubTab === 'bank' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'bank' ? '#ffffff' : 'var(--text-secondary)',
              borderRadius: '8px',
              gap: '6px'
            }}
          >
            <BookOpen size={16} />
            Banco ({totalQuestions})
          </button>
          <button
            onClick={() => setActiveSubTab('solve_setup')}
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              backgroundColor: activeSubTab === 'solve_setup' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'solve_setup' ? '#ffffff' : 'var(--text-secondary)',
              borderRadius: '8px',
              gap: '6px'
            }}
          >
            <Play size={16} />
            Modo Simulado
          </button>
          <button
            onClick={() => setActiveSubTab('stats')}
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              backgroundColor: activeSubTab === 'stats' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'stats' ? '#ffffff' : 'var(--text-secondary)',
              borderRadius: '8px',
              gap: '6px'
            }}
          >
            <BarChart3 size={16} />
            Desempenho ({overallAccuracy}%)
          </button>
          <button
            onClick={() => setActiveSubTab('guide')}
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              backgroundColor: activeSubTab === 'guide' ? 'var(--primary)' : 'transparent',
              color: activeSubTab === 'guide' ? '#ffffff' : 'var(--text-secondary)',
              borderRadius: '8px',
              gap: '6px'
            }}
          >
            <Lightbulb size={16} />
            Guia de Coleta & Dicas
          </button>
        </div>

        {/* Mini stats badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            className="glass-panel"
            style={{
              padding: '6px 14px',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Award size={15} color="var(--primary)" />
            <span style={{ color: 'var(--text-secondary)' }}>Resoluções:</span>
            <strong style={{ color: 'var(--text-primary)' }}>{totalAttempts}</strong>
          </div>
          {missedCount > 0 && (
            <div
              className="glass-panel"
              style={{
                padding: '6px 14px',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderColor: 'rgba(244, 63, 94, 0.3)',
                background: 'rgba(244, 63, 94, 0.05)'
              }}
            >
              <XCircle size={15} color="#f43f5e" />
              <span style={{ color: 'var(--text-secondary)' }}>Para revisar:</span>
              <strong style={{ color: '#f43f5e' }}>{missedCount} questões</strong>
            </div>
          )}
        </div>
      </div>

      {/* SUBTAB 1: BANK LIST */}
      {activeSubTab === 'bank' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Filters Bar */}
          <div
            className="glass-panel"
            style={{
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px'
            }}
          >
            {/* Search Input */}
            <div style={{ position: 'relative', flex: '1 1 280px', minWidth: '240px' }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <input
                type="text"
                placeholder="Buscar no enunciado, banca ou explicação..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field"
                style={{ paddingLeft: '38px', width: '100%', fontSize: '0.875rem' }}
              />
            </div>

            {/* Selects */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Subject Filter */}
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.85rem', padding: '8px 12px', minWidth: '150px' }}
              >
                <option value="all">Todas as Disciplinas</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {/* Difficulty Filter */}
              <select
                value={selectedDifficultyFilter}
                onChange={(e) => setSelectedDifficultyFilter(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.85rem', padding: '8px 12px' }}
              >
                <option value="all">Todas as Dificuldades</option>
                <option value="easy">Fácil</option>
                <option value="medium">Médio</option>
                <option value="hard">Difícil</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.85rem', padding: '8px 12px' }}
              >
                <option value="all">Todos os Status</option>
                <option value="unsolved">Não Resolvidas</option>
                <option value="solved">Já Resolvidas</option>
                <option value="wrong">Último Erro</option>
              </select>
            </div>
          </div>

          {/* Results Summary */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {isLoadingQuestions && filteredQuestions.length === 0 ? 'Carregando questões…' : <>Nesta página <strong>{filteredQuestions.length}</strong> de {totalQuestions} questões</>}
            </span>
            {filteredQuestions.length > 0 && (
              <button
                onClick={() => {
                  setActiveSolvingList(filteredQuestions);
                }}
                className="btn btn-ghost"
                style={{ fontSize: '0.85rem', color: 'var(--primary)', gap: '6px' }}
              >
                <Play size={14} fill="currentColor" />
                Resolver estas {filteredQuestions.length} questões
              </button>
            )}
          </div>

          {/* Questions List */}
          {filteredQuestions.length === 0 ? (
            <div
              className="glass-panel"
              style={{
                padding: '60px 20px',
                textAlign: 'center',
                color: 'var(--text-secondary)'
              }}
            >
              <HelpCircle size={48} style={{ margin: '0 auto 16px auto', color: 'var(--text-muted)' }} />
              <h3 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '8px' }}>
                Nenhuma questão encontrada
              </h3>
              <p style={{ fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 20px auto' }}>
                {searchQuery || selectedSubjectFilter !== 'all' || selectedDifficultyFilter !== 'all' || selectedStatusFilter !== 'all'
                  ? 'Tente remover os filtros para visualizar outras questões.'
                  : 'Comece adicionando sua primeira questão manualmente ou importando uma lista de questões.'}
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button onClick={handleOpenNewForm} className="btn btn-primary">
                  <Plus size={16} />
                  Cadastrar Questão
                </button>
                <button onClick={() => setIsImportOpen(true)} className="btn btn-secondary">
                  <Upload size={16} />
                  Importar Questões
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredQuestions.map((q, index) => {
                const subject = subjects.find((s) => s.id === q.subjectId);
                const diff = DIFFICULTY_CONFIG[q.difficulty] || DIFFICULTY_CONFIG.medium;
                const isExpanded = expandedQuestionId === q.id;
                const attemptCount = attemptCountFor(q);
                const lastAttempt = lastAttemptFor(q);
                const correctCount = correctCountFor(q);
                const accuracy = attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : null;

                return (
                  <div
                    key={q.id}
                    className="glass-panel"
                    style={{
                      padding: '18px 22px',
                      transition: 'all var(--transition-normal)',
                      border: isExpanded ? '1px solid var(--primary)' : '1px solid var(--border-subtle)'
                    }}
                  >
                    {/* Header Row */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '12px',
                        cursor: 'pointer'
                      }}
                      onClick={() => toggleExpand(q.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: 'var(--text-muted)',
                            background: 'var(--bg-secondary)',
                            padding: '2px 8px',
                            borderRadius: '4px'
                          }}
                        >
                          #{index + 1}
                        </span>
                        {subject && <SubjectBadge subject={subject} />}
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: diff.color,
                            background: diff.bg,
                            padding: '2px 8px',
                            borderRadius: '4px'
                          }}
                        >
                          {diff.label}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 500,
                            color: 'var(--text-muted)',
                            background: 'var(--bg-secondary)',
                            padding: '2px 8px',
                            borderRadius: '4px'
                          }}
                        >
                          {q.type === 'true_false' ? 'Certo / Errado' : 'Múltipla Escolha'}
                        </span>
                        {q.source && (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-secondary)',
                              fontStyle: 'italic'
                            }}
                          >
                            🏛️ {q.source}
                          </span>
                        )}
                      </div>

                      {/* Status badge & Controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {attemptCount > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: lastAttempt?.isCorrect ? '#10b981' : '#f43f5e',
                              background: lastAttempt?.isCorrect ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                              padding: '3px 8px',
                              borderRadius: '4px'
                            }}
                          >
                            {lastAttempt?.isCorrect ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                            {accuracy}% ({correctCount}/{attemptCount})
                          </div>
                        ) : (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-muted)',
                              background: 'var(--bg-secondary)',
                              padding: '3px 8px',
                              borderRadius: '4px'
                            }}
                          >
                            Não resolvida
                          </span>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSolveSingle(q);
                          }}
                          className="btn btn-primary"
                          style={{ padding: '4px 10px', fontSize: '0.75rem', gap: '4px' }}
                          title="Resolver esta questão"
                        >
                          <Play size={12} fill="currentColor" />
                          Resolver
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditForm(q);
                          }}
                          className="btn btn-ghost"
                          style={{ padding: '6px', color: 'var(--text-secondary)' }}
                          title="Editar questão"
                        >
                          <Edit2 size={15} />
                        </button>

                        <button
                          onClick={(e) => handleDelete(q.id, e)}
                          className="btn btn-ghost"
                          style={{ padding: '6px', color: 'var(--danger)' }}
                          title="Excluir questão"
                        >
                          <Trash2 size={15} />
                        </button>

                        <div style={{ color: 'var(--text-muted)', marginLeft: '4px' }}>
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                      </div>
                    </div>

                    {/* Statement Preview */}
                    <div
                      style={{
                        marginTop: '12px',
                        fontSize: '0.95rem',
                        lineHeight: 1.6,
                        color: 'var(--text-primary)',
                        cursor: 'pointer'
                      }}
                      onClick={() => toggleExpand(q.id)}
                    >
                      {q.statement}
                    </div>

                    {/* Expanded Section */}
                    {isExpanded && (
                      <div
                        style={{
                          marginTop: '18px',
                          paddingTop: '16px',
                          borderTop: '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px'
                        }}
                      >
                        {/* Alternatives */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                            Alternativas:
                          </span>
                          {q.alternatives?.map((alt) => {
                            const isCorrect = alt.letter === q.correctAnswer;
                            return (
                              <div
                                key={alt.letter}
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: '10px',
                                  padding: '10px 14px',
                                  borderRadius: '8px',
                                  background: isCorrect ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-secondary)',
                                  border: isCorrect ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-subtle)'
                                }}
                              >
                                <span
                                  style={{
                                    width: '24px',
                                    height: '24px',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.8rem',
                                    fontWeight: 700,
                                    background: isCorrect ? '#10b981' : 'var(--bg-primary)',
                                    color: isCorrect ? '#ffffff' : 'var(--text-primary)',
                                    flexShrink: 0
                                  }}
                                >
                                  {alt.letter}
                                </span>
                                <div style={{ flex: 1, fontSize: '0.9rem', lineHeight: 1.5 }}>
                                  {alt.text}
                                </div>
                                {isCorrect && (
                                  <span
                                    style={{
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      color: '#10b981',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}
                                  >
                                    <Check size={14} /> Gabarito
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation */}
                        {q.explanation && (
                          <div
                            style={{
                              padding: '12px 16px',
                              borderRadius: '8px',
                              background: 'rgba(99, 102, 241, 0.08)',
                              border: '1px solid rgba(99, 102, 241, 0.2)',
                              fontSize: '0.875rem',
                              lineHeight: 1.6
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontWeight: 700,
                                color: 'var(--primary)',
                                marginBottom: '4px'
                              }}
                            >
                              <Lightbulb size={16} />
                              Comentário / Resolução:
                            </div>
                            <div style={{ color: 'var(--text-secondary)' }}>{q.explanation}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {hasMoreQuestions && <button className="btn btn-secondary" onClick={onLoadMore} disabled={isLoadingQuestions} style={{ alignSelf: 'center' }}>{isLoadingQuestions ? 'Carregando…' : 'Carregar mais questões'}</button>}
        </div>
      )}

      {/* SUBTAB 2: SIMULADO SETUP */}
      {activeSubTab === 'solve_setup' && (
        <div style={{ maxWidth: '700px', margin: '0 auto', width: '100%' }}>
          <div
            className="glass-panel"
            style={{
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff'
                  }}
                >
                  <Zap size={18} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  Configurar Simulado de Treino
                </h3>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
                Selecione os parâmetros desejados para iniciar uma sessão interativa de questões.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Disciplina */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                  Disciplina:
                </label>
                <select
                  value={simuladoSubject}
                  onChange={(e) => setSimuladoSubject(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="all">Todas as Disciplinas (Misto)</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dificuldade */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                  Nível de Dificuldade:
                </label>
                <select
                  value={simuladoDifficulty}
                  onChange={(e) => setSimuladoDifficulty(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="all">Todas as Dificuldades</option>
                  <option value="easy">Fácil</option>
                  <option value="medium">Médio</option>
                  <option value="hard">Difícil</option>
                </select>
              </div>

              {/* Filtro de questões */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                  Modo de Seleção:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setSimuladoFilterType('all')}
                    className="btn"
                    style={{
                      padding: '10px',
                      fontSize: '0.85rem',
                      background: simuladoFilterType === 'all' ? 'var(--primary)' : 'var(--bg-secondary)',
                      color: simuladoFilterType === 'all' ? '#fff' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px'
                    }}
                  >
                    Aleatório Geral
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimuladoFilterType('unsolved')}
                    className="btn"
                    style={{
                      padding: '10px',
                      fontSize: '0.85rem',
                      background: simuladoFilterType === 'unsolved' ? 'var(--primary)' : 'var(--bg-secondary)',
                      color: simuladoFilterType === 'unsolved' ? '#fff' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px'
                    }}
                  >
                    Apenas Novas
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimuladoFilterType('missed')}
                    className="btn"
                    style={{
                      padding: '10px',
                      fontSize: '0.85rem',
                      background: simuladoFilterType === 'missed' ? 'var(--primary)' : 'var(--bg-secondary)',
                      color: simuladoFilterType === 'missed' ? '#fff' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px'
                    }}
                  >
                    Revisar Erros ({missedCount})
                  </button>
                </div>
              </div>

              {/* Quantidade */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                  Quantidade de Questões: ({simuladoCount})
                </label>
                <input
                  type="range"
                  min="3"
                  max={Math.max(10, totalQuestions)}
                  step="1"
                  value={simuladoCount}
                  onChange={(e) => setSimuladoCount(parseInt(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--primary)' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>3 questões</span>
                  <span>{Math.max(10, totalQuestions)} questões</span>
                </div>
              </div>

              {/* Timer Toggle */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  background: 'var(--bg-secondary)',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={18} color="var(--primary)" />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Cronômetro de Simulado</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mede o tempo total gasto na prova</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={timerEnabled}
                  onChange={(e) => setTimerEnabled(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                />
              </div>
            </div>

            {/* Launch Button */}
            <button
              onClick={handleStartSimulado}
              disabled={isStartingSimulation}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '1rem',
                fontWeight: 700,
                gap: '8px',
                boxShadow: '0 4px 16px rgba(99, 102, 241, 0.4)'
              }}
            >
              <Play size={20} fill="currentColor" />
              {isStartingSimulation ? 'Preparando…' : 'Começar Simulado Agora'}
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 3: STATS DASHBOARD */}
      {activeSubTab === 'stats' && (
        <Suspense fallback={<div role="status" className="glass-panel" style={{ padding: 24 }}>Carregando estatísticas…</div>}>
          <QuestionStats questions={questions} subjects={subjects} statistics={questionStats} />
        </Suspense>
      )}

      {/* SUBTAB 4: GUIA DE COLETA & ESTRATÉGIA */}
      {activeSubTab === 'guide' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Hero Banner */}
          <div
            className="glass-panel"
            style={{
              padding: '24px 28px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(99, 102, 241, 0.05) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.25)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <Lightbulb size={24} color="#f59e0b" />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>
                Como Coletar Conteúdo e Questões de Forma Eficiente para seus Estudos
              </h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
              A resolução de questões reais com repetição espaçada é o método com maior comprovação científica para aprovação em concursos e vestibulares. Veja abaixo o método passo a passo para alimentar sua base.
            </p>
          </div>

          {/* 4 Steps Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {/* Step 1 */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  marginBottom: '12px'
                }}
              >
                1
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>
                Onde encontrar questões oficiais
              </h4>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, paddingLeft: '18px', margin: 0 }}>
                <li><strong>PCI Concursos:</strong> Provas anteriores completas em PDF com gabaritos oficiais gratuitos.</li>
                <li><strong>Sites de Bancas:</strong> CEBRASPE/CESPE, FGV, FCC, Vunesp disponibilizam cadernos de provas anteriores.</li>
                <li><strong>Portais de Questões:</strong> QConcursos, Tec Concursos, Gran Cursos.</li>
              </ul>
            </div>

            {/* Step 2 */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  marginBottom: '12px'
                }}
              >
                2
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>
                Como usar o Importador em Lote
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                Basta copiar o texto do PDF da prova e colar no botão <strong>"Importar em Lote"</strong>. Nosso parser inteligente identifica:
              </p>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, paddingLeft: '18px', marginTop: '6px', marginBottom: 0 }}>
                <li>Numeração (1., Questão 2, Q3)</li>
                <li>Alternativas (A, B, C, D, E) ou Certo/Errado</li>
                <li>Linhas de gabarito (ex: <em>Gabarito: C</em>)</li>
              </ul>
            </div>

            {/* Step 3 */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  color: '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  marginBottom: '12px'
                }}
              >
                3
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>
                Engenharia Reversa de Questões
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                Ao errar uma questão, cadastre sempre a <strong>Explicação / Comentário</strong> com a "pegadinha" da banca. Transforme o erro em um Flashcard de fixação rápida para não cair na mesma armadilha.
              </p>
            </div>

            {/* Step 4 */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(236, 72, 153, 0.15)',
                  color: '#ec4899',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  marginBottom: '12px'
                }}
              >
                4
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>
                Ciclo de Treino Recomendado
              </h4>
              <ul style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, paddingLeft: '18px', margin: 0 }}>
                <li><strong>Estudo Inicial:</strong> 15-20 questões por tópico de teoria estudada.</li>
                <li><strong>Fim de Semana:</strong> Simulado de 30-50 questões mistas cronometradas.</li>
                <li><strong>Semana de Revisão:</strong> Filtrar no modo simulado por <em>"Revisar Erros"</em>.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <Suspense fallback={null}>
      <QuestionForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
        editingQuestion={editingQuestion}
        subjects={subjects}
      />

      <QuestionImport
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={async (importedList, onProgress) => {
          await onImportQuestions(importedList, onProgress);
          setIsImportOpen(false);
          setActiveSubTab('bank');
        }}
        subjects={subjects}
      />
      </Suspense>
    </div>
  );
}
