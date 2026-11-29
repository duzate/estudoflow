import React from 'react';
import { 
  Flame, 
  Clock, 
  Target, 
  TrendingUp, 
  Layers, 
  Calendar, 
  Play, 
  CheckCircle2, 
  Award,
  Sparkles,
  Focus
} from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';
import DashboardCycleWidget from '../Cycle/DashboardCycleWidget.jsx';

export default function GoalsTracker({
  todayMinutes,
  dailyGoalMinutes,
  streak,
  logs,
  subjects,
  exams,
  cards,
  cycleBlocks = [],
  cycleState = null,
  onStartCycleBlock = () => {},
  onAdvanceCycleBlock = () => {},
  onNavigate,
  onStartRecommendedFocus = () => {},
  focusDuration = 25,
  recommendedBlock = null
}) {
  const goalPercentage = Math.min(100, Math.round((todayMinutes / (dailyGoalMinutes || 1)) * 100));

  // Calculate subject study time distribution from logs
  const subjectDistribution = subjects.map((sub) => {
    const totalMinutes = logs
      .filter((log) => log.subjectId === sub.id)
      .reduce((sum, log) => sum + (log.minutes || 0), 0);
    return {
      ...sub,
      totalMinutes
    };
  });

  const totalAllTimeMinutes = logs.reduce((sum, log) => sum + (log.minutes || 0), 0);
  const totalAllTimeHours = (totalAllTimeMinutes / 60).toFixed(1);

  // Next upcoming exam
  const upcomingExams = [...exams]
    .filter((e) => new Date(e.targetDate).getTime() > Date.now())
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());
  const nextExam = upcomingExams[0];
  const recommendedSubject = subjects.find((subject) => subject.id === recommendedBlock?.subjectId);

  const getDaysUntil = (dateStr) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1080px', margin: '0 auto' }}>
      {/* Welcome Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '28px',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.1))',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '6px' }}>
            <Sparkles size={16} />
            <span>PAINEL DE PRODUTIVIDADE</span>
          </div>
          <h2 style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            Olá, Estudante! Pronto para focar hoje?
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '4px' }}>
            Você já acumulou <strong>{totalAllTimeHours}h de estudo líquido</strong> registradas no EstudoFlow.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', minWidth: '220px' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Próxima ação</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600, textAlign: 'right' }}>{recommendedSubject ? recommendedSubject.name + ' · ' + (recommendedBlock.defaultStudyType || 'teoria') : 'Escolha uma disciplina e comece'}</span>
          <button onClick={onStartRecommendedFocus} className="btn btn-primary" style={{ padding: '12px 20px', fontSize: '0.95rem' }}>
            <Focus size={18} />
            <span>Iniciar foco · {focusDuration} min</span>
          </button>
        </div>
      </div>

      {/* Featured Study Cycle Widget from Estudei */}
      {cycleBlocks.length > 0 && cycleState && (
        <DashboardCycleWidget
          blocks={cycleBlocks}
          state={cycleState}
          subjects={subjects}
          onStartBlock={onStartCycleBlock}
          onAdvanceBlock={onAdvanceCycleBlock}
          onNavigateToCycle={() => onNavigate('cycle')}
        />
      )}

      {/* Top 4 KPI Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        {/* Daily Goal Card */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Meta Diária de Foco
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
              <Target size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {todayMinutes}m
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              / {dailyGoalMinutes}m
            </span>
          </div>
          <div style={{ marginTop: '12px' }}>
            <div style={{ height: '8px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${goalPercentage}%`,
                  background: goalPercentage >= 100 ? 'var(--accent-emerald)' : 'var(--primary)',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginTop: '6px' }}>
              {goalPercentage >= 100 ? '🎉 Parabéns! Meta de hoje batida!' : `${dailyGoalMinutes - todayMinutes}m restantes para bater a meta`}
            </span>
          </div>
        </div>

        {/* Streak Card */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ofensiva de Estudos
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Flame size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: '#f59e0b' }}>
              {streak} {streak === 1 ? 'Dia' : 'Dias'}
            </span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Estudo consistente todos os dias ativa a consolidação na memória de longo prazo.
          </p>
        </div>

        {/* Next Exam Card */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Próxima Avaliação
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
              <Calendar size={18} />
            </div>
          </div>
          {nextExam ? (
            <div>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {nextExam.title}
              </span>
              <span style={{ fontSize: '0.9rem', color: 'var(--accent-rose)', fontWeight: 700, display: 'block', marginTop: '4px' }}>
                em {getDaysUntil(nextExam.targetDate)} dias
              </span>
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Nenhuma prova agendada.</p>
          )}
        </div>

        {/* Flashcards Ready */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Flashcards Ativos
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
              <Layers size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-emerald)' }}>
              {cards.length}
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              cartas criadas
            </span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Revisões ativas programadas pelo algoritmo de repetição espaçada.
          </p>
        </div>
      </div>

      {/* Two Column Section: Subject Distribution & Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Subject Time Distribution */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} color="var(--primary)" />
            <span>Tempo Dedicado por Disciplina</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {subjectDistribution.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                Nenhuma disciplina cadastrada ainda.
              </p>
            ) : (
              subjectDistribution.map((sub) => {
                const pct = totalAllTimeMinutes > 0 ? Math.round((sub.totalMinutes / totalAllTimeMinutes) * 100) : 0;
                return (
                  <div key={sub.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.85rem' }}>
                      <SubjectBadge subject={sub} size="sm" />
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {sub.totalMinutes} min ({pct}%)
                      </span>
                    </div>
                    <div style={{ height: '6px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: sub.color || 'var(--primary)',
                          transition: 'width 0.4s ease'
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Study Sessions Logs */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-display)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} color="var(--primary)" />
            <span>Sessões Recentes Concluídas</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {logs.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                Nenhuma sessão registrada ainda. Inicie um Pomodoro para começar!
              </p>
            ) : (
              logs.slice(-5).reverse().map((log, idx) => {
                const sub = subjects.find((s) => s.id === log.subjectId);
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CheckCircle2 size={16} color="var(--accent-emerald)" />
                      <div>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          +{log.minutes} min de foco
                        </span>
                        <span style={{ display: 'block', fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                          {new Date(log.completedAt || log.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} • {log.date}
                        </span>
                      </div>
                    </div>
                    <SubjectBadge subject={sub} size="sm" />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
