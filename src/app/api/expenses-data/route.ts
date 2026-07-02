import { NextResponse } from 'next/server';
import { getExpenses } from '@/lib/db/expenses';
import { getCards } from '@/lib/db/cards';
import { getCategories } from '@/lib/db/categories';

export async function GET() {
  try {
    const expenses = getExpenses();
    const cards = getCards();
    const categories = getCategories();
    
    // Configura o Next.js para não cachear esta resposta da API
    return NextResponse.json({
      expenses,
      cards,
      categories
    }, {
      headers: {
        'Cache-Control': 'no-store, max-age=0'
      }
    });
  } catch (error: any) {
    console.error('Erro na API de despesas:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
