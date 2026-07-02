import db from '../db';

export interface Category {
  id: number;
  nome: string;
  cor: string;
  icone: string;
}

export function getCategories(): Category[] {
  return db.prepare('SELECT * FROM categories ORDER BY nome ASC').all() as Category[];
}

export function getCategoryById(id: number): Category | undefined {
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Category | undefined;
}

export function createCategory(nome: string, cor: string, icone: string): number {
  const result = db
    .prepare('INSERT INTO categories (nome, cor, icone) VALUES (?, ?, ?)')
    .run(nome, cor, icone);
  return result.lastInsertRowid as number;
}

export function updateCategory(id: number, nome: string, cor: string, icone: string): boolean {
  const result = db
    .prepare('UPDATE categories SET nome = ?, cor = ?, icone = ? WHERE id = ?')
    .run(nome, cor, icone, id);
  return result.changes > 0;
}

// Excluir categoria (bloqueado se houver despesas vinculadas)
export function deleteCategory(id: number): boolean {
  const countResult = db
    .prepare('SELECT COUNT(*) as count FROM expenses WHERE category_id = ?')
    .get(id) as { count: number };

  if (countResult.count > 0) {
    throw new Error('Não é possível excluir esta categoria porque ela possui despesas associadas. Recategorize ou remova essas despesas antes de prosseguir.');
  }

  const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  return result.changes > 0;
}
