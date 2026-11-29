import React, { useState, useEffect } from 'react';
import Modal from '../Modal.jsx';

export default function FlashcardForm({
  isOpen,
  onClose,
  onSave,
  editingCard,
  subjects,
  existingDecks
}) {
  const [formData, setFormData] = useState({
    subjectId: subjects[0]?.id || '',
    deckName: '',
    front: '',
    back: ''
  });

  useEffect(() => {
    if (editingCard) {
      setFormData({
        subjectId: editingCard.subjectId,
        deckName: editingCard.deckName,
        front: editingCard.front,
        back: editingCard.back
      });
    } else {
      setFormData({
        subjectId: subjects[0]?.id || '',
        deckName: existingDecks[0] || 'Geral',
        front: '',
        back: ''
      });
    }
  }, [editingCard, isOpen, subjects, existingDecks]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.front.trim() || !formData.back.trim()) return;

    onSave({
      ...(editingCard || {}),
      id: editingCard ? editingCard.id : `fc-${Date.now()}`,
      subjectId: formData.subjectId,
      deckName: formData.deckName.trim() || 'Geral',
      front: formData.front.trim(),
      back: formData.back.trim(),
      repetitions: editingCard?.repetitions || 0,
      easeFactor: editingCard?.easeFactor || 2.5,
      intervalDays: editingCard?.intervalDays || 0,
      dueDate: editingCard?.dueDate || new Date().toISOString()
    });

    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingCard ? 'Editar Flashcard' : 'Novo Flashcard'}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Matéria / Disciplina
            </label>
            <select
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
              className="select-field"
              required
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Nome do Baralho (Deck)
            </label>
            <input
              type="text"
              list="decks-list"
              value={formData.deckName}
              onChange={(e) => setFormData({ ...formData, deckName: e.target.value })}
              className="input-field"
              placeholder="Ex: Algoritmos Essenciais"
              required
            />
            <datalist id="decks-list">
              {existingDecks.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Frente da Carta (Pergunta / Conceito)
          </label>
          <textarea
            rows="3"
            value={formData.front}
            onChange={(e) => setFormData({ ...formData, front: e.target.value })}
            className="textarea-field"
            placeholder="Ex: Qual é a complexidade assintótica do algoritmo MergeSort?"
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Verso da Carta (Resposta / Explicação)
          </label>
          <textarea
            rows="4"
            value={formData.back}
            onChange={(e) => setFormData({ ...formData, back: e.target.value })}
            className="textarea-field"
            placeholder="Ex: O(n log n) em todos os casos (pior, médio e melhor)."
            required
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            {editingCard ? 'Salvar Alterações' : 'Criar Flashcard'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
