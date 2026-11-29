import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import Modal from '../Modal.jsx';

const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Fácil', color: '#10b981' },
  { value: 'medium', label: 'Médio', color: '#f59e0b' },
  { value: 'hard', label: 'Difícil', color: '#f43f5e' }
];

const DEFAULT_MC_ALTERNATIVES = [
  { letter: 'A', text: '' },
  { letter: 'B', text: '' },
  { letter: 'C', text: '' },
  { letter: 'D', text: '' },
  { letter: 'E', text: '' }
];

const DEFAULT_TF_ALTERNATIVES = [
  { letter: 'C', text: 'Certo' },
  { letter: 'E', text: 'Errado' }
];

export default function QuestionForm({ isOpen, onClose, onSave, editingQuestion, subjects }) {
  const [type, setType] = useState('multiple_choice');
  const [statement, setStatement] = useState('');
  const [alternatives, setAlternatives] = useState(DEFAULT_MC_ALTERNATIVES);
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [explanation, setExplanation] = useState('');
  const [source, setSource] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');

  useEffect(() => {
    if (editingQuestion) {
      setType(editingQuestion.type);
      setStatement(editingQuestion.statement);
      setAlternatives(editingQuestion.alternatives || []);
      setCorrectAnswer(editingQuestion.correctAnswer);
      setExplanation(editingQuestion.explanation || '');
      setSource(editingQuestion.source || '');
      setDifficulty(editingQuestion.difficulty || 'medium');
      setSubjectId(editingQuestion.subjectId || subjects[0]?.id || '');
    } else {
      resetForm();
    }
  }, [editingQuestion, isOpen]);

  const resetForm = () => {
    setType('multiple_choice');
    setStatement('');
    setAlternatives([...DEFAULT_MC_ALTERNATIVES.map((a) => ({ ...a }))]);
    setCorrectAnswer('');
    setExplanation('');
    setSource('');
    setDifficulty('medium');
    setSubjectId(subjects[0]?.id || '');
  };

  const handleTypeChange = (newType) => {
    setType(newType);
    setCorrectAnswer('');
    if (newType === 'true_false') {
      setAlternatives([...DEFAULT_TF_ALTERNATIVES]);
    } else {
      setAlternatives([...DEFAULT_MC_ALTERNATIVES.map((a) => ({ ...a }))]);
    }
  };

  const handleAlternativeChange = (index, text) => {
    const updated = [...alternatives];
    updated[index] = { ...updated[index], text };
    setAlternatives(updated);
  };

  const handleSubmit = () => {
    if (!statement.trim()) return;
    if (!correctAnswer) return;
    if (type === 'multiple_choice' && alternatives.some((a) => !a.text.trim())) return;

    const question = {
      id: editingQuestion?.id || `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      subjectId,
      type,
      statement: statement.trim(),
      alternatives: alternatives.map((a) => ({ ...a, text: a.text.trim() })),
      correctAnswer,
      explanation: explanation.trim(),
      source: source.trim(),
      difficulty,
      createdAt: editingQuestion?.createdAt || new Date().toISOString(),
      attempts: editingQuestion?.attempts || []
    };

    onSave(question);
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const isValid = statement.trim() && correctAnswer && (type === 'true_false' || alternatives.every((a) => a.text.trim()));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingQuestion ? 'Editar Questão' : 'Nova Questão'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxHeight: '70vh', overflowY: 'auto', padding: '4px' }}>
        {/* Type selector */}
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
            Tipo de Questão
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => handleTypeChange('multiple_choice')}
              className={`btn ${type === 'multiple_choice' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }}
            >
              Múltipla Escolha (A-E)
            </button>
            <button
              onClick={() => handleTypeChange('true_false')}
              className={`btn ${type === 'true_false' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }}
            >
              Certo ou Errado
            </button>
          </div>
        </div>

        {/* Subject + Difficulty row */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 2 }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Disciplina
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="select-field"
              style={{ width: '100%', padding: '10px 12px' }}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Dificuldade
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="select-field"
              style={{ width: '100%', padding: '10px 12px' }}
            >
              {DIFFICULTY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Source */}
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
            Fonte / Banca (opcional)
          </label>
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Ex: CESPE 2023 — Analista de TI"
            className="input-field"
            style={{ width: '100%', padding: '10px 12px' }}
          />
        </div>

        {/* Statement */}
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
            Enunciado *
          </label>
          <textarea
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder="Digite o enunciado da questão..."
            className="input-field"
            rows={4}
            style={{ width: '100%', padding: '10px 12px', resize: 'vertical', fontFamily: 'inherit' }}
          />
        </div>

        {/* Alternatives */}
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>
            {type === 'true_false' ? 'Resposta Correta *' : 'Alternativas * (clique para marcar a correta)'}
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {alternatives.map((alt, idx) => (
              <div
                key={alt.letter}
                onClick={() => setCorrectAnswer(alt.letter)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  border: correctAnswer === alt.letter
                    ? '2px solid #10b981'
                    : '2px solid var(--border-subtle)',
                  background: correctAnswer === alt.letter
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'var(--bg-secondary)'
                }}
              >
                {/* Letter badge */}
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  flexShrink: 0,
                  background: correctAnswer === alt.letter
                    ? '#10b981'
                    : 'var(--bg-tertiary)',
                  color: correctAnswer === alt.letter
                    ? '#fff'
                    : 'var(--text-secondary)',
                  transition: 'all 0.2s ease'
                }}>
                  {correctAnswer === alt.letter ? <CheckCircle2 size={16} /> : alt.letter}
                </div>

                {/* Text input (only for multiple choice) */}
                {type === 'multiple_choice' ? (
                  <input
                    type="text"
                    value={alt.text}
                    onChange={(e) => { e.stopPropagation(); handleAlternativeChange(idx, e.target.value); }}
                    onClick={(e) => e.stopPropagation()}
                    placeholder={`Alternativa ${alt.letter}...`}
                    className="input-field"
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      fontSize: '0.88rem',
                      border: 'none',
                      background: 'transparent'
                    }}
                  />
                ) : (
                  <span style={{ fontSize: '0.92rem', fontWeight: 500 }}>{alt.text}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Explanation */}
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
            Explicação / Comentário (opcional)
          </label>
          <textarea
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explique por que a resposta correta está certa..."
            className="input-field"
            rows={3}
            style={{ width: '100%', padding: '10px 12px', resize: 'vertical', fontFamily: 'inherit' }}
          />
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '10px 20px' }}>
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValid}
            className="btn btn-primary"
            style={{
              padding: '10px 24px',
              opacity: isValid ? 1 : 0.5,
              cursor: isValid ? 'pointer' : 'not-allowed'
            }}
          >
            <CheckCircle2 size={16} />
            <span>{editingQuestion ? 'Salvar Alterações' : 'Criar Questão'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
