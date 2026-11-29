import React, { useState } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle2, Eye, X, Sparkles } from 'lucide-react';
import Modal from '../Modal.jsx';

// Parser: attempts to detect common question formats from pasted text
function parseQuestionsFromText(text, subjectId) {
  const questions = [];
  
  // Split by question patterns: "1.", "1)", "Questão 1", "Q1.", etc.
  const questionBlocks = text.split(/(?=(?:^|\n)\s*(?:(?:Questão|Quest[aã]o|Q)\s*\.?\s*)?(\d+)\s*[.):\-–]\s)/im);
  
  // Regroup: filter empty and try parsing each block
  let currentBlock = '';
  const blocks = [];
  
  for (const part of questionBlocks) {
    currentBlock += part;
    // Check if this block looks like it contains a question with alternatives
    if (/\b[A-E]\s*[.)]\s*.+/i.test(currentBlock) || /\b(?:Certo|Errado|Verdadeiro|Falso)\b/i.test(currentBlock)) {
      blocks.push(currentBlock.trim());
      currentBlock = '';
    }
  }
  if (currentBlock.trim()) {
    blocks.push(currentBlock.trim());
  }

  // If no blocks found with pattern, try splitting by double newlines
  const finalBlocks = blocks.length > 1 ? blocks : text.split(/\n\s*\n\s*\n/).filter((b) => b.trim());

  for (const block of finalBlocks) {
    const q = parseSingleQuestion(block.trim(), subjectId);
    if (q) {
      questions.push(q);
    }
  }

  return questions;
}

function parseSingleQuestion(block, subjectId) {
  if (!block || block.length < 15) return null;

  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;

  // Try to detect multiple choice alternatives
  const altRegex = /^([A-E])\s*[.):\-–]\s*(.+)/i;
  const alternatives = [];
  const statementLines = [];
  let inAlternatives = false;
  let correctAnswer = '';
  let gabarito = '';

  for (const line of lines) {
    // Check for "Gabarito: X" or "Resposta: X"
    const gabMatch = line.match(/^(?:Gabarito|Resposta|Gab|Resp)\s*[.:]\s*([A-E])/i);
    if (gabMatch) {
      gabarito = gabMatch[1].toUpperCase();
      continue;
    }

    const altMatch = line.match(altRegex);
    if (altMatch) {
      inAlternatives = true;
      alternatives.push({
        letter: altMatch[1].toUpperCase(),
        text: altMatch[2].trim()
      });
    } else if (!inAlternatives) {
      // Remove leading question number
      const cleaned = line.replace(/^\s*(?:(?:Questão|Quest[aã]o|Q)\s*\.?\s*)?\d+\s*[.):\-–]\s*/i, '');
      if (cleaned) statementLines.push(cleaned);
    }
  }

  const statement = statementLines.join(' ').trim();
  if (!statement || statement.length < 10) return null;

  // Detect true_false
  const isTrueFalse = alternatives.length === 0 && /\b(?:Certo|Errado|Verdadeiro|Falso|Julgue)\b/i.test(block);

  let type = 'multiple_choice';
  let finalAlts = alternatives;

  if (isTrueFalse || alternatives.length === 2) {
    const hasCE = alternatives.some((a) => a.letter === 'C' && /certo/i.test(a.text)) &&
                  alternatives.some((a) => a.letter === 'E' && /errado/i.test(a.text));
    if (isTrueFalse || hasCE) {
      type = 'true_false';
      finalAlts = [
        { letter: 'C', text: 'Certo' },
        { letter: 'E', text: 'Errado' }
      ];
    }
  }

  if (type === 'multiple_choice' && alternatives.length < 2) return null;

  // Ensure we have all 5 letters for MC
  if (type === 'multiple_choice') {
    const letters = ['A', 'B', 'C', 'D', 'E'];
    finalAlts = letters.map((letter) => {
      const existing = alternatives.find((a) => a.letter === letter);
      return existing || { letter, text: '' };
    });
  }

  if (gabarito) correctAnswer = gabarito;

  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subjectId,
    type,
    statement,
    alternatives: finalAlts,
    correctAnswer,
    explanation: '',
    source: '',
    difficulty: 'medium',
    createdAt: new Date().toISOString(),
    attempts: []
  };
}

export default function QuestionImport({ isOpen, onClose, onImport, subjects }) {
  const [rawText, setRawText] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [source, setSource] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [step, setStep] = useState('input'); // 'input' | 'preview'
  const [editingIdx, setEditingIdx] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);

  const handleParse = () => {
    const questions = parseQuestionsFromText(rawText, subjectId);
    if (source.trim()) {
      questions.forEach((q) => { q.source = source.trim(); });
    }
    setParsedQuestions(questions);
    setStep('preview');
  };

  const handleConfirmImport = async () => {
    const validQuestions = parsedQuestions.filter((q) => q.correctAnswer);
    setIsImporting(true); setImportProgress({ done: 0, total: validQuestions.length });
    try {
      await onImport(validQuestions, (done, total) => setImportProgress({ done, total }));
      handleReset(); onClose();
    } catch (error) {
      window.alert(`Falha ao importar questões: ${error.message}`);
    } finally { setIsImporting(false); setImportProgress(null); }
  };

  const handleReset = () => {
    setRawText('');
    setParsedQuestions([]);
    setStep('input');
    setEditingIdx(null);
  };

  const handleRemoveQuestion = (idx) => {
    setParsedQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSetCorrectAnswer = (qIdx, letter) => {
    setParsedQuestions((prev) => {
      const updated = [...prev];
      updated[qIdx] = { ...updated[qIdx], correctAnswer: letter };
      return updated;
    });
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={() => { handleReset(); onClose(); }} title="Importar Questões em Lote">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '70vh', overflowY: 'auto', padding: '4px' }}>
        {step === 'input' ? (
          <>
            {/* Instructions */}
            <div style={{
              padding: '14px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--primary)', fontWeight: 700 }}>
                <Sparkles size={16} />
                <span>Como funciona a importação</span>
              </div>
              <p>Cole o texto com as questões no campo abaixo. O parser reconhece formatos comuns:</p>
              <ul style={{ margin: '6px 0', paddingLeft: '18px' }}>
                <li><strong>Numeradas:</strong> "1) Enunciado..." ou "1. Enunciado..."</li>
                <li><strong>Alternativas:</strong> "A) texto" ou "a. texto"</li>
                <li><strong>Gabarito:</strong> "Gabarito: B" ao final de cada questão</li>
                <li><strong>Certo/Errado:</strong> Questões com "Julgue" são detectadas automaticamente</li>
              </ul>
            </div>

            {/* Subject + Source */}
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
                  Fonte / Banca
                </label>
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Ex: CESPE 2023"
                  className="input-field"
                  style={{ width: '100%', padding: '10px 12px' }}
                />
              </div>
            </div>

            {/* Text area */}
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
                Cole o texto com as questões
              </label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={"1) Qual é a complexidade do QuickSort no pior caso?\nA) O(n)\nB) O(n log n)\nC) O(n²)\nD) O(log n)\nE) O(1)\nGabarito: C\n\n2) A busca binária exige um array ordenado.\nC) Certo\nE) Errado\nGabarito: C"}
                className="input-field"
                rows={12}
                style={{
                  width: '100%',
                  padding: '12px',
                  resize: 'vertical',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '0.82rem',
                  lineHeight: 1.6
                }}
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '6px' }}>
              <button onClick={() => { handleReset(); onClose(); }} className="btn btn-secondary" style={{ padding: '10px 20px' }}>
                Cancelar
              </button>
              <button
                onClick={handleParse}
                disabled={!rawText.trim()}
                className="btn btn-primary"
                style={{
                  padding: '10px 24px',
                  opacity: rawText.trim() ? 1 : 0.5,
                  cursor: rawText.trim() ? 'pointer' : 'not-allowed'
                }}
              >
                <Eye size={16} />
                <span>Analisar e Pré-visualizar</span>
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Preview */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: parsedQuestions.length > 0
                ? 'rgba(16, 185, 129, 0.08)'
                : 'rgba(244, 63, 94, 0.08)',
              border: `1px solid ${parsedQuestions.length > 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {parsedQuestions.length > 0 ? (
                  <CheckCircle2 size={18} color="#10b981" />
                ) : (
                  <AlertCircle size={18} color="#f43f5e" />
                )}
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  {parsedQuestions.length > 0
                    ? `${parsedQuestions.length} questão(ões) detectada(s)`
                    : 'Nenhuma questão detectada. Tente ajustar o formato.'}
                </span>
              </div>
              <button onClick={() => setStep('input')} className="btn btn-ghost" style={{ fontSize: '0.8rem', gap: '6px' }}>
                ← Voltar e editar
              </button>
            </div>

            {/* Warning about missing correct answers */}
            {parsedQuestions.some((q) => !q.correctAnswer) && (
              <div style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
                fontSize: '0.8rem',
                color: '#f59e0b',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} />
                <span>Questões sem gabarito marcado serão ignoradas na importação. Clique nas alternativas para definir.</span>
              </div>
            )}

            {/* Questions list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {parsedQuestions.slice(0, 50).map((q, qIdx) => (
                <div
                  key={qIdx}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: `1px solid ${q.correctAnswer ? 'var(--border-subtle)' : 'rgba(245, 158, 11, 0.3)'}`,
                    position: 'relative'
                  }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: 'rgba(99, 102, 241, 0.12)',
                        color: 'var(--primary)'
                      }}>
                        Q{qIdx + 1}
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: q.type === 'true_false' ? 'rgba(6, 182, 212, 0.12)' : 'rgba(139, 92, 246, 0.12)',
                        color: q.type === 'true_false' ? '#06b6d4' : '#8b5cf6'
                      }}>
                        {q.type === 'true_false' ? 'C/E' : 'Múltipla Escolha'}
                      </span>
                      {q.correctAnswer && (
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          background: 'rgba(16, 185, 129, 0.12)',
                          color: '#10b981'
                        }}>
                          Gab: {q.correctAnswer}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleRemoveQuestion(qIdx)}
                      className="btn btn-ghost"
                      style={{ padding: '4px', color: 'var(--accent-rose)' }}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* Statement */}
                  <p style={{ fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '10px', color: 'var(--text-primary)' }}>
                    {q.statement}
                  </p>

                  {/* Alternatives */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {q.alternatives.map((alt) => (
                      <div
                        key={alt.letter}
                        onClick={() => handleSetCorrectAnswer(qIdx, alt.letter)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                          transition: 'all 0.15s ease',
                          background: q.correctAnswer === alt.letter ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                          border: q.correctAnswer === alt.letter
                            ? '1px solid rgba(16, 185, 129, 0.3)'
                            : '1px solid transparent'
                        }}
                      >
                        <span style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          flexShrink: 0,
                          background: q.correctAnswer === alt.letter ? '#10b981' : 'var(--bg-tertiary)',
                          color: q.correctAnswer === alt.letter ? '#fff' : 'var(--text-muted)'
                        }}>
                          {alt.letter}
                        </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{alt.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {parsedQuestions.length > 50 && <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Visualização limitada às primeiras 50 questões; todas as {parsedQuestions.length} válidas serão importadas em lotes.</p>}
            {importProgress && <p role="status">Importando {importProgress.done} de {importProgress.total}…</p>}
            {/* Import actions */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              <button onClick={() => { handleReset(); onClose(); }} className="btn btn-secondary" style={{ padding: '10px 20px' }}>
                Cancelar
              </button>
              <button
                onClick={handleConfirmImport}
                disabled={isImporting || !parsedQuestions.some((q) => q.correctAnswer)}
                className="btn btn-primary"
                style={{
                  padding: '10px 24px',
                  opacity: parsedQuestions.some((q) => q.correctAnswer) ? 1 : 0.5,
                  cursor: parsedQuestions.some((q) => q.correctAnswer) ? 'pointer' : 'not-allowed'
                }}
              >
                <Upload size={16} />
                <span>{isImporting ? `Importando ${importProgress?.done || 0}/${importProgress?.total || 0}…` : `Importar ${parsedQuestions.filter((q) => q.correctAnswer).length} Questão(ões)`}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
