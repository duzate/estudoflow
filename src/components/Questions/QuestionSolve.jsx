import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Trophy,
  Target,
  BarChart3,
  Zap,
  RotateCcw
} from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';

const DIFFICULTY_LABELS = {
  easy: { label: 'Fácil', color: '#10b981' },
  medium: { label: 'Médio', color: '#f59e0b' },
  hard: { label: 'Difícil', color: '#f43f5e' }
};

export default function QuestionSolve({
  questions,
  subjects,
  onRecordAttempt,
  onFinish,
  timerEnabled = true
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [results, setResults] = useState([]); // { questionId, selected, correct, isCorrect }
  const [isFinished, setIsFinished] = useState(false);
  const [timer, setTimer] = useState(0);
  const timerRef = useRef(null);

  const currentQ = questions[currentIndex];
  const subject = subjects.find((s) => s.id === currentQ?.subjectId);

  // Timer
  useEffect(() => {
    if (timerEnabled && !isFinished) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [timerEnabled, isFinished]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectAnswer = (letter) => {
    if (isRevealed) return;
    setSelectedAnswer(letter);
  };

  const handleConfirmAnswer = () => {
    if (!selectedAnswer || isRevealed) return;

    const isCorrect = selectedAnswer === currentQ.correctAnswer;
    setIsRevealed(true);

    const result = {
      questionId: currentQ.id,
      selected: selectedAnswer,
      correct: currentQ.correctAnswer,
      isCorrect
    };
    setResults((prev) => [...prev, result]);

    // Record attempt
    onRecordAttempt(currentQ.id, selectedAnswer);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsRevealed(false);
    } else {
      setIsFinished(true);
      clearInterval(timerRef.current);
    }
  };

  const handleFinish = () => {
    onFinish();
  };

  // ========== RESULTS SCREEN ==========
  if (isFinished) {
    const correctCount = results.filter((r) => r.isCorrect).length;
    const totalCount = results.length;
    const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

    // Per-subject breakdown
    const bySubject = {};
    results.forEach((r) => {
      const q = questions.find((qq) => qq.id === r.questionId);
      if (!q) return;
      if (!bySubject[q.subjectId]) {
        bySubject[q.subjectId] = { correct: 0, total: 0 };
      }
      bySubject[q.subjectId].total++;
      if (r.isCorrect) bySubject[q.subjectId].correct++;
    });

    return (
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        {/* Results header */}
        <div
          className="glass-panel"
          style={{
            padding: '40px',
            textAlign: 'center',
            marginBottom: '24px',
            background: percentage >= 70
              ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(6, 182, 212, 0.05))'
              : percentage >= 50
                ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(251, 191, 36, 0.05))'
                : 'linear-gradient(135deg, rgba(244, 63, 94, 0.08), rgba(239, 68, 68, 0.05))'
          }}
        >
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: percentage >= 70
              ? 'linear-gradient(135deg, #10b981, #06b6d4)'
              : percentage >= 50
                ? 'linear-gradient(135deg, #f59e0b, #fbbf24)'
                : 'linear-gradient(135deg, #f43f5e, #ef4444)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto',
            boxShadow: `0 8px 32px ${percentage >= 70 ? 'rgba(16, 185, 129, 0.3)' : percentage >= 50 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`
          }}>
            <Trophy size={36} color="#fff" />
          </div>

          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.6rem',
            fontWeight: 800,
            marginBottom: '8px'
          }}>
            {percentage >= 70 ? '🎉 Excelente Desempenho!' : percentage >= 50 ? '💪 Bom trabalho!' : '📚 Continue Estudando!'}
          </h2>

          <div style={{
            fontSize: '3rem',
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            color: percentage >= 70 ? '#10b981' : percentage >= 50 ? '#f59e0b' : '#f43f5e',
            lineHeight: 1
          }}>
            {percentage}%
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '8px' }}>
            {correctCount} de {totalCount} questões corretas
          </p>

          {/* Stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>{correctCount}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Acertos</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f43f5e' }}>{totalCount - correctCount}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Erros</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>{formatTime(timer)}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tempo Total</div>
            </div>
          </div>
        </div>

        {/* Per-subject breakdown */}
        {Object.keys(bySubject).length > 1 && (
          <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px', fontFamily: 'var(--font-display)' }}>
              Desempenho por Disciplina
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {Object.entries(bySubject).map(([subId, stats]) => {
                const sub = subjects.find((s) => s.id === subId);
                const pct = Math.round((stats.correct / stats.total) * 100);
                return (
                  <div key={subId} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '6px',
                      height: '28px',
                      borderRadius: '3px',
                      background: sub?.color || '#6366f1',
                      flexShrink: 0
                    }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {sub?.name || 'Desconhecida'}
                        </span>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#f43f5e' }}>
                          {pct}% ({stats.correct}/{stats.total})
                        </span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#f43f5e',
                          borderRadius: '3px',
                          transition: 'width 0.5s ease'
                        }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Review wrong answers */}
        {results.filter((r) => !r.isCorrect).length > 0 && (
          <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: 700,
              marginBottom: '14px',
              fontFamily: 'var(--font-display)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <XCircle size={18} color="#f43f5e" />
              Questões que Você Errou
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {results.filter((r) => !r.isCorrect).map((r, idx) => {
                const q = questions.find((qq) => qq.id === r.questionId);
                if (!q) return null;
                return (
                  <div key={idx} style={{
                    padding: '12px',
                    borderRadius: '8px',
                    background: 'rgba(244, 63, 94, 0.05)',
                    border: '1px solid rgba(244, 63, 94, 0.15)',
                    fontSize: '0.85rem'
                  }}>
                    <p style={{ marginBottom: '6px', lineHeight: 1.4, color: 'var(--text-primary)' }}>
                      {q.statement.length > 120 ? q.statement.slice(0, 120) + '...' : q.statement}
                    </p>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '0.78rem' }}>
                      <span style={{ color: '#f43f5e' }}>Sua resposta: <strong>{r.selected}</strong></span>
                      <span style={{ color: '#10b981' }}>Correta: <strong>{r.correct}</strong></span>
                    </div>
                    {q.explanation && (
                      <p style={{ marginTop: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        💡 {q.explanation.length > 150 ? q.explanation.slice(0, 150) + '...' : q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Back button */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button onClick={handleFinish} className="btn btn-primary" style={{ padding: '12px 32px', fontSize: '1rem' }}>
            <ArrowLeft size={18} />
            <span>Voltar ao Banco de Questões</span>
          </button>
        </div>
      </div>
    );
  }

  // ========== QUESTION SOLVING SCREEN ==========
  if (!currentQ) return null;

  const diffInfo = DIFFICULTY_LABELS[currentQ.difficulty] || DIFFICULTY_LABELS.medium;
  const progress = ((currentIndex + (isRevealed ? 1 : 0)) / questions.length) * 100;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '20px',
        gap: '16px',
        flexWrap: 'wrap'
      }}>
        <button onClick={handleFinish} className="btn btn-ghost" style={{ gap: '6px', fontSize: '0.85rem' }}>
          <ArrowLeft size={16} />
          <span>Sair do Simulado</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {/* Progress */}
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {currentIndex + 1} / {questions.length}
          </span>

          {/* Timer */}
          {timerEnabled && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '9999px',
              background: 'rgba(6, 182, 212, 0.1)',
              border: '1px solid rgba(6, 182, 212, 0.2)',
              color: '#06b6d4',
              fontSize: '0.85rem',
              fontWeight: 700,
              fontFamily: 'var(--font-mono, monospace)'
            }}>
              <Clock size={14} />
              {formatTime(timer)}
            </div>
          )}

          {/* Score so far */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '9999px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            color: '#10b981',
            fontSize: '0.85rem',
            fontWeight: 700
          }}>
            <Target size={14} />
            {results.filter((r) => r.isCorrect).length} acertos
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{
        height: '6px',
        background: 'var(--bg-tertiary)',
        borderRadius: '3px',
        overflow: 'hidden',
        marginBottom: '24px'
      }}>
        <div style={{
          height: '100%',
          width: `${progress}%`,
          background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
          borderRadius: '3px',
          transition: 'width 0.4s ease'
        }} />
      </div>

      {/* Question card */}
      <div className="glass-panel" style={{ padding: '32px', marginBottom: '20px' }}>
        {/* Meta badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {subject && <SubjectBadge subject={subject} size="sm" />}
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: '9999px',
            background: `${diffInfo.color}15`,
            color: diffInfo.color,
            border: `1px solid ${diffInfo.color}30`
          }}>
            {diffInfo.label}
          </span>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: '9999px',
            background: currentQ.type === 'true_false' ? 'rgba(6, 182, 212, 0.12)' : 'rgba(139, 92, 246, 0.12)',
            color: currentQ.type === 'true_false' ? '#06b6d4' : '#8b5cf6'
          }}>
            {currentQ.type === 'true_false' ? 'Certo / Errado' : 'Múltipla Escolha'}
          </span>
          {currentQ.source && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              {currentQ.source}
            </span>
          )}
        </div>

        {/* Statement */}
        <p style={{
          fontSize: '1.05rem',
          lineHeight: 1.7,
          marginBottom: '24px',
          fontWeight: 500,
          color: 'var(--text-primary)'
        }}>
          {currentQ.statement}
        </p>

        {/* Alternatives */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {currentQ.alternatives.map((alt) => {
            let borderColor = 'var(--border-subtle)';
            let bgColor = 'var(--bg-secondary)';
            let textColor = 'var(--text-primary)';
            let letterBg = 'var(--bg-tertiary)';
            let letterColor = 'var(--text-secondary)';

            if (isRevealed) {
              if (alt.letter === currentQ.correctAnswer) {
                borderColor = '#10b981';
                bgColor = 'rgba(16, 185, 129, 0.08)';
                letterBg = '#10b981';
                letterColor = '#fff';
              } else if (alt.letter === selectedAnswer && alt.letter !== currentQ.correctAnswer) {
                borderColor = '#f43f5e';
                bgColor = 'rgba(244, 63, 94, 0.08)';
                letterBg = '#f43f5e';
                letterColor = '#fff';
              }
            } else if (selectedAnswer === alt.letter) {
              borderColor = 'var(--primary)';
              bgColor = 'rgba(99, 102, 241, 0.08)';
              letterBg = 'var(--primary)';
              letterColor = '#fff';
            }

            return (
              <button
                key={alt.letter}
                onClick={() => handleSelectAnswer(alt.letter)}
                disabled={isRevealed}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-md)',
                  border: `2px solid ${borderColor}`,
                  background: bgColor,
                  cursor: isRevealed ? 'default' : 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease',
                  width: '100%',
                  fontFamily: 'inherit',
                  fontSize: '0.92rem',
                  color: textColor
                }}
              >
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  flexShrink: 0,
                  background: letterBg,
                  color: letterColor,
                  transition: 'all 0.2s ease'
                }}>
                  {isRevealed && alt.letter === currentQ.correctAnswer ? (
                    <CheckCircle2 size={18} />
                  ) : isRevealed && alt.letter === selectedAnswer ? (
                    <XCircle size={18} />
                  ) : (
                    alt.letter
                  )}
                </div>
                <span style={{ lineHeight: 1.4 }}>{alt.text}</span>
              </button>
            );
          })}
        </div>

        {/* Explanation (after reveal) */}
        {isRevealed && currentQ.explanation && (
          <div style={{
            marginTop: '20px',
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(99, 102, 241, 0.06)',
            border: '1px solid rgba(99, 102, 241, 0.15)',
            fontSize: '0.88rem',
            lineHeight: 1.6,
            color: 'var(--text-secondary)'
          }}>
            <div style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              💡 Explicação
            </div>
            {currentQ.explanation}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
        {!isRevealed ? (
          <button
            onClick={handleConfirmAnswer}
            disabled={!selectedAnswer}
            className="btn btn-primary"
            style={{
              padding: '14px 32px',
              fontSize: '1rem',
              opacity: selectedAnswer ? 1 : 0.5,
              cursor: selectedAnswer ? 'pointer' : 'not-allowed'
            }}
          >
            <Zap size={18} />
            <span>Confirmar Resposta</span>
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="btn btn-primary"
            style={{ padding: '14px 32px', fontSize: '1rem' }}
          >
            {currentIndex < questions.length - 1 ? (
              <>
                <span>Próxima Questão</span>
                <ArrowRight size={18} />
              </>
            ) : (
              <>
                <Trophy size={18} />
                <span>Ver Resultado Final</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
