import React, { useState } from 'react';
import { Plus, Play, Trash2, Edit3, Layers, BookOpen, Clock } from 'lucide-react';
import SubjectBadge from '../SubjectBadge.jsx';
import FlashcardReview from './FlashcardReview.jsx';
import FlashcardForm from './FlashcardForm.jsx';

export default function FlashcardDeck({
  cards,
  subjects,
  onSaveCard,
  onDeleteCard
}) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('all');
  const [reviewingCards, setReviewingCards] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCard, setEditingCard] = useState(null);

  // Filter cards by subject if selected
  const filteredCards = selectedSubjectId === 'all'
    ? cards
    : cards.filter((c) => c.subjectId === selectedSubjectId);

  // Group cards by deck
  const decks = filteredCards.reduce((acc, card) => {
    const key = card.deckName || 'Geral';
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(card);
    return acc;
  }, {});

  const allDeckNames = Array.from(new Set(cards.map((c) => c.deckName || 'Geral')));

  const handleStartReview = (deckCards) => {
    const now = Date.now();
    const dueCards = deckCards.filter((card) => !card.dueDate || new Date(card.dueDate).getTime() <= now);
    if (dueCards.length) setReviewingCards(dueCards);
  };

  const handleOpenNewCard = () => {
    setEditingCard(null);
    setIsFormOpen(true);
  };

  const handleEditCard = (card) => {
    setEditingCard(card);
    setIsFormOpen(true);
  };

  if (reviewingCards) {
    return (
      <FlashcardReview
        cards={reviewingCards}
        subjects={subjects}
        onUpdateCard={onSaveCard}
        onFinishReview={() => setReviewingCards(null)}
      />
    );
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Top action header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px'
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
            Seus Baralhos de Flashcards
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {cards.length} {cards.length === 1 ? 'card cadastrado' : 'cards cadastrados'} com repetição espaçada SM-2.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Subject filter */}
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="select-field"
            style={{ width: 'auto', padding: '8px 14px', fontSize: '0.85rem' }}
          >
            <option value="all">Todas as Disciplinas</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>

          <button onClick={handleOpenNewCard} className="btn btn-primary">
            <Plus size={16} />
            <span>Novo Flashcard</span>
          </button>
        </div>
      </div>

      {/* Decks Grid */}
      {Object.keys(decks).length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center' }}>
          <Layers size={40} color="var(--primary)" style={{ margin: '0 auto 16px auto', opacity: 0.6 }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px' }}>
            Nenhum flashcard encontrado
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '0.9rem' }}>
            Crie seu primeiro cartão de memorização para começar suas revisões diárias.
          </p>
          <button onClick={handleOpenNewCard} className="btn btn-primary">
            <Plus size={16} />
            <span>Criar Primeiro Card</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '20px' }}>
          {Object.entries(decks).map(([deckName, deckCards]) => {
            const sampleSubject = subjects.find((s) => s.id === deckCards[0]?.subjectId);
            const dueCount = deckCards.filter((card) => !card.dueDate || new Date(card.dueDate).getTime() <= Date.now()).length;

            return (
              <div
                key={deckName}
                className="glass-panel"
                style={{
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <SubjectBadge subject={sampleSubject} size="sm" />
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      {dueCount} para revisar
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
                    {deckName}
                  </h3>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={14} />
                    <span>{dueCount ? `${dueCount} para revisar agora` : 'Nenhuma revisão pendente'}</span>
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
                  <button
                    onClick={() => handleStartReview(deckCards)}
                    className="btn btn-primary"
                    disabled={!dueCount}
                    style={{ flex: 1, padding: '10px', opacity: dueCount ? 1 : 0.55, cursor: dueCount ? 'pointer' : 'not-allowed' }}
                  >
                    <Play size={16} fill="#ffffff" />
                    <span>{dueCount ? 'Revisar vencidos' : 'Tudo em dia'}</span>
                  </button>
                </div>

                {/* Mini cards expand list */}
                <details style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                  <summary style={{ cursor: 'pointer', padding: '4px 0', userSelect: 'none' }}>
                    Ver {deckCards.length} {deckCards.length === 1 ? 'carta' : 'cartas'}
                  </summary>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {deckCards.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          background: 'var(--bg-secondary)',
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px'
                        }}
                      >
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '170px' }}>
                          {c.front}
                        </span>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            onClick={() => handleEditCard(c)}
                            className="btn btn-ghost"
                            style={{ padding: '4px' }}
                            title="Editar"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm('Excluir este flashcard?')) {
                                onDeleteCard(c.id);
                              }
                            }}
                            className="btn btn-ghost"
                            style={{ padding: '4px', color: '#f43f5e' }}
                            title="Excluir"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            );
          })}
        </div>
      )}

      <FlashcardForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={onSaveCard}
        editingCard={editingCard}
        subjects={subjects}
        existingDecks={allDeckNames}
      />
    </div>
  );
}
