import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Search, 
  Bold, 
  Italic, 
  Heading1, 
  Heading2, 
  List, 
  CheckSquare, 
  Code, 
  Eye, 
  Edit3, 
  Columns, 
  Clock, 
  BookOpen
} from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';

// Lightweight safe Markdown renderer
function renderMarkdown(md) {
  if (!md) return '';
  let html = md
    // Escape basic HTML
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks ```js ... ```
  html = html.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (match, lang, code) => {
    return `<pre><code class="lang-${lang}">${code}</code></pre>`;
  });

  // Inline code `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Blockquotes
  html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

  // Bold & Italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Checklists
  html = html.replace(/^- \[ \] (.*$)/gim, '<li style="list-style: none;"><input type="checkbox" disabled style="margin-right: 8px;"/> $1</li>');
  html = html.replace(/^- \[x\] (.*$)/gim, '<li style="list-style: none;"><input type="checkbox" checked disabled style="margin-right: 8px;"/> <del>$1</del></li>');

  // Unordered lists
  html = html.replace(/^- (.*$)/gim, '<li>$1</li>');

  // Horizontal rules
  html = html.replace(/^---$/gim, '<hr style="border: none; border-top: 1px solid var(--border-subtle); margin: 16px 0;"/>');

  // Paragraphs
  html = html.split('\n\n').map(p => {
    if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<blockquote') || p.startsWith('<li') || p.startsWith('<hr')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br/>')}</p>`;
  }).join('\n');

  return html;
}

export default function NotesEditor({
  notes,
  subjects,
  onSaveNotes
}) {
  const [activeNoteId, setActiveNoteId] = useState(notes[0]?.id || null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [viewMode, setViewMode] = useState('split'); // 'edit' | 'preview' | 'split'

  const activeNote = notes.find((n) => n.id === activeNoteId) || notes[0];

  const filteredNotes = notes.filter((n) => {
    const matchesSearch = n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubjectFilter === 'all' || n.subjectId === selectedSubjectFilter;
    return matchesSearch && matchesSubject;
  });

  const handleCreateNote = () => {
    const newNote = {
      id: `note-${Date.now()}`,
      title: 'Nova Anotação de Estudo',
      subjectId: subjects[0]?.id || '',
      updatedAt: new Date().toISOString(),
      content: '# Nova Anotação\n\nComece a escrever seus resumos aqui com suporte completo a **Markdown**.\n\n- [ ] Ponto chave 1\n- [ ] Ponto chave 2'
    };
    const updated = [newNote, ...notes];
    onSaveNotes(updated);
    setActiveNoteId(newNote.id);
  };

  const handleUpdateActiveNote = (fields) => {
    if (!activeNote) return;
    const updated = notes.map((n) =>
      n.id === activeNote.id
        ? { ...n, ...fields, updatedAt: new Date().toISOString() }
        : n
    );
    onSaveNotes(updated);
  };

  const handleDeleteActiveNote = (idToDelete) => {
    if (notes.length <= 1) {
      alert('Você precisa manter ao menos uma anotação.');
      return;
    }
    if (window.confirm('Excluir esta anotação permanentemente?')) {
      const updated = notes.filter((n) => n.id !== idToDelete);
      onSaveNotes(updated);
      setActiveNoteId(updated[0]?.id || null);
    }
  };

  const insertMarkdownSyntax = (prefix, suffix = '') => {
    const textarea = document.getElementById('note-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    const replacement = `${prefix}${selectedText || 'texto'}${suffix}`;
    const newContent = text.substring(0, start) + replacement + text.substring(end);

    handleUpdateActiveNote({ content: newContent });

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selectedText ? selectedText.length : 5));
    }, 0);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '20px', minHeight: '680px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Sidebar: Notes List */}
      <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', height: '700px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
            Suas Notas
          </h3>
          <button onClick={handleCreateNote} className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
            <Plus size={14} />
            <span>Nova</span>
          </button>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar notas..."
            className="input-field"
            style={{ paddingLeft: '32px', fontSize: '0.85rem' }}
          />
        </div>

        {/* Subject Filter */}
        <select
          value={selectedSubjectFilter}
          onChange={(e) => setSelectedSubjectFilter(e.target.value)}
          className="select-field"
          style={{ fontSize: '0.8rem', padding: '6px 10px' }}
        >
          <option value="all">Todas as Disciplinas</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        {/* Note list items */}
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, paddingRight: '4px' }}>
          {filteredNotes.map((note) => {
            const isActive = activeNote?.id === note.id;
            const noteSubject = subjects.find((s) => s.id === note.subjectId);
            return (
              <div
                key={note.id}
                onClick={() => setActiveNoteId(note.id)}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: isActive ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                  border: isActive ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: isActive ? 'var(--primary)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '170px' }}>
                    {note.title || 'Sem título'}
                  </h4>
                  <SubjectBadge subject={noteSubject} size="sm" />
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={11} />
                  <span>{new Date(note.updatedAt).toLocaleDateString('pt-BR')}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Editor / Preview Area */}
      {activeNote ? (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', height: '700px' }}>
          {/* Top Note meta */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => handleUpdateActiveNote({ title: e.target.value })}
              className="input-field"
              style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: 'var(--font-display)', flex: 1, border: 'none', background: 'transparent', padding: '4px 0' }}
              placeholder="Título da anotação"
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select
                value={activeNote.subjectId}
                onChange={(e) => handleUpdateActiveNote({ subjectId: e.target.value })}
                className="select-field"
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.85rem' }}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {/* View mode toggle */}
              <div style={{ display: 'flex', background: 'var(--bg-secondary)', padding: '2px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => setViewMode('edit')}
                  className="btn btn-ghost"
                  style={{ padding: '6px', color: viewMode === 'edit' ? 'var(--primary)' : 'var(--text-secondary)' }}
                  title="Apenas Editor"
                >
                  <Edit3 size={15} />
                </button>
                <button
                  onClick={() => setViewMode('split')}
                  className="btn btn-ghost"
                  style={{ padding: '6px', color: viewMode === 'split' ? 'var(--primary)' : 'var(--text-secondary)' }}
                  title="Dividir Tela (Editor + Leitura)"
                >
                  <Columns size={15} />
                </button>
                <button
                  onClick={() => setViewMode('preview')}
                  className="btn btn-ghost"
                  style={{ padding: '6px', color: viewMode === 'preview' ? 'var(--primary)' : 'var(--text-secondary)' }}
                  title="Apenas Visualização"
                >
                  <Eye size={15} />
                </button>
              </div>

              <button
                onClick={() => handleDeleteActiveNote(activeNote.id)}
                className="btn btn-danger"
                style={{ padding: '6px 10px' }}
                title="Excluir anotação"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {/* Markdown Formatting Toolbar */}
          {viewMode !== 'preview' && (
            <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-secondary)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => insertMarkdownSyntax('**', '**')} className="btn btn-ghost" style={{ padding: '5px' }} title="Negrito">
                <Bold size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('*', '*')} className="btn btn-ghost" style={{ padding: '5px' }} title="Itálico">
                <Italic size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('# ')} className="btn btn-ghost" style={{ padding: '5px' }} title="Título H1">
                <Heading1 size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('## ')} className="btn btn-ghost" style={{ padding: '5px' }} title="Subtítulo H2">
                <Heading2 size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('- ')} className="btn btn-ghost" style={{ padding: '5px' }} title="Lista com Marcadores">
                <List size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('- [ ] ')} className="btn btn-ghost" style={{ padding: '5px' }} title="Lista de Tarefas">
                <CheckSquare size={14} />
              </button>
              <button type="button" onClick={() => insertMarkdownSyntax('```\n', '\n```')} className="btn btn-ghost" style={{ padding: '5px' }} title="Bloco de Código">
                <Code size={14} />
              </button>
            </div>
          )}

          {/* Editor & Preview Panes */}
          <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'split' ? '1fr 1fr' : '1fr', gap: '16px', flex: 1, minHeight: 0 }}>
            {viewMode !== 'preview' && (
              <textarea
                id="note-textarea"
                value={activeNote.content}
                onChange={(e) => handleUpdateActiveNote({ content: e.target.value })}
                className="textarea-field"
                style={{
                  height: '100%',
                  resize: 'none',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.9rem',
                  lineHeight: 1.6,
                  padding: '16px'
                }}
                placeholder="Escreva sua anotação em Markdown aqui..."
              />
            )}

            {viewMode !== 'edit' && (
              <div
                className="markdown-body"
                style={{
                  height: '100%',
                  overflowY: 'auto',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px'
                }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(activeNote.content) }}
              />
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span>Auto-salvo localmente</span>
            <span>{activeNote.content.length} caracteres</span>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <p>Nenhuma nota selecionada.</p>
        </div>
      )}
    </div>
  );
}
