import db from '../db';
import { adicionarMeses } from './expenses';

export interface DashboardData {
  summary: {
    totalPrevisto: number;
    totalPago: number;
    totalEmAberto: number;
    percentualVariacao: number;
  };
  cardBarChart: any[];
  categoryPieChart: any[];
  debtLineChart: any[];
  tipoBarChart: {
    name: string;
    Fixas: number;
    Parceladas: number;
    Avulsas: number;
  }[];
  fixedExpenses: {
    id: number;
    descricao: string;
    valor: number;
    pago: boolean;
    categoria_nome: string;
    categoria_cor: string;
  }[];
  topExpenses: {
    id: number;
    descricao: string;
    valor: number;
    categoria_nome: string;
    categoria_cor: string;
    cartao_nome: string | null;
    cartao_cor: string | null;
  }[];
}

export function getDashboardData(mes: number, ano: number): DashboardData {
  // 1. Resumo do Mês Atual (KPIs)
  const currentMonthMetrics = db.prepare(`
    SELECT 
      SUM(valor) as total,
      SUM(CASE WHEN pago = 1 THEN valor ELSE 0 END) as pago,
      SUM(CASE WHEN pago = 0 THEN valor ELSE 0 END) as aberto
    FROM expense_installments
    WHERE mes = ? AND ano = ?
  `).get(mes, ano) as { total: number | null; pago: number | null; aberto: number | null };

  const totalPrevisto = currentMonthMetrics.total || 0;
  const totalPago = currentMonthMetrics.pago || 0;
  const totalEmAberto = currentMonthMetrics.aberto || 0;

  // Obter Mês Anterior
  let mesAnterior = mes - 1;
  let anoAnterior = ano;
  if (mesAnterior === 0) {
    mesAnterior = 12;
    anoAnterior -= 1;
  }

  const prevMonthMetrics = db.prepare(`
    SELECT SUM(valor) as total
    FROM expense_installments
    WHERE mes = ? AND ano = ?
  `).get(mesAnterior, anoAnterior) as { total: number | null };
  const totalAnterior = prevMonthMetrics.total || 0;

  let percentualVariacao = 0;
  if (totalAnterior > 0) {
    percentualVariacao = ((totalPrevisto - totalAnterior) / totalAnterior) * 100;
  } else if (totalPrevisto > 0) {
    percentualVariacao = 100;
  }

  // 2. Gráfico de Barras: Previsão por Cartão nos próximos 12 meses
  const cardBarChart: any[] = [];
  const cardList = db.prepare('SELECT id, nome, cor FROM cards').all() as { id: number; nome: string; cor: string }[];
  
  for (let i = 0; i < 12; i++) {
    const target = adicionarMeses(mes, ano, i);
    const targetLabel = `${target.mes.toString().padStart(2, '0')}/${target.ano.toString().slice(-2)}`;
    
    const cardSums = db.prepare(`
      SELECT 
        c.nome as card_nome,
        SUM(ei.valor) as total
      FROM expense_installments ei
      INNER JOIN expenses e ON ei.expense_id = e.id
      LEFT JOIN cards c ON e.card_id = c.id
      WHERE ei.mes = ? AND ei.ano = ?
      GROUP BY c.id
    `).all(target.mes, target.ano) as { card_nome: string | null; total: number }[];

    const barEntry: any = {
      name: targetLabel,
      mes: target.mes,
      ano: target.ano,
    };

    // Inicializar cartões com zero
    cardList.forEach(c => {
      barEntry[c.nome] = 0;
    });
    barEntry['Dinheiro/Pix'] = 0;

    // Inserir valores reais
    cardSums.forEach(sum => {
      const name = sum.card_nome || 'Dinheiro/Pix';
      barEntry[name] = sum.total || 0;
    });

    cardBarChart.push(barEntry);
  }

  // 3. Gráfico de Pizza: Divisão por Categoria no mês atual
  const categoryPieChart = db.prepare(`
    SELECT 
      cat.nome as name,
      SUM(ei.valor) as value,
      cat.cor as color
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    WHERE ei.mes = ? AND ei.ano = ?
    GROUP BY cat.id
    ORDER BY value DESC
  `).all(mes, ano) as { name: string; value: number; color: string }[];

  // 4. Gráfico de Linha: Evolução da dívida parcelada em aberto (meses futuros, tipo parcelada, pago = 0)
  const debtLineChart: any[] = [];
  for (let i = 0; i < 12; i++) {
    const target = adicionarMeses(mes, ano, i);
    const targetLabel = `${target.mes.toString().padStart(2, '0')}/${target.ano.toString().slice(-2)}`;

    const debtSum = db.prepare(`
      SELECT SUM(ei.valor) as total
      FROM expense_installments ei
      INNER JOIN expenses e ON ei.expense_id = e.id
      WHERE ei.mes = ? AND ei.ano = ? AND ei.pago = 0 AND e.tipo = 'parcelada'
    `).get(target.mes, target.ano) as { total: number | null };

    debtLineChart.push({
      name: targetLabel,
      valor: debtSum.total || 0
    });
  }

  // 5. Gráfico de Barras por Tipo: Fixas × Parceladas × Avulsas (próximos 12 meses)
  const tipoBarChart: { name: string; Fixas: number; Parceladas: number; Avulsas: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const target = adicionarMeses(mes, ano, i);
    const targetLabel = `${target.mes.toString().padStart(2, '0')}/${target.ano.toString().slice(-2)}`;

    const tipoSums = db.prepare(`
      SELECT e.tipo, SUM(ei.valor) as total
      FROM expense_installments ei
      INNER JOIN expenses e ON ei.expense_id = e.id
      WHERE ei.mes = ? AND ei.ano = ?
      GROUP BY e.tipo
    `).all(target.mes, target.ano) as { tipo: string; total: number }[];

    const entry = { name: targetLabel, Fixas: 0, Parceladas: 0, Avulsas: 0 };
    tipoSums.forEach(s => {
      if (s.tipo === 'fixa') entry.Fixas = s.total || 0;
      else if (s.tipo === 'parcelada') entry.Parceladas = s.total || 0;
      else if (s.tipo === 'avulsa') entry.Avulsas = s.total || 0;
    });
    tipoBarChart.push(entry);
  }

  // 6. Bloco Despesas Fixas do Mês
  const fixedExpenses = db.prepare(`
    SELECT 
      ei.id,
      e.descricao,
      ei.valor,
      ei.pago,
      cat.nome as categoria_nome,
      cat.cor as categoria_cor
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    WHERE ei.mes = ? AND ei.ano = ? AND e.tipo = 'fixa'
    ORDER BY ei.valor DESC
  `).all(mes, ano) as { id: number; descricao: string; valor: number; pago: number; categoria_nome: string; categoria_cor: string }[];

  // 6. Maiores Gastos do Mês (Top 5)
  const topExpenses = db.prepare(`
    SELECT 
      ei.id,
      e.descricao,
      ei.valor,
      cat.nome as categoria_nome,
      cat.cor as categoria_cor,
      c.nome as cartao_nome,
      c.cor as cartao_cor
    FROM expense_installments ei
    INNER JOIN expenses e ON ei.expense_id = e.id
    INNER JOIN categories cat ON e.category_id = cat.id
    LEFT JOIN cards c ON e.card_id = c.id
    WHERE ei.mes = ? AND ei.ano = ?
    ORDER BY ei.valor DESC
    LIMIT 5
  `).all(mes, ano) as { id: number; descricao: string; valor: number; categoria_nome: string; categoria_cor: string; cartao_nome: string | null; cartao_cor: string | null }[];

  return {
    summary: {
      totalPrevisto,
      totalPago,
      totalEmAberto,
      percentualVariacao
    },
    cardBarChart,
    categoryPieChart,
    debtLineChart,
    tipoBarChart,
    fixedExpenses: fixedExpenses.map(f => ({
      id: f.id,
      descricao: f.descricao,
      valor: f.valor,
      pago: f.pago === 1,
      categoria_nome: f.categoria_nome,
      categoria_cor: f.categoria_cor
    })),
    topExpenses
  };
}
