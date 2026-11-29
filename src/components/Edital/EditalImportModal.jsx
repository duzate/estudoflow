import React, { useEffect, useState } from 'react';
import Modal from '../Modal.jsx';
import { ClipboardList, Sparkles, Plus, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { organizeEditalWithAI } from '../../services/editalAI.js';

const PALETTE = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#3b82f6', // Blue
  '#14b8a6', // Teal
  '#f43f5e'  // Rose
];

const createId = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;

const cleanTopicTitle = (value) => value
  .trim()
  .replace(/^(?:[-*•–—]+\s*|\d+(?:\.\d+)*[.)-]?\s+)/, '')
  .trim();

const splitMergedTopic = (value) => {
  const text = String(value || '').trim();
  const parts = [];
  const boundary = /([.!?;])\s+(?=[\p{Lu}][^.!?;:]{2,80}:)/gu;
  let lastIndex = 0;
  for (const match of text.matchAll(boundary)) {
    const end = match.index + match[1].length;
    parts.push(text.slice(lastIndex, end).trim());
    lastIndex = match.index + match[0].length;
  }
  parts.push(text.slice(lastIndex).trim());
  return parts.filter(Boolean);
};

const createManualDiscipline = (index) => ({
  id: createId('disc'),
  name: '',
  weight: 3,
  color: PALETTE[index % PALETTE.length],
  topics: [],
  topicsText: ''
});

export default function EditalImportModal({
  isOpen,
  onClose,
  onSaveEdital,
  initialData = null,
  accessToken = null
}) {
  const [mode, setMode] = useState('paste'); // 'paste' | 'manual'
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [manualDisciplines, setManualDisciplines] = useState([]);
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiNotice, setAiNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialData?.title || '');
    setExamDate(initialData?.targetDate || '');
    setPasteText('');
    setAiError('');
    setAiNotice('');
    setIsOrganizing(false);
    setMode(initialData ? 'manual' : 'paste');
    let repairedTopics = false;
    setManualDisciplines((initialData?.disciplines || []).map((discipline) => {
      const topics = (discipline.topics || []).flatMap((topic) => {
        const titles = splitMergedTopic(topic.title);
        if (titles.length > 1) repairedTopics = true;
        return titles.map((title, index) => ({
          ...topic,
          id: index === 0 ? topic.id : createId('top'),
          title
        }));
      });
      return { ...discipline, topics, topicsText: topics.map((topic) => topic.title).join('\n') };
    }));
    if (initialData && repairedTopics) setAiNotice('Separei frases que pareciam tópicos agrupados. Confira e salve para aplicar a reorganização.');
  }, [isOpen, initialData]);

  // Parser function for pasted edital text
  const parsePastedText = (rawText) => {
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const parsedDisciplines = [];
    let currentDiscipline = null;
    let colorIndex = 0;

    lines.forEach((line) => {
      // Check if line looks like a topic (starts with -, *, number., or bullet)
      const isTopic = /^[-*•–—\d+(\.\d+)*\)]/i.test(line) || (line.startsWith('-') || line.startsWith('•'));
      
      if (!isTopic && (line.length < 55 && !line.endsWith('.'))) {
        // New discipline header
        currentDiscipline = {
          id: `disc-${Date.now()}-${parsedDisciplines.length}`,
          name: line.replace(/^#+\s*/, ''),
          weight: 3,
          color: PALETTE[colorIndex % PALETTE.length],
          topics: []
        };
        colorIndex++;
        parsedDisciplines.push(currentDiscipline);
      } else {
        // It's a topic under current discipline
        const cleanTopic = line.replace(/^[-*•–—\d+\.\)\s]+/, '').trim();
        if (cleanTopic) {
          if (!currentDiscipline) {
            currentDiscipline = {
              id: `disc-${Date.now()}-0`,
              name: 'Conhecimentos Gerais',
              weight: 3,
              color: PALETTE[0],
              topics: []
            };
            parsedDisciplines.push(currentDiscipline);
          }
          currentDiscipline.topics.push({
            id: `top-${Date.now()}-${currentDiscipline.topics.length}`,
            title: cleanTopic,
            theoryDone: false,
            questionsDone: false,
            reviewDone: false
          });
        }
      }
    });

    return parsedDisciplines;
  };

  const previewParsed = mode === 'paste' ? parsePastedText(pasteText) : manualDisciplines;
  const totalParsedTopics = previewParsed.reduce((sum, d) => sum + d.topics.length, 0);

  const handleOrganizeWithAI = async () => {
    setAiError('');
    setAiNotice('');
    setIsOrganizing(true);
    try {
      const disciplines = await organizeEditalWithAI(accessToken, { text: pasteText, title });
      setManualDisciplines(disciplines.map((discipline, index) => ({
        id: createId('disc'),
        name: discipline.name,
        weight: 3,
        color: PALETTE[index % PALETTE.length],
        topics: discipline.topics.flatMap((topicTitle) => splitMergedTopic(cleanTopicTitle(topicTitle))).map((title) => ({
          id: createId('top'), title,
          theoryDone: false, questionsDone: false, reviewDone: false
        })).filter((topic) => topic.title),
        topicsText: discipline.topics.flatMap((topicTitle) => splitMergedTopic(cleanTopicTitle(topicTitle))).filter(Boolean).join('\n')
      })).filter((discipline) => discipline.topics.length));
      setMode('manual');
      setAiNotice('O edital foi organizado. Revise e ajuste as disciplinas e os tópicos antes de salvar.');
    } catch (error) {
      setAiError(error.message || 'Não foi possível organizar o edital.');
    } finally {
      setIsOrganizing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalDisciplines = mode === 'paste' ? parsePastedText(pasteText) : manualDisciplines;

    const normalizedDisciplines = finalDisciplines.map((discipline) => {
      const { topicsText, ...disciplineFields } = discipline;
      const seenTopics = new Set();
      const topics = (discipline.topics || []).map((topic) => ({
        ...topic,
        title: cleanTopicTitle(topic.title || '')
      })).filter((topic) => {
        const key = topic.title.toLocaleLowerCase('pt-BR');
        if (!key || seenTopics.has(key)) return false;
        seenTopics.add(key);
        return true;
      });
      return { ...disciplineFields, name: discipline.name.trim(), topics };
    }).filter((discipline) => discipline.name && discipline.topics.length > 0);

    if (normalizedDisciplines.length === 0) {
      alert('Adicione pelo menos uma disciplina com tópicos para o seu edital.');
      return;
    }

    const editalData = {
      id: initialData?.id || `edital-${Date.now()}`,
      title: title.trim() || 'Meu Concurso 2026',
      targetDate: examDate || '',
      updatedAt: new Date().toISOString(),
      disciplines: normalizedDisciplines
    };

    onSaveEdital(editalData);
    onClose();
  };

  const handleAddManualDiscipline = () => {
    setManualDisciplines([
      ...manualDisciplines,
      createManualDiscipline(manualDisciplines.length)
    ]);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Criar / Importar Edital Verticalizado" maxWidth="740px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Title and Date */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Nome do Concurso ou Cargo
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Concurso Caixa 2026 — Técnico Bancário"
              className="input-field"
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Data da Prova (Opcional)
            </label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        {/* Mode switcher */}
        <div style={{ display: 'flex', background: 'var(--bg-secondary)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', gap: '4px' }}>
          <button
            type="button"
            onClick={() => setMode('paste')}
            className="btn"
            style={{
              flex: 1,
              padding: '8px',
              fontSize: '0.85rem',
              backgroundColor: mode === 'paste' ? 'var(--primary)' : 'transparent',
              color: mode === 'paste' ? '#ffffff' : 'var(--text-secondary)'
            }}
          >
            <ClipboardList size={16} />
            <span>Colar Conteúdo do Edital (Rápido)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className="btn"
            style={{
              flex: 1,
              padding: '8px',
              fontSize: '0.85rem',
              backgroundColor: mode === 'manual' ? 'var(--primary)' : 'transparent',
              color: mode === 'manual' ? '#ffffff' : 'var(--text-secondary)'
            }}
          >
            <span>Montar Disciplinas Manualmente</span>
          </button>
        </div>

        {/* Mode 1: Quick Paste */}
        {mode === 'paste' ? (
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Cole o texto do conteúdo programático copiado do edital:
            </label>
            <textarea
              rows="9"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="textarea-field"
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', lineHeight: 1.5 }}
              placeholder={`Língua Portuguesa
- Compreensão e interpretação de textos
- Ortografia oficial e acentuação
- Crase e regência verbal
- Concordância nominal e verbal

Direito Administrativo
- Princípios da administração pública
- Atos administrativos e poderes
- Licitações e contratos`}
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              💡 <strong>Dica:</strong> Coloque o nome da disciplina em uma linha e os tópicos abaixo começando com hífen (<code>-</code>) ou números.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginTop: '12px' }}>
              <button type="button" className="btn btn-secondary" onClick={handleOrganizeWithAI} disabled={isOrganizing || pasteText.trim().length < 20}>
                {isOrganizing ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                <span>{isOrganizing ? 'Organizando edital...' : 'Organizar com IA gratuita'}</span>
              </button>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>O texto será enviado ao Google Gemini. No plano gratuito, ele pode ser usado para melhorar produtos do Google; envie apenas o conteúdo público do edital.</span>
            </div>
            {aiError && <p role="alert" style={{ color: '#f87171', fontSize: '0.82rem', margin: '8px 0 0' }}><AlertCircle size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />{aiError}</p>}

            {/* Live Parsing Preview */}
            {previewParsed.length > 0 && pasteText.trim() && (
              <div style={{ marginTop: '14px', background: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-emerald)', fontSize: '0.825rem', fontWeight: 700, marginBottom: '8px' }}>
                  <CheckCircle2 size={16} />
                  <span>Prévia rápida: {previewParsed.length} disciplinas e {totalParsedTopics} tópicos:</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {previewParsed.map((d, i) => (
                    <span
                      key={i}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        background: `${d.color}20`,
                        color: d.color,
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        border: `1px solid ${d.color}40`
                      }}
                    >
                      {d.name} ({d.topics.length} tópicos)
                    </span>
                  ))}
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', margin: '10px 0 0' }}>
                  Editais copiados de PDF podem trazer tópicos corridos. Use “Organizar com IA gratuita” para tentar separar o conteúdo completo e revise antes de salvar.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Mode 2: Manual Builder */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '350px', overflowY: 'auto' }}>
            {aiNotice && <p role="status" style={{ color: 'var(--accent-emerald)', fontSize: '0.82rem', margin: 0 }}>{aiNotice}</p>}
            {manualDisciplines.map((disc, dIdx) => (
              <div key={disc.id || dIdx} style={{ background: 'var(--bg-secondary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                  <input
                    type="text"
                    value={disc.name}
                    onChange={(e) => {
                      setManualDisciplines((current) => current.map((item, index) => index === dIdx ? { ...item, name: e.target.value } : item));
                    }}
                    placeholder="Nome da Disciplina"
                    className="input-field"
                    style={{ flex: 2, fontWeight: 700 }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Peso:</span>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={disc.weight || 3}
                      onChange={(e) => {
                        setManualDisciplines((current) => current.map((item, index) => index === dIdx ? { ...item, weight: Number(e.target.value) } : item));
                      }}
                      className="input-field"
                      style={{ width: '48px', padding: '4px', textAlign: 'center' }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setManualDisciplines(manualDisciplines.filter((_, idx) => idx !== dIdx))}
                    className="btn btn-ghost"
                    style={{ padding: '6px', color: '#f43f5e' }}
                    title="Excluir disciplina"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Topics textarea */}
                <textarea
                  rows="3"
                  value={disc.topicsText ?? disc.topics.map((t) => t.title).join('\n')}
                  onChange={(e) => {
                    const topicsText = e.target.value;
                    const updatedTopics = topicsText.split(/\r?\n/).map(cleanTopicTitle).filter(Boolean).map((title) => {
                      const existing = disc.topics.find((topic) => topic.title === title);
                      return existing || { id: createId('top'), title, theoryDone: false, questionsDone: false, reviewDone: false };
                    });
                    setManualDisciplines((current) => current.map((item, index) => index === dIdx ? { ...item, topicsText, topics: updatedTopics } : item));
                  }}
                  className="textarea-field"
                  style={{ fontSize: '0.8rem' }}
                  spellCheck
                  placeholder="Um tópico por linha..."
                />
              </div>
            ))}

            <button type="button" onClick={handleAddManualDiscipline} className="btn btn-secondary" style={{ alignSelf: 'flex-start' }}>
              <Plus size={14} />
              <span>Adicionar Disciplina</span>
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={totalParsedTopics === 0}>
            <Sparkles size={16} />
            <span>Salvar Edital Verticalizado</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
