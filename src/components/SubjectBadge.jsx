import React from 'react';
import { Code, Cpu, Database, Languages, Brain, BookOpen } from 'lucide-react';

const ICON_MAP = {
  Code,
  Cpu,
  Database,
  Languages,
  Brain,
  BookOpen
};

export default function SubjectBadge({ subject, size = 'md' }) {
  if (!subject) return null;

  const IconComponent = ICON_MAP[subject.icon] || BookOpen;
  const color = subject.color || '#6366f1';

  const isSmall = size === 'sm';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '5px' : '7px',
        padding: isSmall ? '3px 8px' : '5px 12px',
        fontSize: isSmall ? '0.75rem' : '0.825rem',
        fontWeight: 600,
        borderRadius: '9999px',
        backgroundColor: `${color}18`,
        color: color,
        border: `1px solid ${color}35`,
        letterSpacing: '0.01em'
      }}
    >
      <IconComponent size={isSmall ? 12 : 14} />
      <span>{subject.name}</span>
    </span>
  );
}
