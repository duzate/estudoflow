import React, { useState } from 'react';
import EditalImportModal from './EditalImportModal.jsx';
import {
  ClipboardList,
  BookOpen,
  HelpCircle,
  RotateCcw,
  CheckCircle2,
  Circle,
  Loader2,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Sparkles,
  RefreshCw,
  Edit3,
  Calendar,
  Target,
  TrendingUp,
  Zap
} from 'lucide-react';

const STUDY_PHASE_ICONS = {
  theory: '📖',
  questions: '✍️',
  review: '🔄'
};

function getTopicStatus(topic) {
  const done = [topic.theoryDone, topic.questionsDone, topic.reviewDone].filter(Boolean).length;
  if (done === 3) return { label: 'Dominado', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)' };
  if (done > 0) return { label: 'Em Andamento', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)' };
  return { label: 'Não Iniciado', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.12)', border: 'rgba(107, 114, 128, 0.3)' };
}

function getDisciplineProgress(disc) {
  if (!disc.topics || disc.topics.length === 0) return 0;
  const totalChecks = disc.topics.length * 3;
  const completedChecks = disc.topics.reduce((sum, t) => {
    return sum + (t.theoryDone ? 1 : 0) + (t.questionsDone ? 1 : 0) + (t.reviewDone ? 1 : 0);
  }, 0);
  return Math.round((completedChecks / totalChecks) * 100);
}

function getGlobalProgress(disciplines) {
  if (!disciplines || disciplines.length === 0) return { percent: 0, completed: 0, total: 0 };
  let totalChecks = 0;
  let completedChecks = 0;
  disciplines.forEach((d) => {
    if (d.topics) {
      totalChecks += d.topics.length * 3;
      d.topics.forEach((t) => {
        completedChecks += (t.theoryDone ? 1 : 0) + (t.questionsDone ? 1 : 0) + (t.reviewDone ? 1 : 0);
      });
    }
  });
  return {
    percent: totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0,
    completed: completedChecks,
    total: totalChecks
  };
}

function getDaysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T23:59:59');
  const now = new Date();
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return diff;
}

export default function EditalVerticalizado({ edital, onSaveEdital, onGenerateCycle, subjects, accessToken }) {
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [expandedDisciplines, setExpandedDisciplines] = useState({});
  const [editingDisciplineId, setEditingDisciplineId] = useState(null);
  const [addingTopicTo, setAddingTopicTo] = useState(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');

  const toggleDiscipline = (discId) => {
    setExpandedDisciplines((prev) => ({ ...prev, [discId]: !prev[discId] }));
  };

  const handleToggleCheck = (discIndex, topicIndex, field) => {
    const updated = JSON.parse(JSON.stringify(edital));
    updated.disciplines[discIndex].topics[topicIndex][field] =
      !updated.disciplines[discIndex].topics[topicIndex][field];
    updated.updatedAt = new Date().toISOString();
    onSaveEdital(updated);
  };

  const handleAddTopic = (discIndex) => {
    if (!newTopicTitle.trim()) return;
    const updated = JSON.parse(JSON.stringify(edital));
    updated.disciplines[discIndex].topics.push({
      id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTopicTitle.trim(),
      theoryDone: false,
      questionsDone: false,
      reviewDone: false
    });
    updated.updatedAt = new Date().toISOString();
    onSaveEdital(updated);
    setNewTopicTitle('');
    setAddingTopicTo(null);
  };

  const handleDeleteTopic = (discIndex, topicIndex) => {
    const updated = JSON.parse(JSON.stringify(edital));
    updated.disciplines[discIndex].topics.splice(topicIndex, 1);
    updated.updatedAt = new Date().toISOString();
    onSaveEdital(updated);
  };

  const handleDeleteDiscipline = (discIndex) => {
    if (!confirm(`Excluir a disciplina "${edital.disciplines[discIndex].name}" e todos os seus tópicos?`)) return;
    const updated = JSON.parse(JSON.stringify(edital));
    updated.disciplines.splice(discIndex, 1);
    updated.updatedAt = new Date().toISOString();
    onSaveEdital(updated);
  };

  const handleGenerateCycle = () => {
    if (!edital || !edital.disciplines?.length) return;
    const pendingTopics = edital.disciplines.reduce((sum, d) =>
      sum + (d.topics?.filter((t) => !(t.theoryDone && t.questionsDone && t.reviewDone)).length || 0), 0);
    if (pendingTopics === 0) {
      alert('🎉 Todos os tópicos já estão concluídos! Parabéns!');
      return;
    }
    onGenerateCycle(edital);
  };

  // ========== EMPTY STATE ==========
  if (!edital) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '24px' }}>
        <div
          style={{
            width: '100px',
            height: '100px',
            borderRadius: '28px',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.15))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15)',
            animation: 'pulse 2s ease-in-out infinite'
          }}
        >
          <ClipboardList size={44} color="#6366f1" />
        </div>

        <div style={{ textAlign: 'center', maxWidth: '420px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, marginBottom: '8px' }}>
            Edital <span style={{ color: 'var(--primary)' }}>Verticalizado</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
            Organize o conteúdo programático do seu concurso e acompanhe cada tópico com o checklist de
            <strong> Teoria</strong>, <strong>Questões</strong> e <strong>Revisão</strong>.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setIsImportModalOpen(true)}
          style={{ padding: '14px 28px', fontSize: '1rem', borderRadius: '14px', gap: '10px' }}
        >
          <Sparkles size={20} />
          <span>Criar / Colar Meu Edital</span>
        </button>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center' }}>
          Você pode colar o texto diretamente do PDF do edital ou montar as disciplinas manualmente.
        </p>

        <EditalImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onSaveEdital={onSaveEdital}
          accessToken={accessToken}
        />

        <style>{`
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.05); opacity: 0.85; }
          }
        `}</style>
      </div>
    );
  }

  // ========== MAIN VIEW ==========
  const global = getGlobalProgress(edital.disciplines);
  const daysLeft = getDaysUntil(edital.targetDate);
  const totalTopics = edital.disciplines.reduce((sum, d) => sum + (d.topics?.length || 0), 0);
  const dominatedTopics = edital.disciplines.reduce((sum, d) =>
    sum + (d.topics?.filter((t) => t.theoryDone && t.questionsDone && t.reviewDone).length || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header with Metrics */}
      <div
        className="glass-panel"
        style={{
          padding: '24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '20px'
        }}
      >
        {/* Title & info */}
        <div style={{ flex: '1 1 300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)',
                flexShrink: 0
              }}
            >
              <Target size={22} />
            </div>
            <div>
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 800,
                letterSpacing: '-0.02em'
              }}>
                {edital.title || 'Meu Edital'}
              </h2>
              {edital.targetDate && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={13} />
                  Prova: {new Date(edital.targetDate + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                  {daysLeft !== null && daysLeft > 0 && (
                    <span style={{
                      marginLeft: '6px',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: daysLeft <= 30 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(99, 102, 241, 0.12)',
                      color: daysLeft <= 30 ? '#f43f5e' : '#6366f1',
                      border: `1px solid ${daysLeft <= 30 ? 'rgba(244, 63, 94, 0.3)' : 'rgba(99, 102, 241, 0.3)'}`
                    }}>
                      {daysLeft} dias restantes
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Metric cards */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {/* Global progress */}
          <div style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 20px',
            border: '1px solid var(--border-subtle)',
            minWidth: '130px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: global.percent >= 100 ? '#10b981' : 'var(--primary)' }}>
              {global.percent}%
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Conclusão Global</div>
          </div>

          {/* Topics */}
          <div style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 20px',
            border: '1px solid var(--border-subtle)',
            minWidth: '120px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-cyan)' }}>
              {dominatedTopics}<span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/{totalTopics}</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Tópicos Dominados</div>
          </div>

          {/* Disciplines */}
          <div style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 20px',
            border: '1px solid var(--border-subtle)',
            minWidth: '100px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-amber)' }}>
              {edital.disciplines.length}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Disciplinas</div>
          </div>
        </div>

        {/* Global progress bar */}
        <div style={{ width: '100%', marginTop: '4px' }}>
          <div style={{
            height: '10px',
            background: 'var(--bg-tertiary)',
            borderRadius: '5px',
            overflow: 'hidden',
            position: 'relative'
          }}>
            <div
              style={{
                height: '100%',
                width: `${global.percent}%`,
                background: global.percent >= 100
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : 'linear-gradient(90deg, #6366f1, #8b5cf6, #06b6d4)',
                borderRadius: '5px',
                transition: 'width 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: global.percent > 0 ? '0 0 8px rgba(99, 102, 241, 0.4)' : 'none'
              }}
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          className="btn btn-primary"
          onClick={handleGenerateCycle}
          style={{ gap: '8px' }}
        >
          <Zap size={17} />
          <span>Gerar Ciclo de Estudos a Partir deste Edital</span>
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => setIsImportModalOpen(true)}
          style={{ gap: '8px' }}
        >
          <Edit3 size={16} />
          <span>Editar Edital</span>
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => {
            if (confirm('Tem certeza que deseja excluir o edital inteiro? Esta ação não pode ser desfeita.')) {
              onSaveEdital(null);
            }
          }}
          style={{ gap: '6px', color: 'var(--accent-rose)' }}
        >
          <Trash2 size={15} />
          <span>Excluir Edital</span>
        </button>
      </div>

      {/* Disciplines List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {edital.disciplines.map((disc, dIdx) => {
          const discProgress = getDisciplineProgress(disc);
          const isExpanded = expandedDisciplines[disc.id] !== false; // default expanded
          const topicsDominated = disc.topics?.filter((t) => t.theoryDone && t.questionsDone && t.reviewDone).length || 0;

          return (
            <div
              key={disc.id || dIdx}
              className="glass-panel"
              style={{ overflow: 'hidden', transition: 'all 0.3s ease' }}
            >
              {/* Discipline Header */}
              <div
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  cursor: 'pointer',
                  userSelect: 'none'
                }}
                onClick={() => toggleDiscipline(disc.id)}
              >
                {/* Color indicator */}
                <div style={{
                  width: '6px',
                  height: '40px',
                  borderRadius: '3px',
                  background: disc.color || '#6366f1',
                  flexShrink: 0,
                  boxShadow: `0 0 8px ${disc.color || '#6366f1'}40`
                }} />

                {/* Chevron */}
                <div style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                  {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      fontFamily: 'var(--font-display)',
                      letterSpacing: '-0.01em',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {disc.name}
                    </h3>
                    <span style={{
                      fontSize: '0.7rem',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      background: `${disc.color || '#6366f1'}15`,
                      color: disc.color || '#6366f1',
                      border: `1px solid ${disc.color || '#6366f1'}30`,
                      fontWeight: 600,
                      whiteSpace: 'nowrap'
                    }}>
                      Peso {disc.weight || 3}
                    </span>
                  </div>

                  {/* Mini progress */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      flex: 1,
                      height: '6px',
                      background: 'var(--bg-tertiary)',
                      borderRadius: '3px',
                      overflow: 'hidden',
                      maxWidth: '220px'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${discProgress}%`,
                        background: discProgress >= 100 ? '#10b981' : disc.color || '#6366f1',
                        borderRadius: '3px',
                        transition: 'width 0.4s ease'
                      }} />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {discProgress}% • {topicsDominated}/{disc.topics?.length || 0} tópicos
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                  <button
                    className="btn btn-ghost"
                    onClick={() => handleDeleteDiscipline(dIdx)}
                    style={{ padding: '6px', color: 'var(--accent-rose)' }}
                    title="Excluir disciplina"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Topics Table */}
              {isExpanded && disc.topics && (
                <div style={{
                  borderTop: '1px solid var(--border-subtle)',
                  padding: '0'
                }}>
                  {/* Table Header */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 72px 72px 72px 120px',
                    gap: '0',
                    padding: '10px 20px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    background: 'var(--bg-secondary)',
                    borderBottom: '1px solid var(--border-subtle)'
                  }}>
                    <span>Tópico</span>
                    <span style={{ textAlign: 'center' }}>{STUDY_PHASE_ICONS.theory} Teoria</span>
                    <span style={{ textAlign: 'center' }}>{STUDY_PHASE_ICONS.questions} Questões</span>
                    <span style={{ textAlign: 'center' }}>{STUDY_PHASE_ICONS.review} Revisão</span>
                    <span style={{ textAlign: 'center' }}>Status</span>
                  </div>

                  {/* Topic Rows */}
                  {disc.topics.map((topic, tIdx) => {
                    const status = getTopicStatus(topic);
                    return (
                      <div
                        key={topic.id || tIdx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 72px 72px 72px 120px',
                          gap: '0',
                          padding: '10px 20px',
                          alignItems: 'center',
                          borderBottom: tIdx < disc.topics.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        {/* Topic title + delete */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <span style={{
                            fontSize: '0.88rem',
                            color: status.label === 'Dominado' ? 'var(--text-muted)' : 'var(--text-primary)',
                            textDecoration: status.label === 'Dominado' ? 'line-through' : 'none',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {topic.title}
                          </span>
                          <button
                            onClick={() => handleDeleteTopic(dIdx, tIdx)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: 'var(--text-muted)',
                              opacity: 0.4,
                              padding: '2px',
                              flexShrink: 0,
                              transition: 'opacity 0.15s'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.opacity = 1; e.currentTarget.style.color = '#f43f5e'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.opacity = 0.4; e.currentTarget.style.color = 'var(--text-muted)'; }}
                            title="Excluir tópico"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        {/* Theory checkbox */}
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <button
                            onClick={() => handleToggleCheck(dIdx, tIdx, 'theoryDone')}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: topic.theoryDone ? '#10b981' : 'var(--text-muted)',
                              padding: '4px',
                              transition: 'all 0.2s ease',
                              transform: topic.theoryDone ? 'scale(1.1)' : 'scale(1)'
                            }}
                            title={topic.theoryDone ? 'Desmarcar Teoria' : 'Marcar Teoria como concluída'}
                          >
                            {topic.theoryDone ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                          </button>
                        </div>

                        {/* Questions checkbox */}
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <button
                            onClick={() => handleToggleCheck(dIdx, tIdx, 'questionsDone')}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: topic.questionsDone ? '#10b981' : 'var(--text-muted)',
                              padding: '4px',
                              transition: 'all 0.2s ease',
                              transform: topic.questionsDone ? 'scale(1.1)' : 'scale(1)'
                            }}
                            title={topic.questionsDone ? 'Desmarcar Questões' : 'Marcar Questões como concluídas'}
                          >
                            {topic.questionsDone ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                          </button>
                        </div>

                        {/* Review checkbox */}
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <button
                            onClick={() => handleToggleCheck(dIdx, tIdx, 'reviewDone')}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: topic.reviewDone ? '#10b981' : 'var(--text-muted)',
                              padding: '4px',
                              transition: 'all 0.2s ease',
                              transform: topic.reviewDone ? 'scale(1.1)' : 'scale(1)'
                            }}
                            title={topic.reviewDone ? 'Desmarcar Revisão' : 'Marcar Revisão como concluída'}
                          >
                            {topic.reviewDone ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                          </button>
                        </div>

                        {/* Status badge */}
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            background: status.bg,
                            color: status.color,
                            border: `1px solid ${status.border}`,
                            whiteSpace: 'nowrap'
                          }}>
                            {status.label === 'Dominado' && <span style={{ marginRight: '3px' }}>✓</span>}
                            {status.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Topic Row */}
                  <div style={{ padding: '10px 20px', borderTop: disc.topics.length > 0 ? '1px solid var(--border-subtle)' : 'none' }}>
                    {addingTopicTo === dIdx ? (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={newTopicTitle}
                          onChange={(e) => setNewTopicTitle(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleAddTopic(dIdx); if (e.key === 'Escape') { setAddingTopicTo(null); setNewTopicTitle(''); } }}
                          placeholder="Nome do novo tópico..."
                          className="input-field"
                          style={{ flex: 1, padding: '7px 12px', fontSize: '0.85rem' }}
                          autoFocus
                        />
                        <button className="btn btn-primary" onClick={() => handleAddTopic(dIdx)} style={{ padding: '7px 14px', fontSize: '0.8rem' }}>
                          Adicionar
                        </button>
                        <button className="btn btn-ghost" onClick={() => { setAddingTopicTo(null); setNewTopicTitle(''); }} style={{ padding: '7px' }}>
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-ghost"
                        onClick={() => { setAddingTopicTo(dIdx); setNewTopicTitle(''); }}
                        style={{ fontSize: '0.82rem', gap: '6px', color: 'var(--text-secondary)' }}
                      >
                        <Plus size={14} />
                        <span>Adicionar tópico</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Import Modal (for editing) */}
      <EditalImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSaveEdital={onSaveEdital}
        initialData={edital}
        accessToken={accessToken}
      />
    </div>
  );
}
