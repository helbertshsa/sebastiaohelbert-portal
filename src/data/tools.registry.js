/**
 * Registro plug-and-play de ferramentas técnicas.
 * Para adicionar uma nova ferramenta:
 * 1. Crie o módulo em src/modules/tools/<nova-ferramenta>.js exportando `renderTool(container)`.
 * 2. Adicione uma entrada no array TOOLS_REGISTRY abaixo.
 */

export const TOOLS_REGISTRY = [
  {
    id: 'ohm-calc',
    name: 'Calculadora de Lei de Ohm e Potência',
    categoryId: 'eletricidade-basica',
    icon: '⚡',
    isPro: false,
    description:
      'Informe quaisquer 2 grandezas (Tensão, Corrente, Resistência ou Potência) com seleção de unidades para calcular todas as demais.',
    load: () => import('../modules/tools/ohm-calc.js'),
  },
  {
    id: 'queda-tensao-nbr5410',
    name: 'Dimensionamento por Queda de Tensão (NBR 5410)',
    categoryId: 'nbr-5410',
    icon: '📏',
    isPro: true,
    description:
      'Cálculo rápido de seção mínima de condutores por queda de tensão admissível em circuitos monofásicos e trifásicos.',
    load: null,
  },
];
