import React, { useState, useEffect } from 'react';
import Modal from '../Modal.jsx';

export default function ExamFormModal({ isOpen, onClose, onSave, editingExam, subjects }) {
  const [formData, setFormData] = useState({
    title: '',
    subjectId: subjects[0]?.id || '',
    targetDate: '',
    description: '',
    urgent: false
  });

  useEffect(() => {
    if (editingExam) {
      // Format to datetime-local string (YYYY-MM-DDTHH:mm)
      const dateStr = new Date(editingExam.targetDate).toISOString().slice(0, 16);
      setFormData({
        title: editingExam.title,
        subjectId: editingExam.subjectId,
        targetDate: dateStr,
        description: editingExam.description || '',
        urgent: !!editingExam.urgent
      });
    } else {
      const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
      setFormData({
        title: '',
        subjectId: subjects[0]?.id || '',
        targetDate: defaultDate,
        description: '',
        urgent: false
      });
    }
  }, [editingExam, isOpen, subjects]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.targetDate) return;

    onSave({
      ...(editingExam || {}),
      id: editingExam ? editingExam.id : `exam-${Date.now()}`,
      title: formData.title.trim(),
      subjectId: formData.subjectId,
      targetDate: new Date(formData.targetDate).toISOString(),
      description: formData.description.trim(),
      urgent: formData.urgent
    });

    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingExam ? 'Editar Prova ou Prazo' : 'Cadastrar Prova ou Prazo'}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Título da Prova ou Entrega
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="input-field"
            placeholder="Ex: Simulado Nacional de Algoritmos"
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Disciplina Relacionada
            </label>
            <select
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
              className="select-field"
              required
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Data e Horário
            </label>
            <input
              type="datetime-local"
              value={formData.targetDate}
              onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
              className="input-field"
              required
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            Descrição ou Tópicos Cobrados
          </label>
          <textarea
            rows="3"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="textarea-field"
            placeholder="Ex: Capítulos 4 ao 8, grafos e árvores AVL..."
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            id="urgent-check"
            checked={formData.urgent}
            onChange={(e) => setFormData({ ...formData, urgent: e.target.checked })}
            style={{ width: '16px', height: '16px', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
          <label htmlFor="urgent-check" style={{ fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
            Marcar como prioridade alta / urgente
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            {editingExam ? 'Salvar Alterações' : 'Adicionar Prazo'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
