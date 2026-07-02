'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Shirt, Car, Gift, Utensils, HeartPulse, Home, 
  GraduationCap, Sparkles, Tv, HelpCircle, 
  Plus, Edit, Trash2, Calendar, CreditCard, 
  Check, X, FileText, ChevronLeft, ChevronRight, Filter, Pencil, Save, Search
} from 'lucide-react';
import { Card as CardUI, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { 
  createExpenseAction, 
  updateExpenseAction, 
  deleteExpenseAction, 
  createCategoryAction, 
  createCardAction,
  updateInstallmentAction,
  getInstallmentsByYearAction,
  backupDatabaseAction,
  searchInstallmentsAction
} from '@/app/actions';
import { Card as CardData } from '@/lib/db/cards';
import { Category as CategoryData } from '@/lib/db/categories';
import { Expense as ExpenseData } from '@/lib/db/expenses';

// Mapeamento estático de ícones para categorias
const IconMap: { [key: string]: React.ComponentType<any> } = {
  Shirt, Car, Gift, Utensils, HeartPulse, Home, 
  GraduationCap, Sparkles, Tv, HelpCircle
};

function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = IconMap[name] || HelpCircle;
  return <IconComponent className={className} />;
}

const PRESET_COLORS = [
  '#FF4081', '#00B0FF', '#E040FB', '#FF9100', '#00E676', 
  '#FF5252', '#651FFF', '#D500F9', '#2979FF', '#90A4AE',
  '#EC1C24', '#820AD1', '#FFCC00', '#4CAF50'
];

interface ExpenseManagerProps {
  initialCards: CardData[];
  initialCategories: CategoryData[];
  initialExpenses: ExpenseData[];
}

export default function ExpenseManager({
  initialCards,
  initialCategories,
  initialExpenses
}: ExpenseManagerProps) {
  // Dados principais
  const [cards, setCards] = useState<CardData[]>(initialCards);
  const [categories, setCategories] = useState<CategoryData[]>(initialCategories);
  const [expenses, setExpenses] = useState<ExpenseData[]>(initialExpenses);
  
  // Referências para sincronização de rolagem horizontal
  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = (source: 'top' | 'table') => {
    const topEl = topScrollRef.current;
    const tableEl = tableScrollRef.current;
    if (!topEl || !tableEl) return;

    if (source === 'top') {
      tableEl.scrollLeft = topEl.scrollLeft;
    } else {
      topEl.scrollLeft = tableEl.scrollLeft;
    }
  };
  
  // Ano de Referência Selecionado (Navegação da planilha)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [installments, setInstallments] = useState<any[]>([]);
  const [loadingGrid, setLoadingGrid] = useState(true);

  // Filtros rápidos
  const [filterCardId, setFilterCardId] = useState('all');
  const [filterCategoryId, setFilterCategoryId] = useState('all');
  const [filterType, setFilterType] = useState('all');

  // Modais de Criação
  const [isExpenseFormOpen, setIsExpenseFormOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);
  
  // Form Novo Cartão
  const [newCardNome, setNewCardNome] = useState('');
  const [newCardCor, setNewCardCor] = useState('#820AD1');
  const [newCardDiaVencimento, setNewCardDiaVencimento] = useState('10');

  // Form Nova Categoria
  const [newCatNome, setNewCatNome] = useState('');
  const [newCatCor, setNewCatCor] = useState('#FF4081');
  const [newCatIcone, setNewCatIcone] = useState('HelpCircle');

  // Form Despesa Pai (Novo / Editar)
  const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null);
  const [descricao, setDescricao] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cardId, setCardId] = useState('none');
  const [tipo, setTipo] = useState<'avulsa' | 'parcelada' | 'fixa'>('avulsa');
  const [valorTotal, setValorTotal] = useState('');
  const [valorParcela, setValorParcela] = useState('');
  const [numeroParcelas, setNumeroParcelas] = useState('1');
  const [mesInicio, setMesInicio] = useState(new Date().getMonth() + 1);
  const [anoInicio, setAnoInicio] = useState(new Date().getFullYear());
  const [observacoes, setObservacoes] = useState('');
  const [hasEndDate, setHasEndDate] = useState(false);
  const [mesFim, setMesFim] = useState(new Date().getMonth() + 1);
  const [anoFim, setAnoFim] = useState(new Date().getFullYear() + 1);

  // Modal Edição de Parcela Individual
  const [editingInstallment, setEditingInstallment] = useState<any | null>(null);
  const [instValor, setInstValor] = useState('');
  const [instPago, setInstPago] = useState(false);
  const [instObservacoes, setInstObservacoes] = useState('');

  // Dialog de Avulsas por Mês (Resumo Agrupado)
  const [avulsasDialog, setAvulsasDialog] = useState<{
    card: any;
    mes: number;
    expenses: any[];
  } | null>(null);

  // Pesquisa de Gastos (busca no servidor, todos os anos)
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // Mostrar/ocultar parceladas já concluídas (todas as parcelas pagas)
  const [showCompleted, setShowCompleted] = useState(false);

  const years = Array.from({ length: 12 }, (_, i) => 2024 + i);
  const months = [
    { value: 1, label: 'Janeiro' },
    { value: 2, label: 'Fevereiro' },
    { value: 3, label: 'Março' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Maio' },
    { value: 6, label: 'Junho' },
    { value: 7, label: 'Julho' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Setembro' },
    { value: 10, label: 'Outubro' },
    { value: 11, label: 'Novembro' },
    { value: 12, label: 'Dezembro' }
  ];

  // Carregar dados de parcelas do ano selecionado
  const loadYearData = async (year: number) => {
    setLoadingGrid(true);
    try {
      const data = await getInstallmentsByYearAction(year);
      setInstallments(data);
    } catch (err) {
      console.error('Erro ao buscar parcelas do ano:', err);
    } finally {
      setLoadingGrid(false);
    }
  };

  useEffect(() => {
    loadYearData(selectedYear);
  }, [selectedYear]);

  // Sempre recalcular valores da parcela no form parcelada
  useEffect(() => {
    if (tipo === 'parcelada') {
      const n = parseInt(numeroParcelas) || 1;
      if (n > 1 && valorTotal && !valorParcela) {
        const v = parseFloat(valorTotal) || 0;
        setValorParcela((v / n).toFixed(2));
      }
    }
  }, [valorTotal, numeroParcelas, tipo]);

  const [backupLoading, setBackupLoading] = useState(false);

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      const res = await backupDatabaseAction();
      if (res.success) {
        alert(`💾 Backup do banco criado com sucesso!\nNome: ${res.filename}`);
      } else {
        alert(`❌ Falha ao criar backup: ${res.error}`);
      }
    } catch (err: any) {
      alert(`❌ Erro: ${err.message}`);
    } finally {
      setBackupLoading(false);
    }
  };

  // Recarrega todos os dados cadastrais e as parcelas
  const refreshData = async () => {
    const res = await fetch('/api/expenses-data');
    if (res.ok) {
      const data = await res.json();
      setExpenses(data.expenses);
      setCards(data.cards);
      setCategories(data.categories);
    }
    await loadYearData(selectedYear);
  };

  // Cálculos dinâmicos do formulário
  const handleValorTotalChange = (val: string) => {
    setValorTotal(val);
    const n = parseInt(numeroParcelas) || 1;
    const v = parseFloat(val) || 0;
    if (n > 0) {
      setValorParcela((v / n).toFixed(2));
    }
  };

  const handleValorParcelaChange = (val: string) => {
    setValorParcela(val);
    const n = parseInt(numeroParcelas) || 1;
    const vp = parseFloat(val) || 0;
    setValorTotal((vp * n).toFixed(2));
  };

  const handleNumeroParcelasChange = (val: string) => {
    setNumeroParcelas(val);
    const n = parseInt(val) || 1;
    if (tipo === 'parcelada') {
      const v = parseFloat(valorTotal) || 0;
      setValorParcela((v / n).toFixed(2));
    }
  };

  // Submit do formulário de despesa
  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao || !categoryId) {
      alert('Preencha descrição e categoria.');
      return;
    }

    let calculatedNumParcelas = parseInt(numeroParcelas) || 1;
    let finalValorTotal = parseFloat(valorTotal) || 0;

    if (tipo === 'avulsa') {
      calculatedNumParcelas = 1;
    } else if (tipo === 'fixa') {
      if (hasEndDate) {
        const diff = (anoFim - anoInicio) * 12 + (mesFim - mesInicio) + 1;
        calculatedNumParcelas = diff > 0 ? diff : 36;
      } else {
        calculatedNumParcelas = 36; // Sem data de término = gera 3 anos padrão
      }
    }

    const payload = {
      descricao,
      category_id: parseInt(categoryId),
      card_id: cardId === 'none' ? null : parseInt(cardId),
      tipo,
      valor_total: finalValorTotal,
      numero_parcelas: calculatedNumParcelas,
      mes_inicio: mesInicio,
      ano_inicio: anoInicio,
      observacoes: observacoes || null
    };

    let res;
    if (editingExpenseId !== null) {
      res = await updateExpenseAction(editingExpenseId, payload);
    } else {
      res = await createExpenseAction(payload);
    }

    if (res.success) {
      setIsExpenseFormOpen(false);
      resetForm();
      refreshData();
    } else {
      alert('Erro ao salvar despesa: ' + res.error);
    }
  };

  const resetForm = () => {
    setDescricao('');
    setCategoryId('');
    setCardId('none');
    setTipo('avulsa');
    setValorTotal('');
    setValorParcela('');
    setNumeroParcelas('1');
    setMesInicio(new Date().getMonth() + 1);
    setAnoInicio(new Date().getFullYear());
    setObservacoes('');
    setHasEndDate(false);
    setEditingExpenseId(null);
  };

  const startEditExpense = (exp: ExpenseData) => {
    setEditingExpenseId(exp.id);
    setDescricao(exp.descricao);
    setCategoryId(exp.category_id.toString());
    setCardId(exp.card_id?.toString() || 'none');
    setTipo(exp.tipo);
    setValorTotal(exp.valor_total.toString());
    setNumeroParcelas(exp.numero_parcelas.toString());
    setMesInicio(exp.mes_inicio);
    setAnoInicio(exp.ano_inicio);
    setObservacoes(exp.observacoes || '');

    if (exp.tipo === 'parcelada') {
      setValorParcela((exp.valor_total / exp.numero_parcelas).toFixed(2));
    } else if (exp.tipo === 'fixa') {
      if (exp.numero_parcelas !== 36) {
        setHasEndDate(true);
        let mesesTotal = exp.numero_parcelas - 1;
        let novoMes = exp.mes_inicio + mesesTotal;
        let novoAno = exp.ano_inicio;
        while (novoMes > 12) {
          novoMes -= 12;
          novoAno += 1;
        }
        setMesFim(novoMes);
        setAnoFim(novoAno);
      } else {
        setHasEndDate(false);
      }
    }
    setIsExpenseFormOpen(true);
  };

  const handleDeleteExpense = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir esta despesa e TODAS as suas parcelas de todos os meses?')) {
      const res = await deleteExpenseAction(id);
      if (res.success) {
        refreshData();
      } else {
        alert('Erro ao excluir despesa: ' + res.error);
      }
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatNome) return;
    const res = await createCategoryAction(newCatNome, newCatCor, newCatIcone);
    if (res.success) {
      setNewCatNome('');
      setIsCategoryOpen(false);
      await refreshData();
      setCategoryId(res.id!.toString());
    } else {
      alert('Erro ao criar categoria: ' + res.error);
    }
  };

  const handleCreateCard = async () => {
    if (!newCardNome) return;
    const res = await createCardAction(newCardNome, newCardCor, parseInt(newCardDiaVencimento) || 10);
    if (res.success) {
      setNewCardNome('');
      setIsCardOpen(false);
      await refreshData();
      setCardId(res.id!.toString());
    } else {
      alert('Erro ao criar cartão: ' + res.error);
    }
  };

  // Salvar edição rápida de ocorrência
  const handleSaveInstallment = async () => {
    if (!editingInstallment) return;
    const v = parseFloat(instValor) || 0;
    const res = await updateInstallmentAction(
      editingInstallment.id, 
      v, 
      instPago, 
      instObservacoes || null
    );
    if (res.success) {
      setEditingInstallment(null);
      refreshData();
    } else {
      alert('Erro ao atualizar parcela: ' + res.error);
    }
  };

  // Mapeamento e Agrupamento da Planilha (Grid Matrix)
  // 1. Filtrar as parcelas com base nos filtros rápidos do topo
  const filteredInstallments = installments.filter(inst => {
    if (filterCardId !== 'all') {
      const dinheiroCard = cards.find(c => c.nome === 'Dinheiro/Pix');
      if (filterCardId === dinheiroCard?.id.toString()) {
        // Bloco Dinheiro/Pix inclui card_id nulo e o ID correspondente
        if (inst.card_id !== dinheiroCard.id && inst.card_id !== null) return false;
      } else {
        if (inst.card_id?.toString() !== filterCardId) return false;
      }
    }
    if (filterCategoryId !== 'all' && inst.category_id.toString() !== filterCategoryId) {
      return false;
    }
    if (filterType !== 'all' && inst.tipo !== filterType) {
      return false;
    }
    return true;
  });

  // 2. Agrupar as parcelas por ID da despesa para construir as linhas (12 colunas)
  const expensesMap: { [expenseId: number]: { expense: any; months: (any | null)[] } } = {};

  filteredInstallments.forEach(inst => {
    if (!expensesMap[inst.expense_id]) {
      expensesMap[inst.expense_id] = {
        expense: {
          id: inst.expense_id,
          descricao: inst.descricao,
          tipo: inst.tipo,
          category_id: inst.category_id,
          categoria_nome: inst.categoria_nome,
          categoria_cor: inst.categoria_cor,
          categoria_icone: inst.categoria_icone,
          card_id: inst.card_id,
          cartao_nome: inst.cartao_nome,
          cartao_cor: inst.cartao_cor,
          valor_total: inst.valor_total,
          numero_parcelas: inst.numero_parcelas,
          mes_inicio: inst.mes_inicio,
          ano_inicio: inst.ano_inicio,
          expense_observacoes: inst.expense_observacoes
        },
        months: Array(12).fill(null)
      };
    }
    expensesMap[inst.expense_id].months[inst.mes - 1] = inst;
  });

  const rows = Object.values(expensesMap);

  // 3. Separar linhas por blocos
  // Bloco 1: Despesas Fixas (tipo === 'fixa')
  const fixedRows = rows.filter(r => r.expense.tipo === 'fixa');

  // Blocos seguintes: Por Cartão de Crédito, com parceladas e avulsas separadas
  const cardBlocks = cards.map(card => {
    const belongsToCard = (r: any) => {
      if (r.expense.tipo === 'fixa') return false;
      if (card.nome === 'Dinheiro/Pix') {
        return r.expense.card_id === card.id || r.expense.card_id === null;
      }
      return r.expense.card_id === card.id;
    };

    const allParceladasRows = rows.filter(r => belongsToCard(r) && r.expense.tipo === 'parcelada');
    // Ocultar parceladas concluídas: a última parcela da série já ficou no passado
    const parceladasRows = showCompleted
      ? allParceladasRows
      : allParceladasRows.filter(r => {
          // Só filtra quando visualizando o ano corrente
          const now = new Date();
          const currentMes = now.getMonth() + 1;
          const currentAno = now.getFullYear();
          if (selectedYear !== currentAno) return true; // Outro ano: sempre mostra

          // Encontra o último mês (0-indexed) com parcela neste ano
          let lastMonthIdx = -1;
          for (let i = 11; i >= 0; i--) {
            if (r.months[i] !== null) { lastMonthIdx = i; break; }
          }
          if (lastMonthIdx === -1) return false; // Nenhuma parcela neste ano: oculta
          // "Concluída" = a última parcela é de um mês anterior ao mês atual
          return (lastMonthIdx + 1) >= currentMes;
        });
    const avulsaRows = rows.filter(r => belongsToCard(r) && r.expense.tipo === 'avulsa');

    // Resumo mensal das avulsas: por mês, somar valores e coletar as despesas
    const avulsaMonthSummary: Array<{ total: number; count: number; expenses: any[] } | null> =
      Array(12).fill(null).map((_, idx) => {
        const mes = idx + 1;
        const expsThisMonth = avulsaRows
          .map(r => ({ ...r.expense, inst: r.months[idx] }))
          .filter(e => e.inst !== null);
        if (expsThisMonth.length === 0) return null;
        return {
          total: expsThisMonth.reduce((sum, e) => sum + e.inst.valor, 0),
          count: expsThisMonth.length,
          expenses: expsThisMonth
        };
      });

    return { card, rows: parceladasRows, avulsaMonthSummary, avulsaRows };
  }).filter(b => b.rows.length > 0 || b.avulsaRows.length > 0 || b.card.nome === 'Dinheiro/Pix');

  // Função para somar as parcelas de um grupo de linhas por mês (subtotais)
  const calculateBlockTotals = (rowsList: any[]) => {
    const totals = Array(12).fill(0);
    rowsList.forEach(row => {
      row.months.forEach((inst: any, idx: number) => {
        if (inst) {
          totals[idx] += inst.valor;
        }
      });
    });
    return totals;
  };

  // Calcular subtotais incluindo avulsas para cada bloco de cartão
  const calculateBlockTotalsWithAvulsas = (parceladasRowsList: any[], avulsaSummary: Array<any | null>) => {
    const totals = calculateBlockTotals(parceladasRowsList);
    avulsaSummary.forEach((summary, idx) => {
      if (summary) totals[idx] += summary.total;
    });
    return totals;
  };

  // Calcular totais gerais de cada coluna (mês)
  const generalTotals = Array(12).fill(0);
  rows.forEach(row => {
    row.months.forEach((inst: any, idx: number) => {
      if (inst) {
        generalTotals[idx] += inst.valor;
      }
    });
  });

  // Navegação por teclado na planilha
  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLTableCellElement>) => {
    const active = document.activeElement;
    if (!active) return;
    
    switch (e.key) {
      case 'ArrowRight': {
        e.preventDefault();
        const next = active.nextElementSibling as HTMLElement;
        if (next && next.tagName === 'TD' && next.getAttribute('tabindex') !== null) {
          next.focus();
        }
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        const prev = active.previousElementSibling as HTMLElement;
        if (prev && prev.tagName === 'TD' && prev.getAttribute('tabindex') !== null) {
          prev.focus();
        }
        break;
      }
      case 'ArrowDown': {
        e.preventDefault();
        const currentTr = active.parentElement;
        if (currentTr) {
          const nextTr = currentTr.nextElementSibling;
          if (nextTr) {
            const children = Array.from(nextTr.children);
            const myIndex = Array.from(currentTr.children).indexOf(active);
            const target = children[myIndex] as HTMLElement;
            if (target && target.tagName === 'TD' && target.getAttribute('tabindex') !== null) {
              target.focus();
            }
          }
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const currentTr = active.parentElement;
        if (currentTr) {
          const prevTr = currentTr.previousElementSibling;
          if (prevTr) {
            const children = Array.from(prevTr.children);
            const myIndex = Array.from(currentTr.children).indexOf(active);
            const target = children[myIndex] as HTMLElement;
            if (target && target.tagName === 'TD' && target.getAttribute('tabindex') !== null) {
              target.focus();
            }
          }
        }
        break;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        (active as HTMLElement).click();
        break;
      }
    }
  };

  const renderExpenseRow = (row: any) => {
    const exp = row.expense;
    return (
      <tr key={exp.id} className="group border-b border-zinc-200/50 hover:bg-zinc-50/50 dark:border-zinc-800/40 dark:hover:bg-zinc-900/30">
        
        {/* Coluna Sticky da Descrição */}
        <td className="sticky left-0 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 p-3 z-10 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-900/50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
          <div className="flex flex-col gap-1 pr-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate max-w-[190px] text-sm" title={exp.descricao}>
                {exp.descricao}
              </span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startEditExpense(exp);
                  }}
                  className="text-zinc-400 hover:text-indigo-600 p-0.5"
                  title="Editar despesa"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button 
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteExpense(exp.id);
                  }}
                  className="text-zinc-400 hover:text-red-600 p-0.5"
                  title="Excluir despesa"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Categoria Badge */}
              <span 
                className="text-[9px] font-bold px-2 py-0.5 rounded-full text-white flex items-center gap-1 select-none"
                style={{ backgroundColor: exp.categoria_cor }}
              >
                <CategoryIcon name={exp.categoria_icone} className="w-2.5 h-2.5" />
                {exp.categoria_nome}
              </span>Description

              {/* Indicador de Tipo */}
              {exp.tipo === 'parcelada' && (
                <span className="text-[8px] bg-blue-50 text-blue-600 border border-blue-100 font-bold px-1 rounded dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/40">
                  Parc
                </span>
              )}

              {/* Observações da despesa pai */}
              {exp.expense_observacoes && (
                <span 
                  className="text-[10px] text-zinc-400 cursor-help" 
                  title={`Observações: ${exp.expense_observacoes}`}
                >
                  💬
                </span>
              )}
            </div>
          </div>
        </td>

        {/* 12 Colunas de Meses */}
        {row.months.map((inst: any, idx: number) => {
          if (!inst) {
            return (
              <td 
                key={idx} 
                tabIndex={0}
                onKeyDown={handleCellKeyDown}
                className="p-3 text-center text-zinc-300 dark:text-zinc-800 border-r border-zinc-100 dark:border-zinc-900 select-none focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-indigo-5/20"
              >
                —
              </td>
            );
          }

          const isPaid = inst.pago === 1;
          return (
            <td 
              key={idx}
              tabIndex={0}
              onKeyDown={handleCellKeyDown}
              onClick={() => {
                setEditingInstallment(inst);
                setInstValor(inst.valor.toString());
                setInstPago(isPaid);
                setInstObservacoes(inst.observacoes || '');
              }}
              className={`p-3 text-center border-r border-zinc-100 dark:border-zinc-900 select-none cursor-pointer transition-colors relative hover:z-10 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-indigo-500/10 ${
                isPaid 
                  ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-500/20' 
                  : 'bg-zinc-50/50 text-zinc-700 dark:bg-zinc-900/20 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <div className="flex flex-col items-center justify-center gap-0.5">
                <span className="font-extrabold text-[13px]">
                  R$ {inst.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <div className="flex items-center gap-0.5 text-[10px] text-zinc-400">
                  {exp.tipo === 'parcelada' && (
                    <span>{inst.parcela_atual}/{exp.numero_parcelas}</span>
                  )}
                  {inst.observacoes && (
                    <span className="text-amber-600 font-extrabold" title={`Parcela: ${inst.observacoes}`}>*</span>
                  )}
                  {isPaid && (
                    <span className="text-emerald-600 font-bold">✓</span>
                  )}
                </div>
              </div>
            </td>
          );
        })}

      </tr>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6">
      
      {/* Barra de Ações do Topo */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/50 backdrop-blur-md p-4 rounded-xl border border-zinc-200/80 shadow-xs dark:bg-zinc-900/50 dark:border-zinc-800">
        
        {/* Navegador de Ano */}
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="icon" 
            className="h-9 w-9 border-zinc-300"
            onClick={() => setSelectedYear(prev => prev - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="px-4 py-1.5 bg-zinc-100 rounded-lg border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700 text-center min-w-[90px]">
            <span className="text-base font-black text-zinc-800 dark:text-zinc-200 tracking-tight">
              📅 {selectedYear}
            </span>
          </div>
          <Button 
            variant="outline" 
            size="icon" 
            className="h-9 w-9 border-zinc-300"
            onClick={() => setSelectedYear(prev => prev + 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Filtros rápidos */}
        <div className="flex flex-wrap items-center gap-3 flex-1 md:justify-end w-full md:w-auto">
          
          {/* Filtro Cartão */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <Select value={filterCardId} onValueChange={val => setFilterCardId(val || 'all')}>
              <SelectTrigger className="h-9 border-zinc-300 text-xs w-[140px]">
                <SelectValue placeholder="Cartão: Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">💳 Todos Cartões</SelectItem>
                {cards.map(c => (
                  <SelectItem key={c.id} value={c.id.toString()}>{c.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtro Categoria */}
          <Select value={filterCategoryId} onValueChange={val => setFilterCategoryId(val || 'all')}>
            <SelectTrigger className="h-9 border-zinc-300 text-xs w-[140px]">
              <SelectValue placeholder="Categoria: Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">🏷️ Todas Categorias</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.id} value={cat.id.toString()}>{cat.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filtro Tipo */}
          <Select value={filterType} onValueChange={val => setFilterType(val || 'all')}>
            <SelectTrigger className="h-9 border-zinc-300 text-xs w-[120px]">
              <SelectValue placeholder="Tipo: Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">📝 Todos Tipos</SelectItem>
              <SelectItem value="fixa">Fixas</SelectItem>
              <SelectItem value="parcelada">Parceladas</SelectItem>
              <SelectItem value="avulsa">Avulsas</SelectItem>
            </SelectContent>
          </Select>

          <Button 
            onClick={() => {
              resetForm();
              setIsExpenseFormOpen(true);
            }}
            className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-indigo-500/10 ml-0 md:ml-2"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Despesa</span>
          </Button>

          <Button 
            onClick={handleBackup}
            disabled={backupLoading}
            variant="outline"
            className="h-9 border-zinc-300 text-zinc-700 font-bold text-xs gap-1.5 ml-0 md:ml-2 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300"
          >
            <Save className="w-4 h-4 text-zinc-500" />
            <span>{backupLoading ? 'Backup...' : 'Backup'}</span>
          </Button>

          <Button
            onClick={() => setShowSearch(prev => !prev)}
            variant={showSearch ? 'default' : 'outline'}
            className={`h-9 font-bold text-xs gap-1.5 ml-0 md:ml-2 ${showSearch ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300'}`}
          >
            <Search className="w-4 h-4" />
            <span>Pesquisar</span>
          </Button>

          <Button
            onClick={() => setShowCompleted(prev => !prev)}
            variant={showCompleted ? 'default' : 'outline'}
            className={`h-9 font-bold text-xs gap-1.5 ml-0 md:ml-2 ${showCompleted ? 'bg-zinc-600 hover:bg-zinc-700 text-white' : 'border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300'}`}
            title={showCompleted ? 'Ocultar parceladas concluídas' : 'Mostrar parceladas concluídas'}
          >
            <Check className="w-4 h-4" />
            <span>{showCompleted ? 'Ocultar Concluídas' : 'Concluídas'}</span>
          </Button>

        </div>

      </div>

      {/* Painel de Pesquisa de Gastos */}
      {showSearch && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-indigo-200 dark:border-indigo-900/50 shadow-lg p-5 space-y-4">
          <div className="flex items-center gap-3">
            <Search className="w-5 h-5 text-indigo-500 shrink-0" />
            <h2 className="text-sm font-black text-zinc-800 dark:text-zinc-100">Pesquisa de Gastos</h2>
            <span className="text-xs text-zinc-400 ml-auto">Busca em todos os anos</span>
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const q = searchQuery.trim();
              if (q.length < 2) return;
              setSearchLoading(true);
              setSearchResults(null);
              try {
                const res = await searchInstallmentsAction(q);
                setSearchResults(res);
              } finally {
                setSearchLoading(false);
              }
            }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setSearchResults(null); }}
                placeholder="Digite para pesquisar… ex: gasolina"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                autoFocus
              />
            </div>
            <Button type="submit" disabled={searchLoading || searchQuery.trim().length < 2} className="h-[42px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4">
              {searchLoading ? 'Buscando...' : 'Buscar'}
            </Button>
          </form>

          {searchResults !== null && (() => {
            const matched = searchResults;
            if (matched.length === 0) {
              return <p className="text-sm text-zinc-400 italic">Nenhum resultado para &quot;{searchQuery}&quot;.</p>;
            }
            const total = matched.reduce((sum: number, inst: any) => sum + (inst.valor || 0), 0);
            const now = new Date();
            const currentMonthTotal = matched
              .filter((inst: any) => inst.mes === now.getMonth() + 1 && inst.ano === now.getFullYear())
              .reduce((sum: number, inst: any) => sum + (inst.valor || 0), 0);
            const monthKeys = new Set(matched.map((inst: any) => `${inst.mes}/${inst.ano}`));
            const media = monthKeys.size > 0 ? total / monthKeys.size : 0;
            return (
              <div className="space-y-4">
                {/* KPIs */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg p-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Total Geral</p>
                    <p className="text-lg font-black text-indigo-800 dark:text-indigo-200 mt-0.5">
                      R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-indigo-500/70 mt-0.5">{matched.length} lançamentos</p>
                  </div>
                  <div className="rounded-lg p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Mês Corrente</p>
                    <p className="text-lg font-black text-emerald-800 dark:text-emerald-200 mt-0.5">
                      R$ {currentMonthTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="rounded-lg p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">Média Mensal</p>
                    <p className="text-lg font-black text-amber-800 dark:text-amber-200 mt-0.5">
                      R$ {media.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-amber-500/70 mt-0.5">{monthKeys.size} meses com gasto</p>
                  </div>
                </div>
                {/* Tabela de resultados */}
                <div className="rounded-lg border border-zinc-100 dark:border-zinc-800 overflow-hidden text-sm max-h-80 overflow-y-auto">
                  <table className="w-full">
                    <thead className="sticky top-0">
                      <tr className="bg-zinc-50 dark:bg-zinc-800/60">
                        <th className="text-left p-3 font-extrabold text-zinc-600 dark:text-zinc-400 text-xs">Descrição</th>
                        <th className="text-center p-3 font-extrabold text-zinc-600 dark:text-zinc-400 text-xs">Mês/Ano</th>
                        <th className="text-right p-3 font-extrabold text-zinc-600 dark:text-zinc-400 text-xs">Valor</th>
                        <th className="text-center p-3 font-extrabold text-zinc-600 dark:text-zinc-400 text-xs">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matched.map((inst: any, i: number) => (
                        <tr key={inst.id} className={i % 2 === 0 ? 'bg-white dark:bg-zinc-900' : 'bg-zinc-50/60 dark:bg-zinc-800/30'}>
                          <td className="p-3 text-zinc-800 dark:text-zinc-200 font-medium">{inst.descricao}</td>
                          <td className="p-3 text-center text-zinc-500 dark:text-zinc-400">{String(inst.mes).padStart(2,'0')}/{inst.ano}</td>
                          <td className="p-3 text-right font-extrabold text-zinc-900 dark:text-zinc-100">R$ {inst.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                          <td className="p-3 text-center">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${inst.pago ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                              {inst.pago ? '✓ Pago' : '· Aberto'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Grade em Formato de Planilha */}
      {loadingGrid ? (
        <CardUI className="p-12 text-center border-dashed border-2 border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col items-center justify-center gap-4">
            <span className="w-8 h-8 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
            <h3 className="text-zinc-500 font-bold">Carregando Planilha...</h3>
          </div>
        </CardUI>
      ) : (
        <div className="space-y-1.5">
          {/* Barra de Rolagem Superior Sincronizada */}
          <div 
            ref={topScrollRef}
            onScroll={() => handleScroll('top')}
            className="w-full overflow-x-auto custom-scrollbar h-5.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-lg select-none shadow-xs"
          >
            <div style={{ width: '1662px', height: '1px' }} />
          </div>

          <div 
            ref={tableScrollRef}
            onScroll={() => handleScroll('table')}
            className="w-full overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm custom-scrollbar"
          >
            <table className="text-left border-collapse table-fixed" style={{ width: '1660px' }}>
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 text-xs font-bold uppercase tracking-wider select-none">
                
                {/* Cabeçalho Fixo Descrição */}
                <th className="sticky left-0 bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 p-3 z-20 w-[280px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                  Descrição da Despesa
                </th>
                
                {/* 12 Meses */}
                {months.map(m => (
                  <th key={m.value} className="p-3 text-center border-r border-zinc-100 dark:border-zinc-900/60 last:border-r-0 min-w-[115px] w-[115px]">
                    {m.label.substring(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm">
              
              {/* ================= 1. BLOCO DESPESAS FIXAS ================= */}
              {fixedRows.length > 0 && (
                <>
                  {/* Linha Divisória de Título */}
                  <tr className="bg-zinc-100/60 dark:bg-zinc-900/50">
                    <td 
                      colSpan={13} 
                      className="p-2.5 font-black text-zinc-700 dark:text-zinc-200 uppercase tracking-wider border-y border-zinc-200/80 dark:border-zinc-800 sticky left-0 z-10 bg-zinc-100/60 dark:bg-zinc-900/50"
                    >
                      📌 Despesas Fixas Mensais
                    </td>
                  </tr>

                  {fixedRows.map(renderExpenseRow)}

                  {/* Linha Subtotal Despesas Fixas */}
                  <tr className="bg-zinc-50 dark:bg-zinc-900/30 font-bold border-b-2 border-zinc-300 dark:border-zinc-800">
                    <td className="sticky left-0 bg-zinc-50 dark:bg-zinc-900/60 border-r border-zinc-200 dark:border-zinc-800 p-3 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] text-zinc-600 dark:text-zinc-400 font-extrabold uppercase text-xs">
                      Subtotal Fixas
                    </td>
                    {calculateBlockTotals(fixedRows).map((total, idx) => (
                      <td key={idx} className="p-3 text-center text-zinc-900 dark:text-zinc-100 border-r border-zinc-100 dark:border-zinc-900 font-extrabold">
                        R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                    ))}
                  </tr>
                </>
              )}

              {/* ================= 2. BLOCOS DE CARTÕES / CONTAS ================= */}
              {cardBlocks.map(({ card, rows: blockRows, avulsaMonthSummary }) => {
                const subTotals = calculateBlockTotalsWithAvulsas(blockRows, avulsaMonthSummary);
                const hasAvulsas = avulsaMonthSummary.some(s => s !== null);

                return (
                  <React.Fragment key={card.id}>
                    {/* Linha Divisória de Título */}
                    <tr className="border-y border-zinc-200/80 dark:border-zinc-800/80" style={{ backgroundColor: `${card.cor}1C` }}>
                      <td 
                        colSpan={13} 
                        className="p-3 font-black uppercase tracking-wider sticky left-0 z-10 border-l-4"
                        style={{ 
                          color: card.cor,
                          borderLeftColor: card.cor,
                          backgroundColor: `${card.cor}1C`
                        }}
                      >
                        <div className="flex items-center gap-2.5 text-sm">
                          <span className="w-3.5 h-3.5 rounded-full border border-white/10 shadow-xs" style={{ backgroundColor: card.cor }} />
                          <span>{card.nome} {card.nome !== 'Dinheiro/Pix' && `(Vence dia ${card.dia_vencimento})`}</span>
                        </div>
                      </td>
                    </tr>

                    {/* Linhas Parceladas do Bloco */}
                    {blockRows.length === 0 && !hasAvulsas ? (
                      <tr>
                        <td colSpan={13} className="p-4 text-center text-zinc-400 italic text-sm">
                          Nenhum lançamento neste cartão para {selectedYear}.
                        </td>
                      </tr>
                    ) : (
                      blockRows.map(renderExpenseRow)
                    )}

                    {/* Linha Resumo de Avulsas */}
                    {hasAvulsas && (
                      <tr className="group border-b border-amber-100 dark:border-amber-900/30 bg-amber-50/40 dark:bg-amber-950/10 hover:bg-amber-50 dark:hover:bg-amber-950/20">
                        <td className="sticky left-0 bg-amber-50/60 dark:bg-amber-950/20 border-r border-amber-200/60 dark:border-amber-800/30 p-3 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              Compras Avulsas
                            </span>
                          </div>
                          <p className="text-[9px] text-amber-600/70 dark:text-amber-500/60 mt-0.5 font-medium">Clique no mês para ver a lista</p>
                        </td>
                        {avulsaMonthSummary.map((summary, idx) => (
                          summary ? (
                            <td
                              key={idx}
                              onClick={() => setAvulsasDialog({ card, mes: idx + 1, expenses: summary.expenses })}
                              className="p-3 text-center border-r border-amber-100 dark:border-amber-900/30 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors"
                            >
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="font-extrabold text-[13px] text-amber-800 dark:text-amber-300">
                                  R$ {summary.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </span>
                                <span className="text-[9px] text-amber-600 dark:text-amber-500 font-semibold">
                                  {summary.count} {summary.count === 1 ? 'compra' : 'compras'}
                                </span>
                              </div>
                            </td>
                          ) : (
                            <td key={idx} className="p-3 text-center text-amber-200 dark:text-amber-900/40 border-r border-amber-100/50 dark:border-amber-900/20">—</td>
                          )
                        ))}
                      </tr>
                    )}

                    {/* Linha Subtotal do Bloco */}
                    <tr className="bg-zinc-50 dark:bg-zinc-900/30 font-bold border-b-2 border-zinc-300 dark:border-zinc-800">
                      <td className="sticky left-0 bg-zinc-50 dark:bg-zinc-900/60 border-r border-zinc-200 dark:border-zinc-800 p-3 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] text-zinc-600 dark:text-zinc-400 font-extrabold uppercase text-xs">
                        Total {card.nome.split(' ')[1] || card.nome}
                      </td>
                      {subTotals.map((total, idx) => (
                        <td key={idx} className="p-3 text-center text-zinc-900 dark:text-zinc-100 border-r border-zinc-100 dark:border-zinc-900 font-extrabold">
                          R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                      ))}
                    </tr>
                  </React.Fragment>
                );
              })}

              {/* ================= Linha de TOTAL GERAL ================= */}
              <tr className="bg-indigo-900 dark:bg-indigo-950 font-black text-white border-t border-indigo-950 dark:border-zinc-900">
                <td className="sticky left-0 bg-indigo-900 dark:bg-indigo-950 border-r border-indigo-950 p-3.5 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.2)] text-xs uppercase font-black tracking-widest select-none">
                  Total Geral do Mês
                </td>
                {generalTotals.map((total, idx) => (
                  <td key={idx} className="p-3.5 text-center border-r border-indigo-800/50 last:border-r-0 text-sm font-black">
                    R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* DIALOG FORMULÁRIO: Criar/Editar Despesa */}
      <Dialog open={isExpenseFormOpen} onOpenChange={setIsExpenseFormOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingExpenseId ? '📝 Editar Despesa' : '💰 Cadastrar Nova Despesa'}</DialogTitle>
            <DialogDescription>
              {editingExpenseId 
                ? 'Ajuste os dados estruturais (recalculará parcelas) ou apenas detalhes cadastrais.' 
                : 'Preencha os dados e o sistema distribuirá os valores nos meses correspondentes.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitExpense}>
            <div className="space-y-4 py-2">
              
              <div className="space-y-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Input 
                  id="descricao" 
                  value={descricao} 
                  onChange={e => setDescricao(e.target.value)} 
                  placeholder="Ex: Perfume Bruno" 
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                
                {/* Categoria */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="categoria">Categoria</Label>
                    <button 
                      type="button" 
                      onClick={() => setIsCategoryOpen(true)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      + Nova
                    </button>
                  </div>
                  <Select value={categoryId} onValueChange={val => setCategoryId(val || '')} required>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.cor }} />
                            <span>{cat.nome}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Cartão */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="cartao">Cartão/Conta</Label>
                    <button 
                      type="button" 
                      onClick={() => setIsCardOpen(true)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      + Novo
                    </button>
                  </div>
                  <Select value={cardId} onValueChange={val => setCardId(val || 'none')}>
                    <SelectTrigger><SelectValue placeholder="Dinheiro/Pix" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Dinheiro/Pix (Sem cartão)</SelectItem>
                      {cards.filter(c => c.nome !== 'Dinheiro/Pix' && c.arquivado !== 1).map(card => (
                        <SelectItem key={card.id} value={card.id.toString()}>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: card.cor }} />
                            <span>{card.nome}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

              </div>

              {/* Tipo de despesa */}
              <div className="space-y-2 pt-2">
                <Label>Tipo de Despesa</Label>
                <Tabs value={tipo} onValueChange={(val: any) => {
                  setTipo(val);
                  if (val === 'avulsa') {
                    setNumeroParcelas('1');
                    setValorParcela('');
                  } else if (val === 'parcelada') {
                    setNumeroParcelas('3');
                  } else if (val === 'fixa') {
                    setNumeroParcelas('0');
                    setValorParcela('');
                  }
                }} className="w-full">
                  <TabsList className="grid grid-cols-3 bg-zinc-100 dark:bg-zinc-800">
                    <TabsTrigger value="avulsa">Avulsa</TabsTrigger>
                    <TabsTrigger value="parcelada">Parcelada</TabsTrigger>
                    <TabsTrigger value="fixa">Fixa Mensal</TabsTrigger>
                  </TabsList>

                  {/* Tab Avulsa */}
                  <TabsContent value="avulsa" className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label htmlFor="valor_total">Valor Único (R$)</Label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          id="valor_total" 
                          value={valorTotal} 
                          onChange={e => setValorTotal(e.target.value)} 
                          placeholder="0,00"
                          required={tipo === 'avulsa'}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label>Mês</Label>
                          <Select value={mesInicio.toString()} onValueChange={val => setMesInicio(parseInt(val || '1'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Ano</Label>
                          <Select value={anoInicio.toString()} onValueChange={val => setAnoInicio(parseInt(val || '2026'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Tab Parcelada */}
                  <TabsContent value="parcelada" className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label htmlFor="valor_total_p">Valor Total (R$)</Label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          id="valor_total_p" 
                          value={valorTotal} 
                          onChange={e => handleValorTotalChange(e.target.value)} 
                          placeholder="0,00"
                          required={tipo === 'parcelada'}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="valor_parcela_p">Valor Parcela (R$)</Label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          id="valor_parcela_p" 
                          value={valorParcela} 
                          onChange={e => handleValorParcelaChange(e.target.value)} 
                          placeholder="0,00"
                          required={tipo === 'parcelada'}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label htmlFor="n_parcelas">Número Parcelas</Label>
                        <Input 
                          type="number" 
                          min="2" 
                          id="n_parcelas" 
                          value={numeroParcelas} 
                          onChange={e => handleNumeroParcelasChange(e.target.value)} 
                          required={tipo === 'parcelada'}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label>Mês Início</Label>
                          <Select value={mesInicio.toString()} onValueChange={val => setMesInicio(parseInt(val || '1'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Ano Início</Label>
                          <Select value={anoInicio.toString()} onValueChange={val => setAnoInicio(parseInt(val || '2026'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Tab Fixa */}
                  <TabsContent value="fixa" className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label htmlFor="valor_mensal">Valor Mensal (R$)</Label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          id="valor_mensal" 
                          value={valorTotal} 
                          onChange={e => setValorTotal(e.target.value)} 
                          placeholder="0,00"
                          required={tipo === 'fixa'}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label>Mês Início</Label>
                          <Select value={mesInicio.toString()} onValueChange={val => setMesInicio(parseInt(val || '1'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Ano Início</Label>
                          <Select value={anoInicio.toString()} onValueChange={val => setAnoInicio(parseInt(val || '2026'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                      <Checkbox 
                        id="limit_fixed_dialog" 
                        checked={hasEndDate} 
                        onCheckedChange={(checked: boolean) => setHasEndDate(checked)}
                      />
                      <Label htmlFor="limit_fixed_dialog" className="cursor-pointer">Possui data de término?</Label>
                    </div>

                    {hasEndDate && (
                      <div className="grid grid-cols-2 gap-2 pl-6 animate-in fade-in slide-in-from-top-1">
                        <div className="space-y-1">
                          <Label>Mês Fim</Label>
                          <Select value={mesFim.toString()} onValueChange={val => setMesFim(parseInt(val || '1'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Ano Fim</Label>
                          <Select value={anoFim.toString()} onValueChange={val => setAnoFim(parseInt(val || '2026'))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea 
                  id="observacoes" 
                  value={observacoes} 
                  onChange={e => setObservacoes(e.target.value)} 
                  placeholder="Ex: Detalhes de rateio ou descrição maior"
                  className="min-h-[80px]"
                />
              </div>

            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsExpenseFormOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">Salvar Despesa</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Nova Categoria */}
      <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
        <DialogContent className="sm:max-w-[400px] z-50">
          <DialogHeader>
            <DialogTitle>🏷️ Nova Categoria</DialogTitle>
            <DialogDescription>Crie uma categoria para catalogar os seus gastos.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="cat_nome">Nome</Label>
              <Input id="cat_nome" value={newCatNome} onChange={e => setNewCatNome(e.target.value)} placeholder="Ex: Mercado" />
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map(color => (
                  <button 
                    key={color} 
                    type="button" 
                    onClick={() => setNewCatCor(color)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${newCatCor === color ? 'scale-125 border-zinc-950 dark:border-white' : 'border-transparent'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Ícone</Label>
              <div className="grid grid-cols-5 gap-2 border p-2.5 rounded-md bg-zinc-50 dark:bg-zinc-900">
                {Object.keys(IconMap).map(iconName => {
                  const Icon = IconMap[iconName];
                  return (
                    <button 
                      key={iconName} 
                      type="button" 
                      onClick={() => setNewCatIcone(iconName)}
                      className={`p-2 rounded border flex items-center justify-center transition-all ${newCatIcone === iconName ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-zinc-200 hover:bg-zinc-100 dark:bg-zinc-950 dark:border-zinc-800'}`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCategoryOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateCategory}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Novo Cartão */}
      <Dialog open={isCardOpen} onOpenChange={setIsCardOpen}>
        <DialogContent className="sm:max-w-[400px] z-50">
          <DialogHeader>
            <DialogTitle>💳 Novo Cartão/Conta</DialogTitle>
            <DialogDescription>Adicione um cartão de crédito ou conta bancária.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="card_nome">Nome do Cartão</Label>
              <Input id="card_nome" value={newCardNome} onChange={e => setNewCardNome(e.target.value)} placeholder="Ex: Santander Sandra" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="card_vencimento">Dia do Vencimento</Label>
                <Input id="card_vencimento" type="number" min="1" max="31" value={newCardDiaVencimento} onChange={e => setNewCardDiaVencimento(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Cor</Label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PRESET_COLORS.map(color => (
                    <button 
                      key={color} 
                      type="button" 
                      onClick={() => setNewCardCor(color)}
                      className={`w-5 h-5 rounded-full border-2 transition-transform ${newCardCor === color ? 'scale-125 border-zinc-950 dark:border-white' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCardOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateCard}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Editar Parcela Individual */}
      <Dialog open={editingInstallment !== null} onOpenChange={(open) => !open && setEditingInstallment(null)}>
        {editingInstallment && (
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>✏️ Editar Parcela Individual</DialogTitle>
              <DialogDescription>
                Ajuste esta ocorrência de **{editingInstallment.descricao}** do mês {months.find(m => m.value === editingInstallment.mes)?.label}/{editingInstallment.ano}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              
              <div className="space-y-2">
                <Label htmlFor="inst_valor">Valor da Parcela (R$)</Label>
                <Input 
                  id="inst_valor" 
                  type="number" 
                  step="0.01" 
                  value={instValor} 
                  onChange={e => setInstValor(e.target.value)} 
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox 
                  id="inst_pago" 
                  checked={instPago} 
                  onCheckedChange={(checked: boolean) => setInstPago(checked)}
                />
                <Label htmlFor="inst_pago" className="cursor-pointer">Marcar esta ocorrência como Paga</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="inst_obs">Observações Específicas</Label>
                <Textarea 
                  id="inst_obs" 
                  value={instObservacoes} 
                  onChange={e => setInstObservacoes(e.target.value)} 
                  placeholder="Ex: Rateio pago metade"
                  className="min-h-[80px]"
                />
              </div>

            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingInstallment(null)}>Cancelar</Button>
              <Button onClick={handleSaveInstallment} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                Salvar Parcela
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* ============== DIALOG: DETALHE DAS COMPRAS AVULSAS ============== */}
      <Dialog open={!!avulsasDialog} onOpenChange={(open) => { if (!open) setAvulsasDialog(null); }}>
        {avulsasDialog && (
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: avulsasDialog.card.cor }} />
                Compras Avulsas — {avulsasDialog.card.nome}
                <span className="ml-auto text-xs font-bold text-zinc-400">
                  {String(avulsasDialog.mes).padStart(2,'0')}/{selectedYear}
                </span>
              </DialogTitle>
              <DialogDescription>
                Lista de compras avulsas registradas neste mês. Clique em editar ou excluir para gerenciar.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
              {avulsasDialog.expenses.length === 0 ? (
                <p className="text-zinc-400 text-sm italic text-center py-6">Nenhuma compra avulsa.</p>
              ) : (
                avulsasDialog.expenses.map((exp: any) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 hover:border-zinc-200 dark:hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 truncate">{exp.descricao}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-base font-black text-zinc-900 dark:text-zinc-100">
                          R$ {exp.inst.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${exp.inst.pago ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                          {exp.inst.pago ? '✓ Pago' : '· Aberto'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30"
                        onClick={() => {
                          // Pré-carregar dados no formulário de edição e fechar o dialog
                          setEditingExpenseId(exp.id);
                          setDescricao(exp.descricao || '');
                          setCategoryId(exp.category_id?.toString() || '');
                          setCardId(exp.card_id?.toString() || 'none');
                          setTipo('avulsa');
                          setValorTotal(exp.valor_total?.toString() || '');
                          setValorParcela(exp.valor_total?.toString() || '');
                          setNumeroParcelas(exp.numero_parcelas?.toString() || '1');
                          setMesInicio(exp.mes_inicio || avulsasDialog.mes);
                          setAnoInicio(exp.ano_inicio || selectedYear);
                          setObservacoes(exp.expense_observacoes || '');
                          setHasEndDate(false);
                          setAvulsasDialog(null);
                          setIsExpenseFormOpen(true);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                        onClick={async () => {
                          if (confirm(`Excluir "${exp.descricao}"? Esta ação não pode ser desfeita.`)) {
                            await deleteExpenseAction(exp.id);
                            await loadYearData(selectedYear);
                            setAvulsasDialog(null);
                          }
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAvulsasDialog(null)}>Fechar</Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

    </div>
  );
}
