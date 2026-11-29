import React, { useState } from 'react';
import { 
  Repeat, 
  Settings2, 
  PieChart, 
  BookOpen, 
  FileText, 
  HelpCircle, 
  Lightbulb,
  Award
} from 'lucide-react';
import CycleVisualizer from './CycleVisualizer.jsx';
import CycleConfigModal from './CycleConfigModal.jsx';
import SubjectBadge from '../SubjectBadge.jsx';

export default function CyclePage({
  blocks,
  state,
  subjects,
  logs,
  onStartBlock,
  onAdvanceBlock,
  onPreviousBlock,
  onResetRound,
  onSaveCycle
}) {
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  // Calculate Cognitive Balance (Teoria vs Questoes vs Revisao) from all logs
  const typeMinutes = logs.reduce(
    (acc, log) => {
      const type = log.studyType || 'teoria';
      acc[type] = (acc[type] || 0) + (log.minutes || 0);
      return acc;
    },
    { teoria: 0, questoes: 0, revisao: 0 }
  );

  const totalTypeMinutes = typeMinutes.teoria + typeMinutes.questoes + typeMinutes.revisao || 1;
  const pctTeoria = Math.round((typeMinutes.teoria / totalTypeMinutes) * 100);
  const pctQuestoes = Math.round((typeMinutes.questoes / totalTypeMinutes) * 100);
  const pctRevisao = Math.round((typeMinutes.revisao / totalTypeMinutes) * 100);

  const totalCycleMinutes = blocks.reduce((sum, b) => sum + (b.targetMinutes || 0), 0);
  const totalCycleHours = (totalCycleMinutes / 60).toFixed(1);

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '4px' }}>
            <Repeat size={16} />
            <span>MÉTODO ESTUDEI DE ALTO DESEMPENHO</span>
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            Ciclo de Estudos Inteligente
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Alternância contínua de matérias baseada em peso e dificuldade. Sem prazos perdidos ou frustração de grade fixa.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={() => setIsConfigOpen(true)} className="btn btn-secondary">
            <Settings2 size={16} />
            <span>Configurar Ciclo</span>
          </button>
        </div>
      </div>

      {/* Main Cycle Visualizer Component */}
      <CycleVisualizer
        blocks={blocks}
        state={state}
        subjects={subjects}
        onStartBlock={onStartBlock}
        onAdvanceBlock={onAdvanceBlock}
        onPreviousBlock={onPreviousBlock}
        onResetRound={onResetRound}
      />

      {/* Two Column Footer: Cognitive Balance & High Performance Advice */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Cognitive Balance Breakdown */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <PieChart size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              Equilíbrio Cognitivo de Estudo
            </h3>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Distribuição do seu tempo total de estudo registrado entre teoria, prática e revisões.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--primary)' }}>📖 Teoria & Aulas</span>
                <span style={{ fontWeight: 700 }}>{typeMinutes.teoria} min ({pctTeoria}%)</span>
              </div>
              <div style={{ height: '8px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pctTeoria}%`, background: 'var(--primary)', transition: 'width 0.4s ease' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--accent-emerald)' }}>✍️ Resolução de Questões</span>
                <span style={{ fontWeight: 700 }}>{typeMinutes.questoes} min ({pctQuestoes}%)</span>
              </div>
              <div style={{ height: '8px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pctQuestoes}%`, background: 'var(--accent-emerald)', transition: 'width 0.4s ease' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: 'var(--accent-amber)' }}>🔄 Revisão & Mapas</span>
                <span style={{ fontWeight: 700 }}>{typeMinutes.revisao} min ({pctRevisao}%)</span>
              </div>
              <div style={{ height: '8px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pctRevisao}%`, background: 'var(--accent-amber)', transition: 'width 0.4s ease' }} />
              </div>
            </div>
          </div>
        </div>

        {/* High Performance Study Insight Box */}
        <div
          className="glass-panel"
          style={{
            padding: '24px',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(99, 102, 241, 0.06))',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '16px'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f59e0b', marginBottom: '10px' }}>
              <Lightbulb size={18} />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                Dica de Ouro do Método de Ciclos
              </h3>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: '12px' }}>
              <strong>Nunca pule um bloco porque "não deu tempo hoje":</strong> O segredo do ciclo é que ele nunca atrasa. Se você só tem 20 minutos disponíveis, estude 20 minutos. O cronômetro salva seu progresso e você continua de onde parou amanhã.
            </p>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Para concursos e vestibulares de alta concorrência, o método recomenda manter blocos entre <strong>45 a 90 minutos</strong> por disciplina, alternando matérias exatas com humanas para evitar fadiga mental.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
            <Award size={18} color="#f59e0b" />
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Metodologia inspirada em Alexandre Meirelles e Estudei.com.br
            </span>
          </div>
        </div>
      </div>

      <CycleConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        cycleBlocks={blocks}
        subjects={subjects}
        onSaveCycle={onSaveCycle}
      />
    </div>
  );
}
