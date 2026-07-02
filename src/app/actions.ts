'use server';

import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';
import { 
  createExpense, 
  updateExpense, 
  deleteExpense, 
  Expense 
} from '@/lib/db/expenses';
import { getDashboardData } from '@/lib/db/dashboard';
import { 
  getCards, 
  createCard, 
  updateCard,
  deleteCard,
  getActiveCards,
  toggleArchiveCard,
  Card 
} from '@/lib/db/cards';
import { 
  getCategories, 
  createCategory, 
  updateCategory,
  deleteCategory,
  Category 
} from '@/lib/db/categories';
import { 
  updateInstallment, 
  getInstallmentsByMonth, 
  getInstallmentById,
  deleteInstallment,
  getInstallmentsByExpense,
  getInstallmentsByYear,
  searchInstallments
} from '@/lib/db/installments';

// Buscar todos os cartões e categorias para preencher o formulário
export async function getFormDataAction() {
  const cards = getCards();
  const categories = getCategories();
  return { cards, categories };
}

// Criar nova despesa
export async function createExpenseAction(data: Omit<Expense, 'id'>) {
  try {
    const id = createExpense(data);
    revalidatePath('/');
    return { success: true, id };
  } catch (error: any) {
    console.error('Erro ao criar despesa:', error);
    return { success: false, error: error.message };
  }
}

// Atualizar despesa pai
export async function updateExpenseAction(id: number, data: Omit<Expense, 'id'>) {
  try {
    const success = updateExpense(id, data);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    console.error('Erro ao atualizar despesa:', error);
    return { success: false, error: error.message };
  }
}

// Excluir despesa pai
export async function deleteExpenseAction(id: number) {
  try {
    const success = deleteExpense(id);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    console.error('Erro ao deletar despesa:', error);
    return { success: false, error: error.message };
  }
}

// Criar nova categoria
export async function createCategoryAction(nome: string, cor: string, icone: string) {
  try {
    const id = createCategory(nome, cor, icone);
    revalidatePath('/');
    return { success: true, id };
  } catch (error: any) {
    console.error('Erro ao criar categoria:', error);
    return { success: false, error: error.message };
  }
}

// Criar novo cartão
export async function createCardAction(nome: string, cor: string, dia_vencimento: number) {
  try {
    const id = createCard(nome, cor, dia_vencimento);
    revalidatePath('/');
    return { success: true, id };
  } catch (error: any) {
    console.error('Erro ao criar cartão:', error);
    return { success: false, error: error.message };
  }
}

// Atualizar parcela/ocorrência individual
export async function updateInstallmentAction(
  id: number, 
  valor: number, 
  pago: boolean, 
  observacoes: string | null
) {
  try {
    const success = updateInstallment(id, valor, pago, observacoes);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    console.error('Erro ao atualizar parcela:', error);
    return { success: false, error: error.message };
  }
}

// Deletar parcela/ocorrência individual
export async function deleteInstallmentAction(id: number) {
  try {
    const success = deleteInstallment(id);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    console.error('Erro ao deletar parcela:', error);
    return { success: false, error: error.message };
  }
}

// Listar parcelas de um mês específico
export async function getInstallmentsAction(mes: number, ano: number) {
  return getInstallmentsByMonth(mes, ano);
}

// Buscar uma ocorrência específica por ID
export async function getInstallmentByIdAction(id: number) {
  return getInstallmentById(id);
}

// Listar parcelas de uma despesa específica
export async function getInstallmentsByExpenseAction(expenseId: number) {
  return getInstallmentsByExpense(expenseId);
}

// Listar todas as parcelas de um ano específico
export async function getInstallmentsByYearAction(ano: number) {
  return getInstallmentsByYear(ano);
}

// Buscar dados completos do Dashboard
export async function getDashboardDataAction(mes: number, ano: number) {
  return getDashboardData(mes, ano);
}

// Obter cartões ativos para preenchimento de selects
export async function getActiveCardsAction() {
  return getActiveCards();
}

// Deletar cartão
export async function deleteCardAction(id: number) {
  try {
    const success = deleteCard(id);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Alternar arquivado de cartão
export async function toggleArchiveCardAction(id: number, arquivado: boolean) {
  try {
    const success = toggleArchiveCard(id, arquivado);
    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Atualizar cartão
export async function updateCardAction(id: number, nome: string, cor: string, dia_vencimento: number) {
  try {
    const success = updateCard(id, nome, cor, dia_vencimento);
    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Atualizar categoria
export async function updateCategoryAction(id: number, nome: string, cor: string, icone: string) {
  try {
    const success = updateCategory(id, nome, cor, icone);
    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Deletar categoria
export async function deleteCategoryAction(id: number) {
  try {
    const success = deleteCategory(id);
    revalidatePath('/');
    return { success };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// Criar backup do banco de dados SQLite
export async function backupDatabaseAction() {
  try {
    const dbDir = path.join(process.cwd(), 'data');
    const sourcePath = path.join(dbDir, 'despesas.db');
    
    if (!fs.existsSync(sourcePath)) {
      return { success: false, error: 'Banco de dados original não encontrado.' };
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `despesas-backup-${timestamp}.db`;
    const destinationPath = path.join(dbDir, backupName);
    
    fs.copyFileSync(sourcePath, destinationPath);
    return { success: true, filename: backupName };
  } catch (error: any) {
    console.error('Erro ao fazer backup:', error);
    return { success: false, error: error.message };
  }
}

// Pesquisa de despesas por descrição (todos os anos)
export async function searchInstallmentsAction(query: string) {
  return searchInstallments(query);
}
