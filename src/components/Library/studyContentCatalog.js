export const studyContentCatalog = [
  {
    id: 'cf88-principios-fundamentais',
    title: 'Princípios Fundamentais',
    subtitle: 'Constituição Federal · Arts. 1º a 4º',
    subject: 'Direito Constitucional',
    category: 'Lei Seca',
    estimatedMinutes: 18,
    updatedAt: '22/09/2026',
    sourceLabel: 'Constituição Federal — texto compilado',
    sourceUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm',
    description: 'Fundamentos, separação dos Poderes, objetivos da República e princípios das relações internacionais.',
    tags: ['CF/88', 'art. 1º', 'art. 2º', 'art. 3º', 'art. 4º'],
    load: () => import('./materials/cf88-principios-fundamentais.js')
  },
  {
    id: 'cf88-direitos-individuais',
    title: 'Direitos e Garantias Individuais',
    subtitle: 'Constituição Federal · Art. 5º (seleção)',
    subject: 'Direito Constitucional',
    category: 'Lei Seca',
    estimatedMinutes: 25,
    updatedAt: '22/09/2026',
    sourceLabel: 'Constituição Federal — texto compilado',
    sourceUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
    description: 'Uma seleção de garantias sobre liberdades, inviolabilidade do domicílio, acesso à Justiça, devido processo e proteção de dados. O art. 5º tem outros incisos além dos abordados aqui.',
    tags: ['CF/88', 'art. 5º', 'direitos fundamentais', 'liberdades', 'garantias'],
    load: () => import('./materials/cf88-direitos-individuais.js')
  },
  {
    id: 'cf88-direitos-sociais',
    title: 'Direitos Sociais',
    subtitle: 'Constituição Federal · Art. 6º',
    subject: 'Direito Constitucional',
    category: 'Lei Seca',
    estimatedMinutes: 12,
    updatedAt: '22/09/2026',
    sourceLabel: 'Constituição Federal — texto compilado',
    sourceUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
    description: 'Memorize o rol de direitos sociais do art. 6º e a previsão de renda básica familiar para brasileiros em situação de vulnerabilidade social.',
    tags: ['CF/88', 'art. 6º', 'direitos sociais', 'educação', 'saúde'],
    load: () => import('./materials/cf88-direitos-sociais.js')
  },
  {
    id: 'cf88-administracao-publica',
    title: 'Administração Pública e Concurso',
    subtitle: 'Constituição Federal · Art. 37, caput e incisos I–IV',
    subject: 'Direito Administrativo',
    category: 'Lei Seca',
    estimatedMinutes: 18,
    updatedAt: '22/09/2026',
    sourceLabel: 'Constituição Federal — texto compilado',
    sourceUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
    description: 'Princípios expressos da Administração Pública, acesso a cargos e empregos e regras constitucionais sobre validade e prioridade em concursos.',
    tags: ['CF/88', 'art. 37', 'LIMPE', 'concurso público', 'validade'],
    load: () => import('./materials/cf88-administracao-publica.js')
  }
];
