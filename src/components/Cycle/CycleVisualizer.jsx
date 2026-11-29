import React from 'react';
import { 
  Play, 
  SkipForward, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  Repeat, 
  BookOpen, 
  FileText, 
  HelpCircle,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';

const STUDY_TYPE_LABELS = {
  teoria: { label: 'Teoria', icon: '📖', color: 'var(--primary)' },
  questoes: { label: 'Questões', icon: '✍️', color: 'var(--accent-emerald)' },
  revisao: { label: 'Revisão', icon: '🔄', color: 'var(--accent-amber)' }
};

export default function CycleVisualizer({
  blocks,
  state,
  subjects,
  onStartBlock,
  onAdvanceBlock,
  onPreviousBlock,
  onResetRound
}) {
  const currentBlockIndex = state.currentBlockIndex || 0;
  const currentBlock = blocks[currentBlockIndex] || blocks[0];
  const activeSubject = subjects.find((s) => s.id === currentBlock?.subjectId);

  // Calculate cycle round progress
  const totalCycleMinutes = blocks.reduce((sum, b) => sum + (b.targetMinutes || 0), 0);
  
  // Minutes completed prior to current block in current round
  let minutesCompletedInRound = 0;
  for (let i = 0; i < currentBlockIndex; i++) {
    minutesCompletedInRound += blocks[i].targetMinutes;
  }
  minutesCompletedInRound += Math.min(currentBlock?.targetMinutes || 0, state.currentBlockMinutesCompleted || 0);

  const roundPercentage = totalCycleMinutes > 0
    ? Math.min(100, Math.round((minutesCompletedInRound / totalCycleMinutes) * 100))
    : 0;

  const currentBlockProgress = currentBlock?.targetMinutes > 0
    ? Math.min(100, Math.round(((state.currentBlockMinutesCompleted || 0) / currentBlock.targetMinutes) * 100))
    : 0;

  const currentBlockRemaining = Math.max(0, (currentBlock?.targetMinutes || 60) - (state.currentBlockMinutesCompleted || 0));

  const typeInfo = STUDY_TYPE_LABELS[currentBlock?.defaultStudyType || 'teoria'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Active Block Hero Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '28px',
          background: `linear-gradient(135deg, ${activeSubject?.color || 'var(--primary)'}18, rgba(17, 24, 39, 0.9))`,
          border: `1px solid ${activeSubject?.color || 'var(--primary)'}40`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: `0 8px 32px ${activeSubject?.color || 'var(--primary)'}20`
        }}
      >
        <div style={{ flex: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '4px 10px',
                borderRadius: '9999px',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)'
              }}
            >
              Bloco {currentBlockIndex + 1} de {blocks.length}
            </span>

            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '9999px',
                background: `${typeInfo.color}20`,
                color: typeInfo.color,
                border: `1px solid ${typeInfo.color}40`
              }}
            >
              {typeInfo.icon} {typeInfo.label}
            </span>

            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Volta nº {state.completedCyclesCount + 1}
            </span>
          </div>

          <h2 style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
            {activeSubject?.name || 'Matéria do Ciclo'}
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginTop: '12px' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                Progresso no Bloco
              </span>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {state.currentBlockMinutesCompleted || 0}m <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>/ {currentBlock?.targetMinutes}m</span>
              </p>
            </div>

            <div style={{ width: '1px', height: '28px', background: 'var(--border-subtle)' }} />

            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                Tempo Restante
              </span>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color: activeSubject?.color || 'var(--primary)' }}>
                {currentBlockRemaining} min
              </p>
            </div>
          </div>

          {/* Block progress bar */}
          <div style={{ marginTop: '16px', maxWidth: '420px' }}>
            <div style={{ height: '8px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${currentBlockProgress}%`,
                  background: activeSubject?.color || 'var(--primary)',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '220px' }}>
          <button
            onClick={() => onStartBlock(currentBlock, activeSubject)}
            className="btn btn-primary"
            style={{
              padding: '14px 24px',
              fontSize: '1rem',
              background: `linear-gradient(135deg, ${activeSubject?.color || 'var(--primary)'}, var(--accent-violet))`
            }}
          >
            <Play size={20} fill="#ffffff" />
            <span>Estudar Bloco Agora</span>
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onAdvanceBlock}
              className="btn btn-secondary"
              style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }}
              title="Avançar para a próxima matéria da sequência"
            >
              <SkipForward size={16} />
              <span>Avançar Bloco</span>
            </button>

            <button
              onClick={() => {
                if (window.confirm('Reiniciar o progresso desta volta do ciclo?')) {
                  onResetRound();
                }
              }}
              className="btn btn-ghost"
              style={{ padding: '10px' }}
              title="Reiniciar volta para o primeiro bloco"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Cycle Round Overall Progress Card */}
      <div className="glass-panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Repeat size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              Progresso da Volta Atual ({roundPercentage}%)
            </h3>
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {minutesCompletedInRound}m de {totalCycleMinutes}m concluídos ({(totalCycleMinutes / 60).toFixed(1)}h total)
          </span>
        </div>

        <div style={{ height: '10px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '5px', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${roundPercentage}%`,
              background: 'linear-gradient(90deg, var(--primary), var(--accent-cyan))',
              transition: 'width 0.4s ease'
            }}
          />
        </div>
      </div>

      {/* Visual Step-by-Step Sequence Track */}
      <div>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-display)', marginBottom: '16px' }}>
          Trilha Contínua de Disciplinas
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          {blocks.map((block, idx) => {
            const sub = subjects.find((s) => s.id === block.subjectId);
            const isCurrent = idx === currentBlockIndex;
            const isCompleted = idx < currentBlockIndex;
            const blockType = STUDY_TYPE_LABELS[block.defaultStudyType || 'teoria'];

            return (
              <div
                key={block.id || idx}
                className="glass-panel"
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: isCurrent
                    ? `2px solid ${sub?.color || 'var(--primary)'}`
                    : '1px solid var(--border-subtle)',
                  backgroundColor: isCurrent ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                  boxShadow: isCurrent ? `0 0 20px ${sub?.color || 'var(--primary)'}30` : 'var(--shadow-sm)',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: isCurrent ? sub?.color : 'var(--text-muted)'
                      }}
                    >
                      Passo {idx + 1}
                    </span>

                    {isCompleted ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--accent-emerald)', fontSize: '0.75rem', fontWeight: 700 }}>
                        <CheckCircle2 size={13} />
                        Feito
                      </span>
                    ) : isCurrent ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: '#ffffff',
                          background: sub?.color || 'var(--primary)',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}
                      >
                        ● Ativo
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Aguardando
                      </span>
                    )}
                  </div>

                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {sub?.name || 'Disciplina'}
                  </h4>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <Clock size={13} />
                    <span>{block.targetMinutes} minutos</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}>
                  <span style={{ color: blockType.color, fontWeight: 600 }}>
                    {blockType.icon} {blockType.label}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Peso {block.weight}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
