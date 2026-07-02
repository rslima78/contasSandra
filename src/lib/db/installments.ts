import db from '../db';

export interface ExpenseInstallment {
  id: number;
  expense_id: number;
  mes: number;
  ano: number;
  valor: number;
  parcela_atual: number;
  pago: number; // 0 ou 1
  observacoes: string | null;
  
  // Dados unidos da despesa (expenses)
  descricao: string;
  tipo: 'fixa' | 'parcelada' | 'avulsa';
  category_id: number;
  card_id: number | null;
  valor_total: number;
  numero_parcelas: number;
  mes_inicio: number;
  ano_inicio: number;
  expense_observacoes: string | null;

  // Dados unidos da categoria (categories)
  categoria_nome: string;
  categoria_cor: string;
  categoria_icone: string;

  // Dados unidos do cartão (cards)
  cartao_nome: string | null;
  cartao_cor: string | null;
  cartao_dia_vencimento: number | null;
}

export function getInstallmentsByMonth(mes: number, ano: number): ExpenseInstallment[] {
  return db.prepare(`
    SELECT 
      ei.id,
      ei.expense_id,
      ei.mes,
      ei.ano,
      ei.valor,
      ei.parcela_atual,
      ei.pago,
      ei.observacoes,
      e.descricao,
      e.tipo,
      e.category_id,
      e.card_id,
      e.valor_total,
      e.numero_parcelas,
      e.mes_inicio,
      e.ano_inicio,
      e.observacoes AS expense_observacoes,
      cat.nome AS categoria_nome,
      cat.cor AS categoria_cor,
      cat.icone AS categoria_icone,
      c.nome AS cartao_nome,
      c.cor AS cartao_cor,
      c.dia_vencimento AS cartao_dia_vencimento
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE ei.mes = ? AND ei.ano = ?
    ORDER BY c.nome ASC, e.descricao ASC
  `).all(mes, ano) as ExpenseInstallment[];
}

export function getInstallmentsByExpense(expenseId: number): ExpenseInstallment[] {
  return db.prepare(`
    SELECT 
      ei.id,
      ei.expense_id,
      ei.mes,
      ei.ano,
      ei.valor,
      ei.parcela_atual,
      ei.pago,
      ei.observacoes,
      e.descricao,
      e.tipo,
      e.category_id,
      e.card_id,
      e.valor_total,
      e.numero_parcelas,
      e.mes_inicio,
      e.ano_inicio,
      e.observacoes AS expense_observacoes,
      cat.nome AS categoria_nome,
      cat.cor AS categoria_cor,
      cat.icone AS categoria_icone,
      c.nome AS cartao_nome,
      c.cor AS cartao_cor,
      c.dia_vencimento AS cartao_dia_vencimento
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE ei.expense_id = ?
    ORDER BY ei.ano ASC, ei.mes ASC, ei.parcela_atual ASC
  `).all(expenseId) as ExpenseInstallment[];
}

export function getInstallmentsByYear(ano: number): ExpenseInstallment[] {
  return db.prepare(`
    SELECT 
      ei.id,
      ei.expense_id,
      ei.mes,
      ei.ano,
      ei.valor,
      ei.parcela_atual,
      ei.pago,
      ei.observacoes,
      e.descricao,
      e.tipo,
      e.category_id,
      e.card_id,
      e.valor_total,
      e.numero_parcelas,
      e.mes_inicio,
      e.ano_inicio,
      e.observacoes AS expense_observacoes,
      cat.nome AS categoria_nome,
      cat.cor AS categoria_cor,
      cat.icone AS categoria_icone,
      c.nome AS cartao_nome,
      c.cor AS cartao_cor,
      c.dia_vencimento AS cartao_dia_vencimento
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE ei.ano = ?
    ORDER BY c.nome ASC, e.descricao ASC
  `).all(ano) as ExpenseInstallment[];
}

export function getInstallmentById(id: number): ExpenseInstallment | undefined {
  return db.prepare(`
    SELECT 
      ei.id,
      ei.expense_id,
      ei.mes,
      ei.ano,
      ei.valor,
      ei.parcela_atual,
      ei.pago,
      ei.observacoes,
      e.descricao,
      e.tipo,
      e.category_id,
      e.card_id,
      e.valor_total,
      e.numero_parcelas,
      e.mes_inicio,
      e.ano_inicio,
      e.observacoes AS expense_observacoes,
      cat.nome AS categoria_nome,
      cat.cor AS categoria_cor,
      cat.icone AS categoria_icone,
      c.nome AS cartao_nome,
      c.cor AS cartao_cor,
      c.dia_vencimento AS cartao_dia_vencimento
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE ei.id = ?
  `).get(id) as ExpenseInstallment | undefined;
}

export function updateInstallment(
  id: number,
  valor: number,
  pago: boolean,
  observacoes: string | null
): boolean {
  const result = db
    .prepare('UPDATE expense_installments SET valor = ?, pago = ?, observacoes = ? WHERE id = ?')
    .run(valor, pago ? 1 : 0, observacoes, id);
  return result.changes > 0;
}

export function deleteInstallment(id: number): boolean {
  const result = db.prepare('DELETE FROM expense_installments WHERE id = ?').run(id);
  return result.changes > 0;
}

export function searchInstallments(query: string): ExpenseInstallment[] {
  return db.prepare(`
    SELECT 
      ei.id,
      ei.expense_id,
      ei.mes,
      ei.ano,
      ei.valor,
      ei.parcela_atual,
      ei.pago,
      ei.observacoes,
      e.descricao,
      e.tipo,
      e.category_id,
      e.card_id,
      e.valor_total,
      e.numero_parcelas,
      e.mes_inicio,
      e.ano_inicio,
      e.observacoes AS expense_observacoes,
      cat.nome AS categoria_nome,
      cat.cor AS categoria_cor,
      cat.icone AS categoria_icone,
      c.nome AS cartao_nome,
      c.cor AS cartao_cor,
      c.dia_vencimento AS cartao_dia_vencimento
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE LOWER(e.descricao) LIKE LOWER(?)
    ORDER BY ei.ano DESC, ei.mes DESC, e.descricao ASC
  `).all(`%${query}%`) as ExpenseInstallment[];
}
