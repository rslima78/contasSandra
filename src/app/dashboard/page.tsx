import DashboardClient from '@/components/DashboardClient';
import { getCards } from '@/lib/db/cards';
import { getDashboardData } from '@/lib/db/dashboard';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const cards = getCards();
  const initialData = getDashboardData(currentMonth, currentYear);

  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900 pb-16 font-sans">
      {/* Header Premium */}
      <header className="border-b border-zinc-200/80 bg-white/70 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/70 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <span className="font-black text-sm tracking-tighter">D$</span>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
                Despesas Sandra <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 uppercase tracking-widest font-mono">Dashboard</span>
              </h1>
              <p className="text-[10px] text-zinc-400 font-medium">Controle de Despesas Mensais e Recorrências</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-200/50 dark:border-emerald-900/30">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Banco SQLite Conectado</span>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo do Dashboard */}
      <DashboardClient
        initialData={initialData}
        cards={cards}
      />
    </main>
  );
}
