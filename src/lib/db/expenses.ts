import db from '../db';

export interface Expense {
  id: number;
  descricao: string;
  category_id: number;
  card_id: number | null;
  tipo: 'fixa' | 'parcelada' | 'avulsa';
  valor_total: number;
  numero_parcelas: number;
  mes_inicio: number;
  ano_inicio: number;
  observacoes: string | null;
}

// Helper para adicionar meses mantendo o calendário correto
export function adicionarMeses(mes: number, ano: number, mesesAdicionar: number) {
  let novoMes = mes + mesesAdicionar;
  let novoAno = ano;
  while (novoMes > 12) {
    novoMes -= 12;
    novoAno += 1;
  }
  return { mes: novoMes, ano: novoAno };
}

export function getExpenses(): Expense[] {
  return db.prepare('SELECT * FROM expenses ORDER BY id DESC').all() as Expense[];
}

export function getExpenseById(id: number): Expense | undefined {
  return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Expense | undefined;
}

export function createExpense(expense: Omit<Expense, 'id'>): number {
  const transaction = db.transaction(() => {
    // 1. Inserir despesa principal
    const result = db.prepare(`
      INSERT INTO expenses (
        descricao, category_id, card_id, tipo, valor_total, 
        numero_parcelas, mes_inicio, ano_inicio, observacoes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      expense.descricao,
      expense.category_id,
      expense.card_id,
      expense.tipo,
      expense.valor_total,
      expense.numero_parcelas,
      expense.mes_inicio,
      expense.ano_inicio,
      expense.observacoes
    );
    const expenseId = result.lastInsertRowid as number;

    // 2. Gerar ocorrências / parcelas (expense_installments)
    if (expense.tipo === 'avulsa') {
      db.prepare(`
        INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
        VALUES (?, ?, ?, ?, ?, 0, null)
      `).run(expenseId, expense.mes_inicio, expense.ano_inicio, expense.valor_total, 1);
    } 
    else if (expense.tipo === 'parcelada') {
      const n = expense.numero_parcelas;
      const valorTotal = expense.valor_total;
      const valorParcelaBase = Math.round((valorTotal / n) * 100) / 100;
      
      for (let i = 1; i <= n; i++) {
        const { mes, ano } = adicionarMeses(expense.mes_inicio, expense.ano_inicio, i - 1);
        
        // Ajustar valor da última parcela para compensar arredondamentos
        const valorParcela = i === n 
          ? Math.round((valorTotal - (valorParcelaBase * (n - 1))) * 100) / 100
          : valorParcelaBase;
          
        db.prepare(`
          INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
          VALUES (?, ?, ?, ?, ?, 0, null)
        `).run(expenseId, mes, ano, valorParcela, i);
      }
    } 
    else if (expense.tipo === 'fixa') {
      // Se numero_parcelas for > 0, usamos esse valor (limite de meses).
      // Caso contrário, geramos um padrão de 36 parcelas (3 anos).
      const n = expense.numero_parcelas > 0 ? expense.numero_parcelas : 36; 
      for (let i = 1; i <= n; i++) {
        const { mes, ano } = adicionarMeses(expense.mes_inicio, expense.ano_inicio, i - 1);
        db.prepare(`
          INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
          VALUES (?, ?, ?, ?, ?, 0, null)
        `).run(expenseId, mes, ano, expense.valor_total, i);
      }
    }

    return expenseId;
  });

  return transaction();
}

export function updateExpense(
  id: number,
  updated: Omit<Expense, 'id'>
): boolean {
  const oldExpense = getExpenseById(id);
  if (!oldExpense) return false;

  const structuralChanged = 
    oldExpense.tipo !== updated.tipo ||
    oldExpense.valor_total !== updated.valor_total ||
    oldExpense.numero_parcelas !== updated.numero_parcelas ||
    oldExpense.mes_inicio !== updated.mes_inicio ||
    oldExpense.ano_inicio !== updated.ano_inicio;

  const transaction = db.transaction(() => {
    // 1. Atualizar registro pai
    db.prepare(`
      UPDATE expenses SET
        descricao = ?,
        category_id = ?,
        card_id = ?,
        tipo = ?,
        valor_total = ?,
        numero_parcelas = ?,
        mes_inicio = ?,
        ano_inicio = ?,
        observacoes = ?
      WHERE id = ?
    `).run(
      updated.descricao,
      updated.category_id,
      updated.card_id,
      updated.tipo,
      updated.valor_total,
      updated.numero_parcelas,
      updated.mes_inicio,
      updated.ano_inicio,
      updated.observacoes,
      id
    );

    // 2. Regenerar parcelas se houve mudança estrutural
    if (structuralChanged) {
      // Deletar anteriores
      db.prepare('DELETE FROM expense_installments WHERE expense_id = ?').run(id);

      // Recriar
      if (updated.tipo === 'avulsa') {
        db.prepare(`
          INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
          VALUES (?, ?, ?, ?, ?, 0, null)
        `).run(id, updated.mes_inicio, updated.ano_inicio, updated.valor_total, 1);
      } 
      else if (updated.tipo === 'parcelada') {
        const n = updated.numero_parcelas;
        const valorTotal = updated.valor_total;
        const valorParcelaBase = Math.round((valorTotal / n) * 100) / 100;
        
        for (let i = 1; i <= n; i++) {
          const { mes, ano } = adicionarMeses(updated.mes_inicio, updated.ano_inicio, i - 1);
          const valorParcela = i === n 
            ? Math.round((valorTotal - (valorParcelaBase * (n - 1))) * 100) / 100
            : valorParcelaBase;
            
          db.prepare(`
            INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
            VALUES (?, ?, ?, ?, ?, 0, null)
          `).run(id, mes, ano, valorParcela, i);
        }
      } 
      else if (updated.tipo === 'fixa') {
        const n = updated.numero_parcelas > 0 ? updated.numero_parcelas : 36;
        for (let i = 1; i <= n; i++) {
          const { mes, ano } = adicionarMeses(updated.mes_inicio, updated.ano_inicio, i - 1);
          db.prepare(`
            INSERT INTO expense_installments (expense_id, mes, ano, valor, parcela_atual, pago, observacoes)
            VALUES (?, ?, ?, ?, ?, 0, null)
          `).run(id, mes, ano, updated.valor_total, i);
        }
      }
    }
    return true;
  });

  return transaction();
}

export function deleteExpense(id: number): boolean {
  // Cascata deleta os registros em expense_installments automaticamente
  const result = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  return result.changes > 0;
}
