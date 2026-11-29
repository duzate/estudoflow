import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Clock, AlertTriangle, Trash2, Edit3, CheckCircle } from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';
import ExamFormModal from './ExamFormModal.jsx';

function CountdownDisplay({ targetDate }) {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(targetDate));

  function calculateTimeLeft(target) {
    const diff = new Date(target).getTime() - Date.now();
    if (diff <= 0) {
      return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
    }
    return {
      total: diff,
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / 1000 / 60) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      passed: false
    };
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (timeLeft.passed) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>
        <CheckCircle size={16} />
        <span>Data Concluída</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center' }}>
      <div style={{ background: 'var(--bg-secondary)', padding: '8px 4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', lineHeight: 1 }}>
          {timeLeft.days}
        </span>
        <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginTop: '2px' }}>
          Dias
        </span>
      </div>

      <div style={{ background: 'var(--bg-secondary)', padding: '8px 4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', lineHeight: 1 }}>
          {String(timeLeft.hours).padStart(2, '0')}
        </span>
        <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginTop: '2px' }}>
          Horas
        </span>
      </div>

      <div style={{ background: 'var(--bg-secondary)', padding: '8px 4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', lineHeight: 1 }}>
          {String(timeLeft.minutes).padStart(2, '0')}
        </span>
        <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginTop: '2px' }}>
          Min
        </span>
      </div>

      <div style={{ background: 'var(--bg-secondary)', padding: '8px 4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--accent-cyan)', lineHeight: 1 }}>
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
        <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginTop: '2px' }}>
          Seg
        </span>
      </div>
    </div>
  );
}

export default function ExamCountdown({ exams, subjects, onSaveExam, onDeleteExam }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);

  const sortedExams = [...exams].sort(
    (a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()
  );

  const handleOpenNew = () => {
    setEditingExam(null);
    setIsModalOpen(true);
  };

  const handleEdit = (exam) => {
    setEditingExam(exam);
    setIsModalOpen(true);
  };

  const getUrgencyBadge = (targetDate, urgent) => {
    const diffDays = (new Date(targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (diffDays < 0) return { label: 'Concluído', color: 'var(--text-muted)' };
    if (diffDays < 1) return { label: 'É HOJE / AMANHÃ!', color: 'var(--accent-rose)' };
    if (diffDays <= 3 || urgent) return { label: 'Prioridade Crítica', color: '#f43f5e' };
    if (diffDays <= 7) return { label: 'Esta Semana', color: 'var(--accent-amber)' };
    return { label: 'No Cronograma', color: 'var(--accent-emerald)' };
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            Contagem Regressiva de Provas & Prazos
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Monitore o tempo restante para cada exame, simulado e entrega de projeto.
          </p>
        </div>
        <button onClick={handleOpenNew} className="btn btn-primary">
          <Plus size={16} />
          <span>Novo Prazo</span>
        </button>
      </div>

      {sortedExams.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center' }}>
          <Calendar size={40} color="var(--primary)" style={{ margin: '0 auto 16px auto', opacity: 0.6 }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px' }}>
            Nenhum exame agendado
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '0.9rem' }}>
            Cadastre a data da sua próxima prova para acompanhar a contagem regressiva.
          </p>
          <button onClick={handleOpenNew} className="btn btn-primary">
            <Plus size={16} />
            <span>Adicionar Primeira Prova</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '20px' }}>
          {sortedExams.map((exam) => {
            const subject = subjects.find((s) => s.id === exam.subjectId);
            const urgency = getUrgencyBadge(exam.targetDate, exam.urgent);
            const formattedDate = new Date(exam.targetDate).toLocaleDateString('pt-BR', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={exam.id}
                className="glass-panel"
                style={{
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px',
                  borderLeft: `4px solid ${urgency.color}`
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <SubjectBadge subject={subject} size="sm" />
                    <span
                      style={{
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        backgroundColor: `${urgency.color}20`,
                        color: urgency.color,
                        border: `1px solid ${urgency.color}40`
                      }}
                    >
                      {urgency.label}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-display)', marginBottom: '6px' }}>
                    {exam.title}
                  </h3>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                    <Clock size={13} />
                    <span>{formattedDate}</span>
                  </p>

                  {exam.description && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                      {exam.description}
                    </p>
                  )}
                </div>

                <div>
                  <CountdownDisplay targetDate={exam.targetDate} />

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      onClick={() => handleEdit(exam)}
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                    >
                      <Edit3 size={14} />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Excluir o prazo "${exam.title}"?`)) {
                          onDeleteExam(exam.id);
                        }
                      }}
                      className="btn btn-ghost"
                      style={{ padding: '6px 10px', fontSize: '0.8rem', color: '#f43f5e' }}
                    >
                      <Trash2 size={14} />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ExamFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={onSaveExam}
        editingExam={editingExam}
        subjects={subjects}
      />
    </div>
  );
}
