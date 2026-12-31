/**
 * Registry extensível de trilhas (categorias), ferramentas, vídeos, loja e questões.
 * Basta adicionar novos itens nos arquivos em src/data/ para aparecerem no portal.
 */

import categoriesData from '../data/categories.json';
import videosData from '../data/videos.json';
import storeData from '../data/store.json';
import questionsData from '../data/questions.json';
import { TOOL_CATEGORIES, TOOLS_REGISTRY } from '../data/tools.registry.js';

export function getCategories() {
  return categoriesData;
}

export function getCategoryById(categoryId) {
  return categoriesData.find((c) => c.id === categoryId) || null;
}

export function getToolCategories() {
  return TOOL_CATEGORIES;
}

export function getTools(toolCategory = 'all') {
  if (!toolCategory || toolCategory === 'all') return TOOLS_REGISTRY;
  return TOOLS_REGISTRY.filter((t) => t.toolCategory === toolCategory);
}

export function getToolById(toolId) {
  return TOOLS_REGISTRY.find((t) => t.id === toolId) || null;
}

export function getVideos(categoryId = 'all') {
  const list =
    !categoryId || categoryId === 'all'
      ? [...videosData]
      : videosData.filter((v) => v.categoryId === categoryId);
  return list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

export function getStoreItems({ categoryId = 'all', type = 'all' } = {}) {
  return storeData.filter((item) => {
    const matchCat = !categoryId || categoryId === 'all' || item.categoryId === categoryId;
    const matchType = !type || type === 'all' || item.type === type;
    return matchCat && matchType;
  });
}

export function getStoreItemById(id) {
  return storeData.find((item) => item.id === id) || null;
}

export function getQuestions(categoryId = 'all') {
  if (!categoryId || categoryId === 'all') return questionsData;
  return questionsData.filter((q) => q.categoryId === categoryId);
}
