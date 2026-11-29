import React from 'react';
import { Play, SkipForward, ArrowRight, Repeat, Clock } from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';

const STUDY_TYPE_LABELS = {
  teoria: { label: 'Teoria', icon: '📖', color: 'var(--primary)' },
  questoes: { label: 'Questões', icon: '✍️', color: 'var(--accent-emerald)' },
  revisao: { label: 'Revisão', icon: '🔄', color: 'var(--accent-amber)' }
};

export default function DashboardCycleWidget({
  blocks,
  state,
  subjects,
  onStartBlock,
  onAdvanceBlock,
  onNavigateToCycle
}) {
  if (!blocks || blocks.length === 0) return null;

  const currentBlockIndex = state.currentBlockIndex || 0;
  const currentBlock = blocks[currentBlockIndex] || blocks[0];
  const activeSubject = subjects.find((s) => s.id === currentBlock?.subjectId);

  const targetMinutes = currentBlock?.targetMinutes || 60;
  const completedMinutes = state.currentBlockMinutesCompleted || 0;
  const remainingMinutes = Math.max(0, targetMinutes - completedMinutes);
  const progressPercent = Math.min(100, Math.round((completedMinutes / targetMinutes) * 100));

  const typeInfo = STUDY_TYPE_LABELS[currentBlock?.defaultStudyType || 'teoria'];

  // Next up in cycle
  const nextBlock1 = blocks[(currentBlockIndex + 1) % blocks.length];
  const nextSub1 = subjects.find((s) => s.id === nextBlock1?.subjectId);

  const nextBlock2 = blocks[(currentBlockIndex + 2) % blocks.length];
  const nextSub2 = subjects.find((s) => s.id === nextBlock2?.subjectId);

  return (
    <div
      className="glass-panel"
      style={{
        padding: '24px',
        border: `1px solid ${activeSubject?.color || 'var(--primary)'}35`,
        background: `linear-gradient(135deg, ${activeSubject?.color || 'var(--primary)'}12, var(--bg-card))`,
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              padding: '6px',
              borderRadius: '8px',
              backgroundColor: `${activeSubject?.color || 'var(--primary)'}25`,
              color: activeSubject?.color || 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Repeat size={16} />
          </div>
          <div>
            <span style={{ fontSize: '0.725rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
              Ciclo de Estudos • Matéria da Vez
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Bloco {currentBlockIndex + 1} de {blocks.length} (Volta #{state.completedCyclesCount + 1})
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onNavigateToCycle}
          className="btn btn-ghost"
          style={{ padding: '4px 10px', fontSize: '0.8rem', color: 'var(--primary)' }}
        >
          <span>Ver Ciclo Completo</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Main Block Content & Quick Action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ flex: 1, minWidth: '260px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <SubjectBadge subject={activeSubject} size="md" />
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '9999px',
                background: `${typeInfo.color}15`,
                color: typeInfo.color,
                border: `1px solid ${typeInfo.color}30`
              }}
            >
              {typeInfo.icon} {typeInfo.label}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '6px' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              Faltam {remainingMinutes} min
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              ({completedMinutes}m concluídos de {targetMinutes}m)
            </span>
          </div>

          {/* Progress bar */}
          <div style={{ height: '6px', width: '100%', maxWidth: '380px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden', marginTop: '8px' }}>
            <div
              style={{
                height: '100%',
                width: `${progressPercent}%`,
                background: activeSubject?.color || 'var(--primary)',
                transition: 'width 0.4s ease'
              }}
            />
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => onStartBlock(currentBlock, activeSubject)}
            className="btn btn-primary"
            style={{ padding: '10px 20px', fontSize: '0.925rem' }}
          >
            <Play size={16} fill="#ffffff" />
            <span>Iniciar Pomodoro</span>
          </button>

          <button
            onClick={onAdvanceBlock}
            className="btn btn-secondary"
            style={{ padding: '10px', borderRadius: 'var(--radius-md)' }}
            title="Avançar para o próximo bloco da sequência"
          >
            <SkipForward size={16} />
          </button>
        </div>
      </div>

      {/* Up Next Mini Queue */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}
      >
        <span style={{ fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '0.7rem' }}>
          Próximos na fila:
        </span>
        {nextSub1 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: nextSub1.color }} />
            <span>{nextSub1.name} ({nextBlock1.targetMinutes}m)</span>
          </span>
        )}
        {nextSub2 && (
          <>
            <span>→</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: nextSub2.color }} />
              <span>{nextSub2.name} ({nextBlock2.targetMinutes}m)</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
