import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, CheckCircle2, Clock3, Copy, Loader2, Pencil, Play, Plus, Search, Sparkles, Star, Target, Trash2, X } from 'lucide-react';
import { generateEditalStudyContent } from '../../services/editalContent.js';

const formLabelStyle = { display: 'flex', flexDirection: 'column', gap: 6, color: 'var(--text-primary)', fontSize: '0.84rem', fontWeight: 700 };
const formInputStyle = { width: '100%', minWidth: 0, boxSizing: 'border-box', padding: '10px 11px', borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', font: 'inherit', fontWeight: 400 };
const formTextareaStyle = { width: '100%', minWidth: 0, boxSizing: 'border-box', resize: 'vertical', padding: 11, borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', font: 'inherit', fontWeight: 400, lineHeight: 1.5 };
const hasDueReview = (item, progress) => Object.values(progress[item.id]?.cardReviews || {}).some((review) => review.dueAt && new Date(review.dueAt).getTime() <= Date.now());

export default function StudyLibrary({ subjects = [], progress = {}, onSaveProgress, onViewQuestions, customMaterials = [], onSaveMaterials, edital, activeCycleBlock, onStartStudy, onAddToFlashcards, onDeleteLibraryFlashcards, accessToken }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState('recent');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formMode, setFormMode] = useState('create');
  const [formMessage, setFormMessage] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [contentTopicId, setContentTopicId] = useState('');
  const [newContent, setNewContent] = useState({ title: '', subject: '', category: 'Resumo', description: '', body: '', sourceUrl: '', cards: '' });
  const [selectedId, setSelectedId] = useState('');
  const [material, setMaterial] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [revealedCards, setRevealedCards] = useState({});

  const materials = useMemo(() => customMaterials, [customMaterials]);

  const categories = useMemo(() => [...new Set(materials.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [materials]);
  const filteredMaterials = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR');
    return materials.filter((item) => {
      const matchesQuery = !query || [item.title, item.subtitle, item.subject, item.category, item.description, ...(item.tags || [])]
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(query));
      return matchesQuery && (categoryFilter === 'all' || item.category === categoryFilter)
        && (!favoritesOnly || progress[item.id]?.isFavorite)
        && (!dueOnly || hasDueReview(item, progress));
    }).sort((a, b) => sortOrder === 'title'
      ? a.title.localeCompare(b.title, 'pt-BR')
      : new Date(b.createdAt || b.updatedAt.split('/').reverse().join('-')).getTime() - new Date(a.createdAt || a.updatedAt.split('/').reverse().join('-')).getTime());
  }, [materials, search, categoryFilter, favoritesOnly, dueOnly, sortOrder, progress]);

  const materialsBySubject = useMemo(() => {
    const groups = new Map();
    filteredMaterials.forEach((item) => {
      const subject = item.subject?.trim() || 'Sem matéria';
      const key = subject.toLocaleLowerCase('pt-BR');
      if (!groups.has(key)) groups.set(key, { subject, items: [] });
      groups.get(key).items.push(item);
    });
    return [...groups.values()];
  }, [filteredMaterials]);

  const selectedMaterial = filteredMaterials.find((item) => item.id === selectedId) || filteredMaterials[0];
  const readCount = materials.filter((item) => progress[item.id]?.isRead).length;
  const dueReviewCount = materials.reduce((count, item) => count + Object.values(progress[item.id]?.cardReviews || {}).filter((review) => review.dueAt && new Date(review.dueAt).getTime() <= Date.now()).length, 0);
  const selectedProgress = progress[selectedMaterial?.id] || {};
  const selectedTopic = edital?.disciplines?.flatMap((discipline) => (discipline.topics || []).map((topic) => ({ discipline, topic })))
    .find(({ discipline, topic }) => discipline.id === selectedProgress.editalLink?.disciplineId && topic.id === selectedProgress.editalLink?.topicId);
  const editalTopicOptions = (edital?.disciplines || []).flatMap((discipline) => (discipline.topics || []).map((topic) => ({ discipline, topic })));
  const normalizeSubjectName = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
  const contentDiscipline = (edital?.disciplines || []).find((item) => normalizeSubjectName(item.name) === normalizeSubjectName(newContent.subject));
  const contentTopics = contentDiscipline?.topics || [];
  const contentTopic = contentTopics.find((topic) => topic.id === contentTopicId);
  const activeCycleSubject = subjects.find((subject) => subject.id === activeCycleBlock?.subjectId);
  const isCurrentCycleSubject = activeCycleSubject?.name?.toLocaleLowerCase('pt-BR') === selectedMaterial?.subject?.toLocaleLowerCase('pt-BR');

  const handleGenerateEditalContent = async () => {
    if (!contentDiscipline) {
      setFormMessage('Escolha uma matéria que esteja no edital verticalizado.');
      setFormNotice('');
      return;
    }
    if (!contentTopic) {
      setFormMessage('Selecione um tópico do edital para gerar um material independente.');
      setFormNotice('');
      return;
    }
    if (newContent.body.trim()) {
      setFormMessage('Para gerar um rascunho novo, limpe primeiro o campo Conteúdo.');
      setFormNotice('');
      return;
    }
    setIsGeneratingContent(true);
    setFormMessage('');
    setFormNotice('');
    try {
      const result = await generateEditalStudyContent(accessToken, {
        subject: contentDiscipline.name,
        topics: [contentTopic.title]
      });
      setNewContent((current) => ({
        ...current,
        title: current.title.trim() || contentTopic.title.slice(0, 100),
        subject: contentDiscipline.name,
        category: 'Guia por tópico',
        description: `Material sobre “${contentTopic.title}”, gerado com base no edital “${edital?.title || 'meu concurso'}”. Revise as referências legais antes de estudar.`,
        body: result.body,
        sourceUrl: result.sources?.[0]?.[1] || ''
      }));
      setFormNotice('Material deste tópico gerado. Revise o conteúdo e as fontes oficiais; ele só será salvo quando você clicar em “Salvar conteúdo”.');
    } catch (error) {
      setFormMessage(error.message || 'Não foi possível gerar o conteúdo.');
    } finally {
      setIsGeneratingContent(false);
    }
  };

  useEffect(() => {
    if (!selectedMaterial) { setMaterial(null); return undefined; }
    let active = true;
    setMaterial(null);
    setIsLoading(true);
    setLoadError('');
    (selectedMaterial.content ? Promise.resolve({ material: selectedMaterial.content }) : selectedMaterial.load())
      .then((module) => { if (active) setMaterial(module.material); })
      .catch((error) => { if (active) setLoadError(`Não foi possível abrir este conteúdo: ${error.message}`); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [selectedMaterial?.id]);

  useEffect(() => {
    setNoteDraft(progress[selectedMaterial?.id]?.notes || '');
    setRevealedCards({});
  }, [selectedMaterial?.id]);

  const updateProgress = (patch) => {
    const id = selectedMaterial?.id || selectedId;
    const current = progress[id] || {};
    onSaveProgress({ ...progress, [id]: { ...current, ...patch } });
  };

  const saveNotes = () => updateProgress({ notes: noteDraft, notesUpdatedAt: new Date().toISOString() });

  const recordCardReview = (index, remembered) => {
    const reviews = selectedProgress.cardReviews || {};
    const previous = reviews[index] || { repetitions: 0 };
    const intervalsInDays = [1, 3, 7, 14, 30];
    const intervalMinutes = remembered ? intervalsInDays[Math.min(previous.repetitions || 0, intervalsInDays.length - 1)] * 24 * 60 : 10;
    const dueAt = new Date(Date.now() + intervalMinutes * 60 * 1000).toISOString();
    updateProgress({
      cardReviews: {
        ...reviews,
        [index]: { repetitions: remembered ? (previous.repetitions || 0) + 1 : 0, intervalMinutes, dueAt, lastReviewedAt: new Date().toISOString(), lastResult: remembered ? 'remembered' : 'forgot' }
      }
    });
  };

  const linkToEditalTopic = (value) => {
    if (!value) { updateProgress({ editalLink: null }); return; }
    const [disciplineId, topicId] = value.split('::');
    updateProgress({ editalLink: { disciplineId, topicId } });
  };

  const handleCreateMaterial = (event) => {
    event.preventDefault();
    const title = newContent.title.trim();
    const subject = newContent.subject.trim();
    const body = newContent.body.trim();
    if (!title || !subject || !body) { setFormMessage('Preencha título, matéria e conteúdo para salvar.'); return; }
    let sourceUrl = newContent.sourceUrl.trim();
    if (sourceUrl) {
      try {
        const parsed = new URL(sourceUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('URL inválida');
        sourceUrl = parsed.toString();
      } catch { setFormMessage('Informe um link válido começando com https:// ou http://.'); return; }
    }
    const recallCards = newContent.cards.split('\n').map((line) => {
      const separator = line.indexOf('|');
      return separator < 1 ? null : { question: line.slice(0, separator).trim(), answer: line.slice(separator + 1).trim() };
    }).filter((card) => card?.question && card?.answer);
    const editingMaterial = editingId ? customMaterials.find((item) => item.id === editingId) : null;
    const id = editingMaterial?.id || `custom-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
    const category = newContent.category.trim() || 'Resumo';
    const created = {
      ...editingMaterial,
      id, title, subject, category, subtitle: category,
      estimatedMinutes: Math.max(1, Math.ceil(body.split(/\s+/).length / 180)),
      updatedAt: new Date().toLocaleDateString('pt-BR'),
      createdAt: editingMaterial?.createdAt || new Date().toISOString(),
      sourceLabel: sourceUrl ? 'Fonte do conteúdo' : 'Conteúdo pessoal', sourceUrl,
      description: newContent.description.trim() || 'Material cadastrado por você.',
      tags: [title, subject, category], isCustom: true,
      content: {
        sections: [{ id: `${id}-section`, heading: title, summary: newContent.description.trim() || 'Conteúdo cadastrado por você.', lawText: body }],
        recallCards
      }
    };
    if (editingMaterial) {
      onSaveMaterials(customMaterials.map((item) => item.id === id ? created : item));
      onSaveProgress({ ...progress, [id]: { ...progress[id], cardReviews: {} } });
    } else onSaveMaterials([...customMaterials, created]);
    setSelectedId(id);
    setSearch('');
    setNewContent({ title: '', subject: '', category: 'Resumo', description: '', body: '', sourceUrl: '', cards: '' });
    setFormMessage(editingMaterial ? 'Material atualizado. A agenda de revisão dos cartões foi reiniciada.' : 'Material adicionado e salvo.');
    setEditingId(null);
    setFormMode('create');
    setShowCreateForm(false);
  };

  const handleEditMaterial = async (item) => {
    const contentData = item.content || (await item.load()).material;
    setSelectedId(item.id);
    setFormMode(item.isCustom ? 'edit' : 'fork');
    setEditingId(item.isCustom ? item.id : null);
    setNewContent({
      title: item.isCustom ? item.title : `${item.title} (minha cópia)`,
      subject: item.subject,
      category: item.category || 'Resumo',
      description: item.description || '',
      body: contentData.sections?.map((section) => `${section.heading}\n${section.summary}\n\n${section.lawText}`).join('\n\n') || '',
      sourceUrl: item.sourceUrl || '',
      cards: (contentData.recallCards || []).map((card) => `${card.question} | ${card.answer}`).join('\n')
    });
    setFormMessage('');
    setShowCreateForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMaterial = (item) => {
    if (!item.isCustom || !window.confirm(`Excluir o conteúdo “${item.title}”?`)) return;
    onSaveMaterials(customMaterials.filter((content) => content.id !== item.id));
    onDeleteLibraryFlashcards?.(item);
    onSaveProgress(Object.fromEntries(Object.entries(progress).filter(([id]) => id !== item.id)));
    setSelectedId('');
    setMaterial(null);
  };

  return (
    <section style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="glass-panel" style={{ padding: '24px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: 'var(--primary)', fontWeight: 700, fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}><BookOpen size={17} /> Biblioteca de estudo</div>
          <h2 style={{ fontSize: '1.65rem', fontFamily: 'var(--font-display)', margin: '8px 0 4px' }}>Leia, entenda e revise</h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Conteúdos por matéria, com marcação de leitura e revisão ativa.</p>
        </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="glass-panel" style={{ padding: '12px 16px', minWidth: 150 }}>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Conteúdos concluídos</span>
              <strong style={{ color: 'var(--primary)', fontSize: '1.2rem' }}>{readCount} / {materials.length}</strong>
            </div>
            <div className="glass-panel" style={{ padding: '12px 16px', minWidth: 125 }}>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cartões vencidos</span>
              <strong style={{ color: dueReviewCount ? 'var(--accent-amber)' : 'var(--accent-emerald)', fontSize: '1.2rem' }}>{dueReviewCount}</strong>
            </div>
          <button type="button" className="btn btn-primary" onClick={() => { setShowCreateForm((open) => !open); setFormMessage(''); setFormNotice(''); if (!showCreateForm) { setEditingId(null); setFormMode('create'); } }} style={{ gap: 7 }}>
            {showCreateForm ? <X size={17} /> : <Plus size={17} />}{showCreateForm ? 'Fechar' : 'Adicionar conteúdo'}
          </button>
        </div>
      </div>

      {!showCreateForm && formMessage && <p role="status" style={{ margin: '-8px 0 0', color: 'var(--accent-emerald)', fontSize: '0.88rem' }}>{formMessage}</p>}
      {showCreateForm && <form onSubmit={handleCreateMaterial} className="glass-panel" style={{ padding: '22px clamp(16px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 style={{ margin: '0 0 5px', fontSize: '1.2rem' }}>{formMode === 'edit' ? 'Editar material' : formMode === 'fork' ? 'Criar cópia editável' : 'Novo material'}</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>Cadastre anotações, resumos ou referências. Para cartões, escreva uma linha por cartão no formato pergunta | resposta.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <label style={formLabelStyle}>Título *<input required maxLength={100} value={newContent.title} onChange={(event) => setNewContent({ ...newContent, title: event.target.value })} placeholder="Ex.: Concordância verbal" style={formInputStyle} /></label>
          <label style={formLabelStyle}>Matéria *<input required list="study-library-subjects" maxLength={120} value={newContent.subject} onChange={(event) => { setNewContent({ ...newContent, subject: event.target.value }); setContentTopicId(''); }} placeholder="Ex.: Noções de Direito" style={formInputStyle} /><datalist id="study-library-subjects">{[...subjects.map((subject) => subject.name), ...(edital?.disciplines || []).map((discipline) => discipline.name)].map((name, index) => <option key={`${name}-${index}`} value={name} />)}</datalist></label>
          <label style={formLabelStyle}>Tópico do edital *<select required value={contentTopicId} onChange={(event) => setContentTopicId(event.target.value)} style={formInputStyle} disabled={!contentTopics.length}><option value="">{contentTopics.length ? 'Selecione um tópico' : 'Escolha uma matéria do edital'}</option>{contentTopics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</select></label>
          <label style={formLabelStyle}>Tipo de conteúdo<input maxLength={40} value={newContent.category} onChange={(event) => setNewContent({ ...newContent, category: event.target.value })} placeholder="Resumo, lei seca, teoria…" style={formInputStyle} /></label>
          <label style={formLabelStyle}>Link da fonte (opcional)<input type="url" maxLength={500} value={newContent.sourceUrl} onChange={(event) => setNewContent({ ...newContent, sourceUrl: event.target.value })} placeholder="https://…" style={formInputStyle} /></label>
        </div>
        <label style={formLabelStyle}>Resumo opcional<textarea maxLength={500} rows={2} value={newContent.description} onChange={(event) => setNewContent({ ...newContent, description: event.target.value })} placeholder="Uma breve descrição para ajudar a localizar este material" style={formTextareaStyle} /></label>
        <label style={formLabelStyle}>Conteúdo *
          <textarea required maxLength={100000} rows={10} value={newContent.body} onChange={(event) => setNewContent({ ...newContent, body: event.target.value })} placeholder="Digite ou cole aqui suas anotações e explicações…" style={formTextareaStyle} />
          <button type="button" className="btn btn-secondary" onClick={handleGenerateEditalContent} disabled={isGeneratingContent || !contentTopic || Boolean(newContent.body.trim())} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
            {isGeneratingContent ? <Loader2 size={16} /> : <Sparkles size={16} />}
            <span>{isGeneratingContent ? 'Gerando material do tópico…' : 'Gerar material deste tópico com IA'}</span>
          </button>
          <small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Cada geração cria um material separado na biblioteca. Gere os tópicos um de cada vez.</small>
        </label>
        {formNotice && <p role="status" style={{ margin: 0, color: 'var(--accent-emerald)', fontSize: '0.84rem' }}>{formNotice}</p>}
        <label style={formLabelStyle}>Cartões de revisão (opcional)<textarea maxLength={6000} rows={4} value={newContent.cards} onChange={(event) => setNewContent({ ...newContent, cards: event.target.value })} placeholder={'Qual é a regra principal? | Escreva a resposta aqui.\nQual é uma exceção? | Descreva a exceção.'} style={formTextareaStyle} /><small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Cada linha vira um cartão. Linhas sem “|” são ignoradas.</small></label>
        {formMessage && <p role="alert" style={{ margin: 0, color: 'var(--accent-rose)' }}>{formMessage}</p>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><button type="submit" className="btn btn-primary" style={{ gap: 7 }}>{formMode === 'edit' ? <Pencil size={16} /> : <Plus size={16} />}{formMode === 'edit' ? 'Salvar alterações' : formMode === 'fork' ? 'Salvar como meu material' : 'Salvar conteúdo'}</button><button type="button" className="btn btn-secondary" onClick={() => { setShowCreateForm(false); setEditingId(null); setFormMode('create'); }}>Cancelar</button></div>
      </form>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 310px) minmax(0, 1fr)', alignItems: 'start', gap: 20 }}>
        <aside className="glass-panel" style={{ padding: 18, position: 'sticky', top: 100 }}>
          <label htmlFor="library-search" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 8 }}>Buscar conteúdo</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--border-subtle)', borderRadius: 9, background: 'var(--bg-secondary)', padding: '0 10px', marginBottom: 16 }}>
            <Search size={16} color="var(--text-muted)" />
            <input id="library-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Matéria, assunto ou artigo" aria-label="Buscar conteúdo da biblioteca" style={{ background: 'transparent', border: 0, outline: 0, color: 'var(--text-primary)', padding: '11px 0', width: '100%', minWidth: 0 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            <label htmlFor="library-category-filter" style={{ fontSize: '0.78rem', fontWeight: 700 }}>Tipo</label>
            <select id="library-category-filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} style={{ ...formInputStyle, padding: '9px 10px' }}>
              <option value="all">Todos os tipos</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            <select aria-label="Ordenar conteúdos" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} style={{ ...formInputStyle, padding: '9px 10px' }}>
              <option value="recent">Mais recentes</option><option value="title">Título (A–Z)</option>
            </select>
            <button type="button" className={favoritesOnly ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => setFavoritesOnly((value) => !value)} style={{ justifyContent: 'flex-start', gap: 7, padding: '8px 10px' }}><Star size={15} fill={favoritesOnly ? 'currentColor' : 'none'} /> Favoritos</button>
            <button type="button" className={dueOnly ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => setDueOnly((value) => !value)} style={{ justifyContent: 'flex-start', gap: 7, padding: '8px 10px' }}><Clock3 size={15} /> Para revisar hoje{dueReviewCount ? ` · ${dueReviewCount}` : ''}</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {materialsBySubject.map((group) => {
              const completedCount = group.items.filter((item) => progress[item.id]?.isRead).length;
              const isCurrentGroup = group.items.some((item) => item.id === selectedMaterial?.id);
              return <details key={group.subject.toLocaleLowerCase('pt-BR')} open={isCurrentGroup} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                <summary style={{ cursor: 'pointer', listStyle: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '12px 11px', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 750 }}>
                  <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{group.subject}</span>
                  <span style={{ flex: '0 0 auto', color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 600 }}>{completedCount}/{group.items.length}</span>
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0 8px 8px' }}>
                  {group.items.map((item) => {
                    const active = item.id === selectedMaterial?.id;
                    const completed = Boolean(progress[item.id]?.isRead);
                    return <div key={item.id} style={{ display: 'flex', alignItems: 'stretch', gap: 4 }}>
                      <button type="button" onClick={() => setSelectedId(item.id)} className="btn" aria-pressed={active} style={{ flex: 1, minWidth: 0, textAlign: 'left', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 9, padding: '10px 9px', borderRadius: 8, border: `1px solid ${active ? 'var(--primary)' : 'var(--border-subtle)'}`, background: active ? 'rgba(99, 102, 241, 0.1)' : 'transparent', color: 'var(--text-primary)' }}>
                        {completed ? <CheckCircle2 size={16} color="var(--accent-emerald)" /> : <BookOpen size={16} color={active ? 'var(--primary)' : 'var(--text-muted)'} />}
                        <span style={{ minWidth: 0 }}><strong style={{ display: 'block', fontSize: '0.82rem', lineHeight: 1.35, overflowWrap: 'anywhere' }}>{item.title}</strong><small style={{ display: 'block', color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.3 }}>{item.isCustom ? 'Seu material · ' : ''}{item.subtitle.split('·').at(-1).trim()}</small></span>
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => handleEditMaterial(item)} title={item.isCustom ? 'Editar seu material' : 'Criar uma cópia editável'} aria-label={item.isCustom ? `Editar ${item.title}` : `Criar cópia editável de ${item.title}`} style={{ alignSelf: 'center', padding: 8, flex: '0 0 auto' }}>{item.isCustom ? <Pencil size={15} /> : <Copy size={15} />}</button>
                    </div>;
                  })}
                </div>
              </details>;
            })}
            {filteredMaterials.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '10px 4px' }}>Nenhum conteúdo corresponde à busca.</p>}
          </div>
        </aside>

        {selectedMaterial && <article className="glass-panel" style={{ padding: 'clamp(20px, 4vw, 36px)', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--primary)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{selectedMaterial.category} · {selectedMaterial.subject}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: '0.78rem' }}><Clock3 size={14} /> {selectedMaterial.estimatedMinutes} min</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', lineHeight: 1.2, fontFamily: 'var(--font-display)', margin: '0 0 8px' }}>{selectedMaterial.title}</h1>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 18px' }}>{selectedMaterial.description}</p>

          <div className="glass-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className={selectedProgress.isFavorite ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => updateProgress({ isFavorite: !selectedProgress.isFavorite })} style={{ gap: 7 }}><Star size={16} fill={selectedProgress.isFavorite ? 'currentColor' : 'none'} />{selectedProgress.isFavorite ? 'Favorito' : 'Adicionar aos favoritos'}</button>
              <button type="button" className="btn btn-secondary" onClick={() => handleEditMaterial(selectedMaterial)} style={{ gap: 7 }}>{selectedMaterial.isCustom ? <Pencil size={16} /> : <Copy size={16} />}{selectedMaterial.isCustom ? 'Editar este material' : 'Criar cópia editável'}</button>
            </div>
            <label style={formLabelStyle}>Vincular a tópico do edital
              <select value={selectedProgress.editalLink ? `${selectedProgress.editalLink.disciplineId}::${selectedProgress.editalLink.topicId}` : ''} onChange={(event) => linkToEditalTopic(event.target.value)} style={{ ...formInputStyle, padding: '9px 10px' }}>
                <option value="">Sem vínculo</option>
                {editalTopicOptions.map(({ discipline, topic }) => <option key={`${discipline.id}::${topic.id}`} value={`${discipline.id}::${topic.id}`}>{discipline.name} · {topic.title || topic.name}</option>)}
              </select>
            </label>
            {selectedTopic && <small style={{ color: 'var(--text-secondary)' }}>Progresso no edital: teoria {selectedTopic.topic.theoryDone ? '✓' : '○'} · questões {selectedTopic.topic.questionsDone ? '✓' : '○'} · revisão {selectedTopic.topic.reviewDone ? '✓' : '○'}</small>}
            {activeCycleSubject && <small style={{ color: isCurrentCycleSubject ? 'var(--accent-emerald)' : 'var(--text-secondary)' }}>{isCurrentCycleSubject ? 'Este conteúdo corresponde ao bloco atual do ciclo.' : `Bloco atual do ciclo: ${activeCycleSubject.name}. Você pode iniciar uma sessão livre nesta matéria.`}</small>}
            <button type="button" className="btn btn-primary" onClick={() => onStartStudy?.(selectedMaterial.subject)} style={{ gap: 7, alignSelf: 'flex-start' }}><Play size={16} /> Estudar agora com Pomodoro</button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: 10, marginBottom: 24, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
            <span>{selectedMaterial.isCustom ? `Material pessoal · adicionado em ${selectedMaterial.updatedAt}.` : `Texto consultado em ${selectedMaterial.updatedAt}.`}</span>
            {selectedMaterial.sourceUrl && <a href={selectedMaterial.sourceUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--primary)', fontWeight: 700 }}>{selectedMaterial.sourceLabel}<ArrowUpRight size={14} /></a>}
          </div>

          {isLoading && <p role="status" style={{ color: 'var(--text-secondary)' }}>Carregando material…</p>}
          {loadError && <p role="alert" style={{ color: 'var(--accent-rose)' }}>{loadError}</p>}
          {material && <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {material.sections.map((section) => <details key={section.id} open style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden' }}>
                <summary style={{ cursor: 'pointer', padding: '14px 16px', fontWeight: 750, background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>{section.heading}</summary>
                <div style={{ padding: '16px 18px' }}>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65, margin: '0 0 14px' }}>{section.summary}</p>
                  <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 7 }}>{selectedMaterial.isCustom ? selectedMaterial.category : 'Lei seca'}</div>
                  <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontFamily: 'inherit', fontSize: '0.9rem', lineHeight: 1.75, color: 'var(--text-primary)', background: 'rgba(99, 102, 241, 0.045)', borderLeft: '3px solid var(--primary)', padding: '14px 16px', margin: 0, borderRadius: '0 8px 8px 0' }}>{section.lawText}</pre>
                </div>
              </details>)}
            </div>

            <section style={{ marginTop: 26 }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.1rem', marginBottom: 12 }}><Target size={19} color="var(--primary)" /> Revisão ativa</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 12 }}>Tente responder antes de revelar. A recuperação ativa ajuda a testar o que ficou na memória.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {material.recallCards.map((card, index) => {
                  const review = selectedProgress.cardReviews?.[index];
                  const reviewIsDue = review?.dueAt && new Date(review.dueAt).getTime() <= Date.now();
                  const canRateCard = !review?.dueAt || reviewIsDue;
                  return <div key={index} className="glass-panel" style={{ padding: 14 }}>
                  <strong style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>{card.question}</strong>
                  {revealedCards[index] && <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', lineHeight: 1.55, margin: '10px 0 0' }}>{card.answer}</p>}
                  <button type="button" className="btn btn-ghost" onClick={() => setRevealedCards((current) => ({ ...current, [index]: !current[index] }))} style={{ marginTop: 8, padding: '5px 0', color: 'var(--primary)', fontSize: '0.8rem' }}>{revealedCards[index] ? 'Ocultar resposta' : 'Revelar resposta'}</button>
                  {review?.dueAt && <small style={{ display: 'block', color: reviewIsDue ? 'var(--accent-amber)' : 'var(--text-muted)', marginTop: 4 }}>{reviewIsDue ? 'Revisão pendente' : `Próxima revisão: ${new Date(review.dueAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`}</small>}
                  {revealedCards[index] && canRateCard && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" className="btn btn-secondary" onClick={() => recordCardReview(index, false)} style={{ fontSize: '0.78rem', padding: '6px 8px' }}>Esqueci · 10 min</button><button type="button" className="btn btn-secondary" onClick={() => recordCardReview(index, true)} style={{ fontSize: '0.78rem', padding: '6px 8px' }}>Lembrei</button></div>}
                </div>;
                })}
              </div>
              {material.recallCards.length > 0 && <button type="button" className="btn btn-secondary" onClick={() => onAddToFlashcards?.(selectedMaterial, material)} style={{ marginTop: 12, gap: 7 }}><Target size={16} /> Revisar no baralho com repetição espaçada</button>}
            </section>

            <section style={{ marginTop: 26 }}>
              <label htmlFor="study-content-notes" style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, marginBottom: 8 }}>Minhas anotações</label>
              <textarea id="study-content-notes" value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} onBlur={saveNotes} placeholder="Registre uma dúvida, associação ou exemplo com suas palavras…" rows={4} maxLength={4000} style={{ width: '100%', resize: 'vertical', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', font: 'inherit', lineHeight: 1.5 }} />
              <small style={{ color: 'var(--text-muted)' }}>As anotações são salvas ao sair do campo.</small>
            </section>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" className={progress[selectedMaterial.id]?.isRead ? 'btn btn-secondary' : 'btn btn-primary'} onClick={() => updateProgress({ isRead: !progress[selectedMaterial.id]?.isRead, lastReadAt: new Date().toISOString() })} style={{ gap: 8 }}>
                {progress[selectedMaterial.id]?.isRead ? <CheckCircle2 size={17} /> : <Check size={17} />}
                {progress[selectedMaterial.id]?.isRead ? 'Marcar como não lido' : 'Concluir leitura'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onViewQuestions(selectedMaterial.subject)} style={{ color: 'var(--primary)' }}>Ver questões desta matéria</button>
              {selectedMaterial.isCustom && <button type="button" className="btn btn-ghost" onClick={() => handleDeleteMaterial(selectedMaterial)} style={{ color: 'var(--accent-rose)', gap: 6 }}><Trash2 size={16} /> Excluir material</button>}
            </div>
          </>}
        </article>}
      </div>
    </section>
  );
}
