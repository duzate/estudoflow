import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Focus, Minimize2 } from 'lucide-react';
import { sound } from '../../services/audio.js';
import confetti from 'canvas-confetti';
import SubjectBadge from '../SubjectBadge.jsx';
import { StorageService } from '../../services/storage.js';

export default function PomodoroTimer({
  settings,
  subjects,
  activeSubjectId,
  setActiveSubjectId,
  studyType = 'teoria',
  setStudyType = () => {},
  activeCycleBlock = null,
  cycleState = null,
  onAdvanceCycleBlock = () => {},
  onCompleteSession,
  onReviewMistakes = () => {}
}) {
  const [restoredSession] = useState(() => StorageService.getFocusSession());
  const [mode, setMode] = useState(() => restoredSession?.mode || 'focus');
  const [timeLeft, setTimeLeft] = useState(() => restoredSession?.timeLeft ?? settings.pomodoroMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [cycleCount, setCycleCount] = useState(() => restoredSession?.cycleCount || 0);
  const [sessionGoal, setSessionGoal] = useState(() => restoredSession?.sessionGoal || '');
  const [focusMode, setFocusMode] = useState(() => restoredSession?.focusMode || false);
  const [lastCompletedGoal, setLastCompletedGoal] = useState(() => restoredSession?.lastCompletedGoal || '');
  const timerRef = useRef(null);
  const didRestoreTimer = useRef(Boolean(restoredSession));
  const currentSessionRef = useRef(null);

  const hasSessionProgress = Boolean(isRunning || mode !== 'focus' || timeLeft < settings.pomodoroMinutes * 60 || sessionGoal || focusMode || lastCompletedGoal || cycleCount > 0);
  currentSessionRef.current = { mode, timeLeft, cycleCount, sessionGoal, focusMode, lastCompletedGoal, hasProgress: hasSessionProgress };

  useEffect(() => {
    const snapshot = { mode, timeLeft, isRunning, cycleCount, sessionGoal, focusMode, lastCompletedGoal, updatedAt: Date.now() };
    const hasProgress = Boolean(isRunning || mode !== 'focus' || timeLeft < settings.pomodoroMinutes * 60 || sessionGoal || focusMode || lastCompletedGoal || cycleCount > 0);
    if (hasProgress) StorageService.saveFocusSession(snapshot);
    else StorageService.clearFocusSession();
    currentSessionRef.current = { ...snapshot, hasProgress };
  }, [mode, timeLeft, isRunning, cycleCount, sessionGoal, focusMode, lastCompletedGoal, settings.pomodoroMinutes]);

  useEffect(() => () => {
    const current = currentSessionRef.current;
    if (current?.hasProgress) StorageService.saveFocusSession({ ...current, isRunning: false, updatedAt: Date.now() });
    else StorageService.clearFocusSession();
  }, []);

  // Update timeLeft when settings change if not running
  useEffect(() => {
    if (!isRunning) {
      if (didRestoreTimer.current) { didRestoreTimer.current = false; return; }
      if (mode === 'focus') setTimeLeft(settings.pomodoroMinutes * 60);
      if (mode === 'shortBreak') setTimeLeft(settings.shortBreakMinutes * 60);
      if (mode === 'longBreak') setTimeLeft(settings.longBreakMinutes * 60);
    }
  }, [settings, mode, isRunning]);

  // Update browser tab title
  useEffect(() => {
    const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const secs = (timeLeft % 60).toString().padStart(2, '0');
    const modeName = mode === 'focus' ? 'Foco' : 'Pausa';
    document.title = isRunning ? `(${mins}:${secs}) ${modeName} - EstudoFlow` : 'EstudoFlow — Hub de Estudos';
    return () => { if (!isRunning) document.title = 'EstudoFlow — Hub de Estudos'; };
  }, [timeLeft, isRunning, mode]);

  // Countdown updates state only; completion runs in a separate effect.
  useEffect(() => {
    if (!isRunning || timeLeft <= 0) return undefined;
    timerRef.current = setInterval(() => setTimeLeft((remaining) => Math.max(0, remaining - 1)), 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, timeLeft > 0]);

  useEffect(() => {
    if (isRunning && timeLeft === 0) handleModeCompletion();
  }, [isRunning, timeLeft]);

  useEffect(() => {
    if (!focusMode) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setFocusMode(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode]);

  const handleModeCompletion = () => {
    setIsRunning(false);

    if (mode === 'focus') {
      if (settings.soundEnabled) sound.playFocusComplete();
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {
        // Confetti fallback
      }

      const newCycle = cycleCount + 1;
      setCycleCount(newCycle);
      setLastCompletedGoal(sessionGoal.trim());
      onCompleteSession(settings.pomodoroMinutes, activeSubjectId, studyType, sessionGoal.trim());

      // Auto propose break
      if (newCycle % (settings.longBreakInterval || 4) === 0) {
        switchMode('longBreak');
      } else {
        switchMode('shortBreak');
      }
    } else {
      if (settings.soundEnabled) sound.playBreakComplete();
      switchMode('focus');
    }
  };

  const switchMode = (newMode) => {
    setIsRunning(false);
    setMode(newMode);
    if (newMode === 'focus') setTimeLeft(settings.pomodoroMinutes * 60);
    if (newMode === 'shortBreak') setTimeLeft(settings.shortBreakMinutes * 60);
    if (newMode === 'longBreak') setTimeLeft(settings.longBreakMinutes * 60);
  };

  const toggleTimer = () => {
    if (!isRunning && settings.soundEnabled) {
      sound.playSessionStart();
    }
    if (!isRunning && mode === 'focus') setLastCompletedGoal('');
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    if (mode === 'focus') setTimeLeft(settings.pomodoroMinutes * 60);
    if (mode === 'shortBreak') setTimeLeft(settings.shortBreakMinutes * 60);
    if (mode === 'longBreak') setTimeLeft(settings.longBreakMinutes * 60);
  };

  const skipTimer = () => {
    if (window.confirm('Deseja avançar para o próximo ciclo?')) {
      handleModeCompletion();
    }
  };

  // Circular progress calculation
  const totalSeconds =
    mode === 'focus'
      ? settings.pomodoroMinutes * 60
      : mode === 'shortBreak'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;
  
  const progressRatio = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const radius = 130;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressRatio * circumference;

  const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const seconds = (timeLeft % 60).toString().padStart(2, '0');

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) || subjects[0];

  const getModeColor = () => {
    if (mode === 'focus') return activeSubject?.color || 'var(--primary)';
    if (mode === 'shortBreak') return 'var(--accent-emerald)';
    return 'var(--accent-cyan)';
  };

  return (
    <div role={focusMode ? 'region' : undefined} aria-label={focusMode ? 'Modo foco' : undefined} className={focusMode ? 'focus-mode-overlay' : 'glass-panel'} style={focusMode ? { position: 'fixed', inset: 0, zIndex: 2000, padding: 'clamp(20px, 6vw, 72px)', maxWidth: 'none', margin: 0, borderRadius: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'var(--bg-primary)' } : { padding: '36px 28px', maxWidth: '540px', margin: '0 auto', textAlign: 'center' }}>
      {focusMode && <style>{`.focus-mode-overlay *, .focus-mode-overlay *::before, .focus-mode-overlay *::after { animation: none !important; transition: none !important; }`}</style>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: focusMode ? 20 : 8 }}>
        <button type="button" className="btn btn-ghost" aria-pressed={focusMode} onClick={() => setFocusMode((active) => !active)} style={{ gap: 8 }}>
          {focusMode ? <Minimize2 size={17} /> : <Focus size={17} />}
          {focusMode ? 'Sair do modo foco' : 'Modo foco'}
        </button>
      </div>
      {/* Active Cycle Block Banner */}
      {activeCycleBlock && mode === 'focus' && !focusMode && (
        <div
          style={{
            background: 'var(--bg-secondary)',
            border: `1px solid ${activeSubject?.color || 'var(--primary)'}40`,
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.825rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}>
            <span style={{ fontSize: '1.1rem' }}>🔄</span>
            <div>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                Vinculado ao Ciclo de Estudos
              </span>
              <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                Meta do bloco: {cycleState?.currentBlockMinutesCompleted || 0}m de {activeCycleBlock.targetMinutes}m
              </span>
            </div>
          </div>
          <button
            onClick={onAdvanceCycleBlock}
            className="btn btn-ghost"
            style={{ padding: '4px 8px', fontSize: '0.75rem', color: 'var(--primary)' }}
            title="Avançar para a próxima matéria do ciclo"
          >
            Avançar Bloco
          </button>
        </div>
      )}

      {/* Mode selectors */}
      {!focusMode && <div
        style={{
          display: 'inline-flex',
          background: 'var(--bg-secondary)',
          padding: '6px',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '20px',
          gap: '4px'
        }}
      >
        <button
          onClick={() => switchMode('focus')}
          className="btn"
          style={{
            padding: '8px 18px',
            fontSize: '0.85rem',
            backgroundColor: mode === 'focus' ? 'var(--primary)' : 'transparent',
            color: mode === 'focus' ? '#ffffff' : 'var(--text-secondary)',
            borderRadius: 'var(--radius-md)',
            boxShadow: mode === 'focus' ? '0 4px 12px var(--primary-glow)' : 'none'
          }}
        >
          Foco Profundo
        </button>
        <button
          onClick={() => switchMode('shortBreak')}
          className="btn"
          style={{
            padding: '8px 18px',
            fontSize: '0.85rem',
            backgroundColor: mode === 'shortBreak' ? 'var(--accent-emerald)' : 'transparent',
            color: mode === 'shortBreak' ? '#ffffff' : 'var(--text-secondary)',
            borderRadius: 'var(--radius-md)'
          }}
        >
          Pausa Curta
        </button>
        <button
          onClick={() => switchMode('longBreak')}
          className="btn"
          style={{
            padding: '8px 18px',
            fontSize: '0.85rem',
            backgroundColor: mode === 'longBreak' ? 'var(--accent-cyan)' : 'transparent',
            color: mode === 'longBreak' ? '#ffffff' : 'var(--text-secondary)',
            borderRadius: 'var(--radius-md)'
          }}
        >
          Pausa Longa
        </button>
      </div>}

      {/* Subject & Study Type Selectors */}
      {mode === 'focus' && !focusMode && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Estudando:</span>
            <select
              value={activeSubjectId || ''}
              onChange={(e) => setActiveSubjectId(e.target.value)}
              className="select-field"
              style={{ width: 'auto', padding: '6px 12px', fontSize: '0.85rem', borderRadius: '9999px' }}
            >
              {subjects.length === 0 && (
                <option value="">Geral (Sem disciplina cadastrada)</option>
              )}
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          {/* Study Type Pills (Teoria, Questoes, Revisao) */}
          <div style={{ display: 'inline-flex', background: 'var(--bg-secondary)', padding: '3px', borderRadius: '9999px', border: '1px solid var(--border-subtle)', gap: '4px' }}>
            <button
              type="button"
              onClick={() => setStudyType('teoria')}
              style={{
                background: studyType === 'teoria' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                color: studyType === 'teoria' ? 'var(--primary)' : 'var(--text-secondary)',
                border: studyType === 'teoria' ? '1px solid var(--primary)' : '1px solid transparent',
                borderRadius: '9999px',
                padding: '4px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              📖 Teoria
            </button>
            <button
              type="button"
              onClick={() => setStudyType('questoes')}
              style={{
                background: studyType === 'questoes' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
                color: studyType === 'questoes' ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                border: studyType === 'questoes' ? '1px solid var(--accent-emerald)' : '1px solid transparent',
                borderRadius: '9999px',
                padding: '4px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ✍️ Questões
            </button>
            <button
              type="button"
              onClick={() => setStudyType('revisao')}
              style={{
                background: studyType === 'revisao' ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                color: studyType === 'revisao' ? 'var(--accent-amber)' : 'var(--text-secondary)',
                border: studyType === 'revisao' ? '1px solid var(--accent-amber)' : '1px solid transparent',
                borderRadius: '9999px',
                padding: '4px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              🔄 Revisão
            </button>
          </div>
        </div>
      )}

      {mode === 'focus' && <div style={{ maxWidth: 440, margin: '0 auto 22px', width: '100%', textAlign: 'left' }}>
        <label htmlFor="focus-session-goal" style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Uma meta concreta para esta sessão</label>
        {isRunning ? <div id="focus-session-goal" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', padding: '12px 14px', borderRadius: 10, background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}>{sessionGoal || 'Escolha uma tarefa para manter o foco.'}</div> : <input id="focus-session-goal" type="text" maxLength={140} value={sessionGoal} onChange={(event) => setSessionGoal(event.target.value)} placeholder="Ex.: resolver 10 questões de Constitucional" className="select-field" style={{ width: '100%', padding: '12px 14px' }} />}
      </div>}

      {mode !== 'focus' && !isRunning && <div role="status" style={{ maxWidth: 440, margin: '0 auto 20px', padding: '12px 16px', borderRadius: 10, background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}><strong style={{ color: 'var(--accent-emerald)' }}>Pausa protegida.</strong> O próximo ciclo só começa quando você decidir.{lastCompletedGoal && <button className="btn btn-ghost" type="button" onClick={onReviewMistakes} style={{ display: 'block', margin: '8px auto 0', color: 'var(--primary)' }}>Revisar erros recentes</button>}</div>}
      {mode === 'focus' && !isRunning && lastCompletedGoal && <div style={{ maxWidth: 440, margin: '0 auto 20px', display: 'flex', flexDirection: 'column', gap: 8 }}><span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>Sessão concluída: {lastCompletedGoal}</span><button className="btn btn-secondary" type="button" onClick={onReviewMistakes}>Revisar erros recentes</button></div>}

      {/* SVG Circular Progress Display */}
      <div style={{ position: 'relative', width: 'min(300px, 78vw)', height: 'min(300px, 78vw)', margin: '0 auto 28px auto' }}>
        <svg viewBox="0 0 300 300" width="100%" height="100%" style={{ transform: 'rotate(-90deg)' }}>
          {/* Background circle */}
          <circle
            cx="150"
            cy="150"
            r={radius}
            fill="transparent"
            stroke="var(--border-subtle)"
            strokeWidth="10"
          />
          {/* Active animated stroke */}
          <circle
            cx="150"
            cy="150"
            r={radius}
            fill="transparent"
            stroke={getModeColor()}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: isRunning ? 'stroke-dashoffset 1s linear, stroke 0.3s ease' : 'stroke-dashoffset 0.3s ease',
              filter: `drop-shadow(0 0 10px ${getModeColor()}80)`
            }}
          />
        </svg>

        {/* Center Clock text */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            style={{
              fontSize: '4.2rem',
              fontWeight: 800,
              fontFamily: 'var(--font-display)',
              letterSpacing: '-0.03em',
              lineHeight: 1,
              color: 'var(--text-primary)'
            }}
          >
            {minutes}:{seconds}
          </div>
          <div
            style={{
              fontSize: '0.9rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginTop: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em'
            }}
          >
            {mode === 'focus' ? 'Tempo de Imersão' : 'Descanse a Mente'}
          </div>
          <div style={{ marginTop: '6px' }}>
            <SubjectBadge subject={activeSubject} size="sm" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <button
          onClick={resetTimer}
          className="btn btn-secondary"
          style={{ padding: '14px', borderRadius: '50%' }}
          title="Reiniciar Timer"
          aria-label="Reiniciar timer"
        >
          <RotateCcw size={20} />
        </button>

        <button
          onClick={toggleTimer}
          className="btn btn-primary"
          style={{
            padding: '16px 36px',
            borderRadius: '9999px',
            fontSize: '1.1rem',
            background: `linear-gradient(135deg, ${getModeColor()}, var(--accent-violet))`
          }}
        >
          {isRunning ? (
            <>
              <Pause size={22} />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Play size={22} fill="#ffffff" />
              <span>{mode === 'focus' ? (timeLeft < settings.pomodoroMinutes * 60 ? 'Continuar foco' : 'Iniciar foco') : mode === 'shortBreak' ? 'Iniciar pausa curta' : 'Iniciar pausa longa'}</span>
            </>
          )}
        </button>

        <button
          onClick={skipTimer}
          className="btn btn-secondary"
          style={{ padding: '14px', borderRadius: '50%' }}
          title="Pular Ciclo"
          aria-label="Pular ciclo"
        >
          <SkipForward size={20} />
        </button>
      </div>

      {/* Cycles indicator */}
      {!focusMode && <div
        style={{
          marginTop: '32px',
          paddingTop: '20px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around'
        }}
      >
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Ciclos Concluídos
          </span>
          <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)', marginTop: '2px' }}>
            #{cycleCount}
          </p>
        </div>
        <div style={{ width: '1px', height: '30px', background: 'var(--border-subtle)' }} />
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Próxima Pausa Longa
          </span>
          <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
            em {Math.max(1, (settings.longBreakInterval || 4) - (cycleCount % (settings.longBreakInterval || 4)))} {Math.max(1, (settings.longBreakInterval || 4) - (cycleCount % (settings.longBreakInterval || 4))) === 1 ? 'ciclo' : 'ciclos'}
          </p>
        </div>
      </div>}
    </div>
  );
}
