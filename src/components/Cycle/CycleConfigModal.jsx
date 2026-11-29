import React, { useState } from 'react';
import Modal from '../Modal.jsx';
import { Wand2, Plus, Trash2, ArrowUp, ArrowDown, Clock, ShieldAlert } from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';

export default function CycleConfigModal({
  isOpen,
  onClose,
  cycleBlocks,
  subjects,
  onSaveCycle
}) {
  const [blocks, setBlocks] = useState([...cycleBlocks]);
  const [totalCycleHours, setTotalCycleHours] = useState(6);
  const [subjectWeights, setSubjectWeights] = useState(() => {
    const map = {};
    subjects.forEach((s) => {
      const existing = cycleBlocks.find((b) => b.subjectId === s.id);
      map[s.id] = {
        weight: existing?.weight || 3,
        difficulty: existing?.difficulty || 3
      };
    });
    return map;
  });

  const handleWeightChange = (subId, field, val) => {
    setSubjectWeights((prev) => ({
      ...prev,
      [subId]: {
        ...prev[subId],
        [field]: Number(val)
      }
    }));
  };

  const handleGenerateSmartCycle = () => {
    // Score = Weight * Difficulty
    let totalScore = 0;
    const scores = {};
    subjects.forEach((s) => {
      const w = subjectWeights[s.id]?.weight || 3;
      const d = subjectWeights[s.id]?.difficulty || 3;
      const score = w * d;
      scores[s.id] = score;
      totalScore += score;
    });

    const totalMinutes = totalCycleHours * 60;

    const generatedBlocks = subjects.map((s, idx) => {
      const proportion = scores[s.id] / totalScore;
      // Round to multiple of 15 min, between 30 and 120
      let calculatedMins = Math.round((proportion * totalMinutes) / 15) * 15;
      calculatedMins = Math.max(30, Math.min(120, calculatedMins));

      return {
        id: `block-${s.id}-${Date.now()}`,
        subjectId: s.id,
        targetMinutes: calculatedMins,
        weight: subjectWeights[s.id]?.weight || 3,
        difficulty: subjectWeights[s.id]?.difficulty || 3,
        defaultStudyType: idx % 2 === 0 ? 'teoria' : 'questoes'
      };
    });

    setBlocks(generatedBlocks);
  };

  const handleMove = (index, direction) => {
    const newBlocks = [...blocks];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newBlocks.length) return;

    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    setBlocks(newBlocks);
  };

  const handleDelete = (index) => {
    if (blocks.length <= 1) {
      alert('O ciclo precisa de pelo menos 1 bloco de estudo.');
      return;
    }
    setBlocks(blocks.filter((_, idx) => idx !== index));
  };

  const handleAddBlock = () => {
    const defaultSub = subjects[0];
    const newBlock = {
      id: `block-${Date.now()}`,
      subjectId: defaultSub.id,
      targetMinutes: 60,
      weight: 3,
      difficulty: 3,
      defaultStudyType: 'teoria'
    };
    setBlocks([...blocks, newBlock]);
  };

  const handleBlockChange = (index, field, value) => {
    const newBlocks = [...blocks];
    newBlocks[index] = {
      ...newBlocks[index],
      [field]: field === 'targetMinutes' ? Number(value) : value
    };
    setBlocks(newBlocks);
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveCycle(blocks);
    onClose();
  };

  const totalMinutes = blocks.reduce((sum, b) => sum + (b.targetMinutes || 0), 0);
  const totalHoursFormatted = (totalMinutes / 60).toFixed(1);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configuração do Ciclo de Estudos" maxWidth="760px">
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Smart Generator Box */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(6, 182, 212, 0.08))',
            border: '1px solid rgba(99, 102, 241, 0.25)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wand2 size={18} color="var(--primary)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                Gerador Inteligente por Peso & Dificuldade
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Meta de Tempo da Volta:</span>
              <select
                value={totalCycleHours}
                onChange={(e) => setTotalCycleHours(Number(e.target.value))}
                className="select-field"
                style={{ width: 'auto', padding: '4px 8px', fontSize: '0.825rem' }}
              >
                <option value="4">4 Horas</option>
                <option value="6">6 Horas</option>
                <option value="8">8 Horas</option>
                <option value="10">10 Horas</option>
                <option value="12">12 Horas</option>
                <option value="16">16 Horas</option>
              </select>
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Defina o peso no seu objetivo (concurso/exame) e sua dificuldade pessoal. O algoritmo equilibrará a distribuição de tempo automaticamente.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '16px' }}>
            {subjects.map((sub) => (
              <div
                key={sub.id}
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem'
                }}
              >
                <div style={{ marginBottom: '8px' }}>
                  <SubjectBadge subject={sub} size="sm" />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Peso (1-5):</span>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={subjectWeights[sub.id]?.weight || 3}
                    onChange={(e) => handleWeightChange(sub.id, 'weight', e.target.value)}
                    className="input-field"
                    style={{ width: '50px', padding: '2px 6px', textAlign: 'center' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Dificuldade (1-5):</span>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={subjectWeights[sub.id]?.difficulty || 3}
                    onChange={(e) => handleWeightChange(sub.id, 'difficulty', e.target.value)}
                    className="input-field"
                    style={{ width: '50px', padding: '2px 6px', textAlign: 'center' }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerateSmartCycle}
            className="btn btn-primary"
            style={{ width: '100%', padding: '10px', fontSize: '0.875rem' }}
          >
            <Wand2 size={16} />
            <span>Calcular e Gerar Blocos Proporcionais</span>
          </button>
        </div>

        {/* Sequence List */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                Sequência Ordenada do Ciclo ({blocks.length} blocos • {totalHoursFormatted}h total)
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                As matérias serão estudadas nesta ordem, reiniciando o ciclo ao terminar o último bloco.
              </p>
            </div>
            <button type="button" onClick={handleAddBlock} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <Plus size={14} />
              <span>Adicionar Bloco</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
            {blocks.map((b, idx) => {
              const sub = subjects.find((s) => s.id === b.subjectId);
              return (
                <div
                  key={b.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', width: '24px' }}>
                    #{idx + 1}
                  </span>

                  {/* Subject selector */}
                  <select
                    value={b.subjectId}
                    onChange={(e) => handleBlockChange(idx, 'subjectId', e.target.value)}
                    className="select-field"
                    style={{ flex: 2, padding: '6px 10px', fontSize: '0.85rem' }}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  {/* Target minutes */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
                    <input
                      type="number"
                      step="5"
                      min="15"
                      max="180"
                      value={b.targetMinutes}
                      onChange={(e) => handleBlockChange(idx, 'targetMinutes', e.target.value)}
                      className="input-field"
                      style={{ width: '70px', padding: '6px', textAlign: 'center', fontSize: '0.85rem' }}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>min</span>
                  </div>

                  {/* Study type default */}
                  <select
                    value={b.defaultStudyType || 'teoria'}
                    onChange={(e) => handleBlockChange(idx, 'defaultStudyType', e.target.value)}
                    className="select-field"
                    style={{ flex: 1.2, padding: '6px', fontSize: '0.8rem' }}
                  >
                    <option value="teoria">📖 Teoria</option>
                    <option value="questoes">✍️ Questões</option>
                    <option value="revisao">🔄 Revisão</option>
                  </select>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="btn btn-ghost"
                      style={{ padding: '6px' }}
                      title="Subir na sequência"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === blocks.length - 1}
                      className="btn btn-ghost"
                      style={{ padding: '6px' }}
                      title="Descer na sequência"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idx)}
                      className="btn btn-ghost"
                      style={{ padding: '6px', color: '#f43f5e' }}
                      title="Remover bloco"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            Salvar Ciclo de Estudos
          </button>
        </div>
      </form>
    </Modal>
  );
}
