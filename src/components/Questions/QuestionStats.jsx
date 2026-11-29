import React from 'react';
import {
  BarChart3,
  Target,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Award,
  BookOpen,
  Zap
} from 'lucide-react';

const DIFFICULTY_LABELS = {
  easy: { label: 'Fácil', color: '#10b981' },
  medium: { label: 'Médio', color: '#f59e0b' },
  hard: { label: 'Difícil', color: '#f43f5e' }
};

export default function QuestionStats({ questions, subjects, statistics }) {
  const totalQuestions = statistics?.totalQuestions ?? questions.length;
  const attemptedCount = totalQuestions - (statistics?.notAttemptedCount ?? questions.filter((q) => !(q.attemptCount ?? q.attempts?.length)).length);
  const totalAttempts = statistics?.totalAttempts ?? questions.reduce((sum, q) => sum + (q.attemptCount ?? q.attempts?.length ?? 0), 0);
  const totalCorrect = statistics?.totalCorrect ?? questions.reduce((sum, q) => sum + (q.correctCount ?? q.attempts?.filter((a) => a.isCorrect).length ?? 0), 0);
  const accuracyPercent = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const subjectStats = statistics?.subjectStats ?? questions.reduce((result, q) => {
    const key = q.subjectId || '';
    const item = result[key] || (result[key] = { total: 0, attempted: 0, correct: 0, totalAttempts: 0 });
    const attempts = q.attemptCount ?? q.attempts?.length ?? 0;
    item.total++; item.attempted += attempts > 0 ? 1 : 0; item.totalAttempts += attempts;
    item.correct += q.correctCount ?? q.attempts?.filter((a) => a.isCorrect).length ?? 0;
    return result;
  }, {});
  const diffStats = statistics?.difficultyStats ?? questions.reduce((result, q) => {
    const key = q.difficulty || 'medium'; const item = result[key] || (result[key] = { total: 0, correct: 0, attempts: 0 });
    item.total++; item.attempts += q.attemptCount ?? q.attempts?.length ?? 0; item.correct += q.correctCount ?? q.attempts?.filter((a) => a.isCorrect).length ?? 0; return result;
  }, { easy: { total: 0, correct: 0, attempts: 0 }, medium: { total: 0, correct: 0, attempts: 0 }, hard: { total: 0, correct: 0, attempts: 0 } });
  const missed = statistics?.missedQuestions ?? questions.filter((q) => q.lastAttempt ? !q.lastAttempt.isCorrect : q.attempts?.length && !q.attempts.at(-1).isCorrect);
  const notAttemptedCount = statistics?.notAttemptedCount ?? questions.filter((q) => !(q.attemptCount ?? q.attempts?.length)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Main metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
        {/* Total questions */}
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.15))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 10px auto'
          }}>
            <BookOpen size={22} color="#6366f1" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--primary)' }}>
            {totalQuestions}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Total de Questões</div>
        </div>

        {/* Attempted */}
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(20, 184, 166, 0.15))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 10px auto'
          }}>
            <Zap size={22} color="#06b6d4" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: '#06b6d4' }}>
            {totalAttempts}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Resoluções Totais</div>
        </div>

        {/* Accuracy */}
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: `linear-gradient(135deg, ${accuracyPercent >= 70 ? 'rgba(16, 185, 129, 0.15)' : accuracyPercent >= 50 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(244, 63, 94, 0.15)'}, transparent)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 10px auto'
          }}>
            <Target size={22} color={accuracyPercent >= 70 ? '#10b981' : accuracyPercent >= 50 ? '#f59e0b' : '#f43f5e'} />
          </div>
          <div style={{
            fontSize: '1.8rem',
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            color: accuracyPercent >= 70 ? '#10b981' : accuracyPercent >= 50 ? '#f59e0b' : '#f43f5e'
          }}>
            {accuracyPercent}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Taxa de Acerto</div>
        </div>

        {/* Pending */}
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(251, 191, 36, 0.15))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 10px auto'
          }}>
            <TrendingUp size={22} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: '#f59e0b' }}>
            {notAttemptedCount}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Não Resolvidas</div>
        </div>
      </div>

      {/* Per-subject breakdown */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{
          fontSize: '1.1rem',
          fontWeight: 700,
          fontFamily: 'var(--font-display)',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <BarChart3 size={20} color="var(--primary)" />
          Desempenho por Disciplina
        </h3>

        {Object.keys(subjectStats).length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Nenhuma questão cadastrada ainda.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(subjectStats).map(([subId, stats]) => {
              const sub = subjects.find((s) => s.id === subId);
              const pct = stats.totalAttempts > 0 ? Math.round((stats.correct / stats.totalAttempts) * 100) : 0;
              const barWidth = stats.totalAttempts > 0 ? pct : 0;

              return (
                <div key={subId}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: sub?.color || '#6366f1',
                        flexShrink: 0
                      }} />
                      <span style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '250px'
                      }}>
                        {sub?.name || subId}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <span>{stats.total} questões</span>
                      <span style={{
                        fontWeight: 700,
                        color: pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : stats.totalAttempts > 0 ? '#f43f5e' : 'var(--text-muted)'
                      }}>
                        {stats.totalAttempts > 0 ? `${pct}% acerto` : 'Sem tentativas'}
                      </span>
                    </div>
                  </div>
                  <div style={{
                    height: '8px',
                    background: 'var(--bg-tertiary)',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${barWidth}%`,
                      background: `linear-gradient(90deg, ${sub?.color || '#6366f1'}, ${sub?.color || '#6366f1'}aa)`,
                      borderRadius: '4px',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Per-difficulty breakdown */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{
          fontSize: '1.1rem',
          fontWeight: 700,
          fontFamily: 'var(--font-display)',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Award size={20} color="var(--accent-amber)" />
          Desempenho por Dificuldade
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {Object.entries(diffStats).map(([key, stats]) => {
            const info = DIFFICULTY_LABELS[key];
            const pct = stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;

            return (
              <div key={key} style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-subtle)',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  background: `${info.color}15`,
                  color: info.color,
                  border: `1px solid ${info.color}30`,
                  display: 'inline-block',
                  marginBottom: '10px'
                }}>
                  {info.label}
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                  {stats.attempts > 0 ? `${pct}%` : '—'}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {stats.total} questões • {stats.attempts} tentativas
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missed questions */}
      {missed.length > 0 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{
            fontSize: '1.1rem',
            fontWeight: 700,
            fontFamily: 'var(--font-display)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <XCircle size={20} color="#f43f5e" />
            Questões para Revisar ({missed.length})
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            Questões em que sua última tentativa foi incorreta. Priorize a revisão destes temas.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {missed.slice(0, 10).map((q) => {
              const sub = subjects.find((s) => s.id === q.subjectId);
              const lastAttempt = q.lastAttempt || q.attempts?.at(-1) || {};
              return (
                <div key={q.id} style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: 'rgba(244, 63, 94, 0.04)',
                  border: '1px solid rgba(244, 63, 94, 0.1)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{
                    width: '6px',
                    height: '100%',
                    minHeight: '30px',
                    borderRadius: '3px',
                    background: sub?.color || '#f43f5e',
                    flexShrink: 0
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: '0.85rem',
                      lineHeight: 1.4,
                      marginBottom: '4px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {q.statement}
                    </p>
                    <div style={{ display: 'flex', gap: '10px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      <span>{sub?.name}</span>
                      <span>•</span>
                      <span style={{ color: '#f43f5e' }}>Respondeu: {lastAttempt.selectedAnswer}</span>
                      <span style={{ color: '#10b981' }}>Correta: {q.correctAnswer}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {missed.length > 10 && (
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', padding: '6px' }}>
                ... e mais {missed.length - 10} questões
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
