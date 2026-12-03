import { getCollection } from 'astro:content';
import registry from '../../content/categories.json';
export const categories = registry.categories;
export const getProjects = async () => (await getCollection('projects', ({ data }) => !data.draft))
  .sort((a, b) => a.data.order - b.data.order);
export const memberships = (data: { primaryCategory: string; secondaryCategories: string[] }) =>
  [data.primaryCategory, ...data.secondaryCategories];
export const categoryById = (id: string) => categories.find(category => category.id === id)!;
