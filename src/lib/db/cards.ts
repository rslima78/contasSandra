import db from '../db';

export interface Card {
  id: number;
  nome: string;
  cor: string;
  dia_vencimento: number;
  arquivado: number; // 0 ou 1
}

// Retorna todos os cartões (ativos e arquivados)
export function getCards(): Card[] {
  return db.prepare('SELECT * FROM cards ORDER BY nome ASC').all() as Card[];
}

// Retorna apenas cartões ativos (não arquivados)
export function getActiveCards(): Card[] {
  return db.prepare('SELECT * FROM cards WHERE arquivado = 0 ORDER BY nome ASC').all() as Card[];
}

export function getCardById(id: number): Card | undefined {
  return db.prepare('SELECT * FROM cards WHERE id = ?').get(id) as Card | undefined;
}

export function createCard(nome: string, cor: string, dia_vencimento: number): number {
  const result = db
    .prepare('INSERT INTO cards (nome, cor, dia_vencimento, arquivado) VALUES (?, ?, ?, 0)')
    .run(nome, cor, dia_vencimento);
  return result.lastInsertRowid as number;
}

export function updateCard(id: number, nome: string, cor: string, dia_vencimento: number): boolean {
  const result = db
    .prepare('UPDATE cards SET nome = ?, cor = ?, dia_vencimento = ? WHERE id = ?')
    .run(nome, cor, dia_vencimento, id);
  return result.changes > 0;
}

// Alternar arquivamento do cartão
export function toggleArchiveCard(id: number, arquivado: boolean): boolean {
  const result = db
    .prepare('UPDATE cards SET arquivado = ? WHERE id = ?')
    .run(arquivado ? 1 : 0, id);
  return result.changes > 0;
}

// Excluir cartão (bloqueado se houver histórico)
export function deleteCard(id: number): boolean {
  const countResult = db
    .prepare('SELECT COUNT(*) as count FROM expenses WHERE card_id = ?')
    .get(id) as { count: number };

  if (countResult.count > 0) {
    throw new Error('Não é possível excluir este cartão porque ele possui despesas associadas. Utilize a opção "Arquivar" para desativá-lo sem perder o histórico.');
  }

  const result = db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  return result.changes > 0;
}
