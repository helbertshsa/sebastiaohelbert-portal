/**
 * Registro plug-and-play de ferramentas técnicas.
 * - toolCategory: 'basicas' | 'avancadas'
 * - inlineOnGallery: true mantém a ferramenta utilizável na própria página #ferramentas
 * - dedicatedRoute: true abre a ferramenta em rota dedicada (#ferramentas/<id>)
 */

export const TOOL_CATEGORIES = [
  { id: 'basicas', label: 'Básicas' },
  { id: 'avancadas', label: 'Avançadas / PRO' },
];

export const TOOLS_REGISTRY = [
  {
    id: 'ohm-calc',
    name: 'Calculadora de Lei de Ohm e Potência',
    toolCategory: 'basicas',
    categoryId: 'eletricidade-1',
    icon: '⚡',
    isPro: false,
    inlineOnGallery: true,
    dedicatedRoute: false,
    description:
      'Informe quaisquer 2 grandezas (Tensão, Corrente, Resistência ou Potência) com seleção de unidades para calcular todas as demais.',
    load: () => import('../modules/tools/ohm-calc.js'),
  },
  {
    id: 'queda-tensao-nbr5410',
    name: 'Dimensionamento por Queda de Tensão',
    toolCategory: 'avancadas',
    categoryId: 'eletricidade-1',
    icon: '📏',
    isPro: true,
    inlineOnGallery: false,
    dedicatedRoute: true,
    description:
      'Página dedicada para cálculo de seção mínima de condutores por queda de tensão admissível em circuitos monofásicos e trifásicos.',
    load: null,
  },
];
