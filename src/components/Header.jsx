import React from 'react';
import { 
  Flame, 
  Sun, 
  Moon, 
  Clock, 
  Layers, 
  Calendar, 
  FileText, 
  LayoutDashboard,
  Settings,
  Sparkles,
  Repeat,
  ClipboardCheck,
  HelpCircle,
  BookOpen
} from 'lucide-react';

export default function Header({
  activeTab,
  setActiveTab,
  theme,
  toggleTheme,
  streak,
  todayMinutes,
  dailyGoalMinutes,
  onOpenSettings
}) {
  const tabs = [
    { id: 'dashboard', label: 'Painel Geral', icon: LayoutDashboard },
    { id: 'cycle', label: 'Ciclo de Estudos', icon: Repeat },
    { id: 'edital', label: 'Edital Verticalizado', icon: ClipboardCheck },
    { id: 'questions', label: 'Questões', icon: HelpCircle },
    { id: 'library', label: 'Biblioteca', icon: BookOpen },
    { id: 'pomodoro', label: 'Pomodoro', icon: Clock },
    { id: 'flashcards', label: 'Flashcards', icon: Layers },
    { id: 'exams', label: 'Provas & Prazos', icon: Calendar },
    { id: 'notes', label: 'Caderno de Notas', icon: FileText }
  ];

  const goalPercentage = Math.min(100, Math.round((todayMinutes / (dailyGoalMinutes || 1)) * 100));

  return (
    <header className="app-header glass-panel">
      {/* Brand */}
      <button type="button" className="app-header__brand" onClick={() => setActiveTab('dashboard')} aria-label="EstudoFlow — ir para o painel">
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)'
          }}
        >
          <Sparkles size={20} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>
            Estudo<span style={{ color: 'var(--primary)' }}>Flow</span>
          </h1>
          <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', fontWeight: 500, lineHeight: 1 }}>
            Hub Inteligente de Estudos
          </p>
        </div>
      </button>

      {/* Navigation tabs */}
      <nav className="app-header__nav" aria-label="Navegação principal">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="btn"
              aria-current={isActive ? 'page' : undefined}
              title={tab.label}
              style={{
                padding: '8px 10px',
                fontSize: '0.85rem',
                backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                boxShadow: isActive ? '0 2px 8px var(--primary-glow)' : 'none',
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                flex: '0 0 auto'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right controls: Streak, Progress, Theme, Settings */}
      <div className="app-header__controls">
        {/* Streak badge */}
        <div className="app-header__streak"
          title={`${streak} dias consecutivos de estudos!`}
        >
          <Flame size={16} fill="#f59e0b" />
          <span>{streak} {streak === 1 ? 'dia' : 'dias'}</span>
        </div>

        {/* Daily Goal Mini Progress */}
        <div className="app-header__goal"
          title={`Meta diária: ${todayMinutes}m de ${dailyGoalMinutes}m (${goalPercentage}%)`}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            <span>Meta</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{goalPercentage}%</span>
          </div>
          <div style={{ height: '6px', width: '100%', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${goalPercentage}%`,
                background: goalPercentage >= 100 ? 'var(--accent-emerald)' : 'var(--primary)',
                transition: 'width 0.4s ease'
              }}
            />
          </div>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="btn btn-secondary"
          style={{ padding: '8px', borderRadius: '10px' }}
          title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          aria-label="Alternar tema"
        >
          {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} color="#6366f1" />}
        </button>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="btn btn-secondary"
          style={{ padding: '8px', borderRadius: '10px' }}
          title="Configurações e Backup"
          aria-label="Abrir configurações"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
