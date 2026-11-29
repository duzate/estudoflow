import React, { useState, useEffect } from 'react';
import { RotateCw, Check, ArrowLeft, Award, Sparkles, HelpCircle } from 'lucide-react';
import { sound } from '../../services/audio.js';
import confetti from 'canvas-confetti';
import SubjectBadge from '../SubjectBadge.jsx';

export default function FlashcardReview({
  cards,
  subjects,
  onUpdateCard,
  onFinishReview
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewStats, setReviewStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const [isCompleted, setIsCompleted] = useState(false);

  const currentCard = cards[currentIndex];

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isCompleted) return;
      if (e.code === 'Space') {
        e.preventDefault();
        flipCard();
      } else if (isFlipped) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, isCompleted, currentIndex]);

  const flipCard = () => {
    sound.playCardFlip();
    setIsFlipped(!isFlipped);
  };

  const handleRate = (rating) => {
    if (!currentCard) return;

    // SM-2 Spaced repetition calculation
    let { repetitions = 0, easeFactor = 2.5, intervalDays = 1 } = currentCard;

    if (rating === 'again') {
      repetitions = 0;
      intervalDays = 1;
      easeFactor = Math.max(1.3, easeFactor - 0.2);
    } else if (rating === 'hard') {
      repetitions += 1;
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      easeFactor = Math.max(1.3, easeFactor - 0.15);
    } else if (rating === 'good') {
      repetitions += 1;
      if (repetitions === 1) intervalDays = 1;
      else if (repetitions === 2) intervalDays = 6;
      else intervalDays = Math.round(intervalDays * easeFactor);
    } else if (rating === 'easy') {
      repetitions += 1;
      intervalDays = Math.round((intervalDays || 1) * easeFactor * 1.3);
      easeFactor = easeFactor + 0.15;
    }

    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + intervalDays);

    const updatedCard = {
      ...currentCard,
      repetitions,
      easeFactor,
      intervalDays,
      dueDate: nextDueDate.toISOString()
    };

    onUpdateCard(updatedCard);

    setReviewStats((prev) => ({
      ...prev,
      [rating]: prev[rating] + 1
    }));

    // Move to next card
    if (currentIndex + 1 < cards.length) {
      setIsFlipped(false);
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.5 }
        });
      } catch (e) {}
    }
  };

  if (!currentCard || isCompleted) {
    const totalReviewed = Object.values(reviewStats).reduce((a, b) => a + b, 0);
    const goodEasy = reviewStats.good + reviewStats.easy;
    const accuracy = totalReviewed > 0 ? Math.round((goodEasy / totalReviewed) * 100) : 100;

    return (
      <div className="glass-panel" style={{ maxWidth: '520px', margin: '40px auto', padding: '40px 32px', textAlign: 'center' }}>
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-emerald), var(--accent-cyan))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            margin: '0 auto 20px auto',
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)'
          }}
        >
          <Award size={32} />
        </div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
          Sessão Concluída!
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.95rem' }}>
          Você revisou todas as cartas programadas para este momento.
        </p>

        {/* Stats breakdown */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '28px' }}>
          <div style={{ background: 'var(--bg-secondary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total de Cartas</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
              {totalReviewed}
            </p>
          </div>
          <div style={{ background: 'var(--bg-secondary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Taxa de Retenção</span>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {accuracy}%
            </p>
          </div>
        </div>

        <button onClick={onFinishReview} className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
          Voltar aos Baralhos
        </button>
      </div>
    );
  }

  const subject = subjects.find((s) => s.id === currentCard.subjectId);
  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100);

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      {/* Top action bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <button onClick={onFinishReview} className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
          <ArrowLeft size={16} />
          <span>Sair da Revisão</span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <SubjectBadge subject={subject} size="sm" />
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {currentIndex + 1} de {cards.length}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: '5px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ height: '100%', width: `${progressPercent}%`, background: 'var(--primary)', transition: 'width 0.3s ease' }} />
      </div>

      {/* 3D Flip Card */}
      <div className="perspective-1000" style={{ marginBottom: '24px' }}>
        <div
          className={`card-inner ${isFlipped ? 'is-flipped' : ''}`}
          onClick={flipCard}
          title="Clique ou pressione Espaço para virar"
        >
          {/* Card Front */}
          <div className="card-face card-front">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--primary)', fontWeight: 700 }}>
                Pergunta / Frente
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Espaço para virar
              </span>
            </div>

            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 600,
                lineHeight: 1.6,
                margin: 'auto 0',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)',
                whiteSpace: 'pre-wrap'
              }}
            >
              {currentCard.front}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <RotateCw size={14} />
              <span>Clique para ver a resposta</span>
            </div>
          </div>

          {/* Card Back */}
          <div className="card-face card-back">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                Resposta / Verso
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Escolha a sua facilidade
              </span>
            </div>

            <div
              style={{
                fontSize: '1.1rem',
                fontWeight: 400,
                lineHeight: 1.7,
                margin: 'auto 0',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)',
                whiteSpace: 'pre-wrap'
              }}
            >
              {currentCard.back}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <span>Classifique abaixo para agendar a próxima revisão</span>
            </div>
          </div>
        </div>
      </div>

      {/* SM-2 Rating Buttons */}
      {isFlipped ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
          <button
            onClick={() => handleRate('again')}
            className="btn"
            style={{
              flexDirection: 'column',
              padding: '12px 6px',
              backgroundColor: 'rgba(244, 63, 94, 0.15)',
              color: '#fb7185',
              border: '1px solid rgba(244, 63, 94, 0.3)'
            }}
          >
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>Errei</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Hoje (1)</span>
          </button>

          <button
            onClick={() => handleRate('hard')}
            className="btn"
            style={{
              flexDirection: 'column',
              padding: '12px 6px',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              color: '#fbbf24',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}
          >
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>Difícil</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>+1d (2)</span>
          </button>

          <button
            onClick={() => handleRate('good')}
            className="btn"
            style={{
              flexDirection: 'column',
              padding: '12px 6px',
              backgroundColor: 'rgba(99, 102, 241, 0.15)',
              color: '#818cf8',
              border: '1px solid rgba(99, 102, 241, 0.3)'
            }}
          >
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>Bom</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>+3d (3)</span>
          </button>

          <button
            onClick={() => handleRate('easy')}
            className="btn"
            style={{
              flexDirection: 'column',
              padding: '12px 6px',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}
          >
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>Fácil</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>+6d (4)</span>
          </button>
        </div>
      ) : (
        <button
          onClick={flipCard}
          className="btn btn-secondary"
          style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
        >
          <RotateCw size={18} />
          <span>Virar Carta (ou tecle Espaço)</span>
        </button>
      )}
    </div>
  );
}
