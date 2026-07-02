'use client';

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Calendar, CreditCard, DollarSign, 
  TrendingUp, TrendingDown, CheckCircle2, AlertCircle, FileText
} from 'lucide-react';
import Link from 'next/link';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line
} from 'recharts';
import { Card as CardUI, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getDashboardDataAction } from '@/app/actions';
import { DashboardData } from '@/lib/db/dashboard';
import { Card as CardData } from '@/lib/db/cards';
import ThemeToggle from '@/components/ThemeToggle';

interface DashboardClientProps {
  initialData: DashboardData;
  cards: CardData[];
}

export default function DashboardClient({
  initialData,
  cards
}: DashboardClientProps) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Evita erros de hidratação com SSR e Recharts
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const years = Array.from({ length: 10 }, (_, i) => 2024 + i);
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

  // Recarregar dados ao alternar de mês/ano
  const handleDateChange = async (month: number, year: number) => {
    setLoading(true);
    try {
      const freshData = await getDashboardDataAction(month, year);
      setData(freshData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMonthChange = (val: string | null) => {
    const m = parseInt(val || '1');
    setSelectedMonth(m);
    handleDateChange(m, selectedYear);
  };

  const handleYearChange = (val: string | null) => {
    const y = parseInt(val || '2026');
    setSelectedYear(y);
    handleDateChange(selectedMonth, y);
  };

  const s = data.summary;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header do Dashboard */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/50 backdrop-blur-md p-4 rounded-xl border border-zinc-200/80 shadow-xs dark:bg-zinc-900/50 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="outline" size="sm" className="h-9 gap-1.5 border-zinc-300">
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para Planilha</span>
            </Button>
          </Link>
          <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            📊 Painel Consolidado
          </h2>
        </div>

        {/* Seletores de Data */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Calendar className="w-4 h-4 text-zinc-400" />
          <Select value={selectedMonth.toString()} onValueChange={handleMonthChange}>
            <SelectTrigger className="h-9 border-zinc-300 text-xs w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map(m => (
                <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedYear.toString()} onValueChange={handleYearChange}>
            <SelectTrigger className="h-9 border-zinc-300 text-xs w-[90px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map(y => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <CardUI className="p-12 text-center border-dashed border-2 border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col items-center justify-center gap-4">
            <span className="w-8 h-8 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
            <h3 className="text-zinc-500 font-bold">Carregando Gráficos...</h3>
          </div>
        </CardUI>
      ) : (
        <>
          {/* 1. CARDS DE RESUMO (KPIs) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Previsto */}
            <CardUI className="border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-zinc-950">
              <CardContent className="pt-6 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Previsto no Mês</span>
                  <DollarSign className="w-5 h-5 text-indigo-500" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-zinc-900 dark:text-zinc-50">
                    R$ {s.totalPrevisto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                
                {/* Variação vs Mês Anterior */}
                <div className="flex items-center gap-1.5 pt-1">
                  {s.percentualVariacao >= 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 dark:bg-red-950/20 dark:text-red-400 px-2.5 py-0.5 rounded-full border border-red-200/50 dark:border-red-900/30">
                      <TrendingUp className="w-3.5 h-3.5" />
                      +{s.percentualVariacao.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-900/30">
                      <TrendingDown className="w-3.5 h-3.5" />
                      {s.percentualVariacao.toFixed(1)}%
                    </span>
                  )}
                  <span className="text-xs text-zinc-400 font-medium">em relação ao mês anterior</span>
                </div>
              </CardContent>
            </CardUI>

            {/* Pago */}
            <CardUI className="border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-zinc-950">
              <CardContent className="pt-6 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Total Pago</span>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                    R$ {s.totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 font-medium flex items-center gap-1.5 pt-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>{s.totalPrevisto > 0 ? ((s.totalPago / s.totalPrevisto) * 100).toFixed(0) : 0}% quitado</span>
                </div>
              </CardContent>
            </CardUI>

            {/* Em Aberto */}
            <CardUI className="border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-zinc-950">
              <CardContent className="pt-6 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">A Pagar (Em aberto)</span>
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-amber-600 dark:text-amber-500">
                    R$ {s.totalEmAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 font-medium flex items-center gap-1.5 pt-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>{s.totalPrevisto > 0 ? ((s.totalEmAberto / s.totalPrevisto) * 100).toFixed(0) : 0}% pendente</span>
                </div>
              </CardContent>
            </CardUI>

          </div>

          {/* 2. GRÁFICOS DE PIZZA (CATEGORIA) E LINHA (QUEDA DE DÍVIDA) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Gráfico de Pizza: Divisão por Categorias */}
            <CardUI className="lg:col-span-5 border-zinc-200 dark:border-zinc-800 bg-white">
              <CardHeader>
                <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                  🍕 Gastos por Categoria
                </CardTitle>
                <CardDescription>
                  Divisão percentual de despesas no mês selecionado.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center min-h-[300px]">
                {data.categoryPieChart.length === 0 ? (
                  <div className="text-center text-zinc-400 text-sm">
                    Nenhum lançamento no mês para detalhar categorias.
                  </div>
                ) : (
                  isMounted && (
                    <div className="w-full h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.categoryPieChart}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {data.categoryPieChart.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            formatter={(value: any) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                          />
                          <Legend 
                            verticalAlign="bottom" 
                            align="center"
                            iconType="circle"
                            iconSize={8}
                            wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )
                )}
              </CardContent>
            </CardUI>

            {/* Gráfico de Linha: Evolução da Dívida Parcelada */}
            <CardUI className="lg:col-span-7 border-zinc-200 dark:border-zinc-800 bg-white">
              <CardHeader>
                <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                  📉 Evolução da Dívida Parcelada
                </CardTitle>
                <CardDescription>
                  Soma de parcelas futuras em aberto (pendentes de pagamento) pelos próximos 12 meses.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-center min-h-[300px]">
                {isMounted && (
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.debtLineChart} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                        <XAxis dataKey="name" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                        <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip formatter={(value: any) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                        <Line 
                          type="monotone" 
                          dataKey="valor" 
                          stroke="#6366f1" 
                          strokeWidth={3} 
                          dot={{ r: 4, stroke: '#6366f1', strokeWidth: 2, fill: '#fff' }}
                          activeDot={{ r: 6 }} 
                          name="Saldo Devedor"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </CardUI>

          </div>

          {/* 3. GRÁFICO DE BARRAS: PROJEÇÃO DE COMPROMETIMENTO POR CARTÃO */}
          <CardUI className="border-zinc-200 dark:border-zinc-800 bg-white">
            <CardHeader>
              <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                📊 Comprometimento de Fatura Mensal (Próximos 12 meses)
              </CardTitle>
              <CardDescription>
                Projeção do total de despesas (avulsas + parcelas) distribuído por cartão de crédito mês a mês.
              </CardDescription>
            </CardHeader>
            <CardContent className="min-h-[320px] flex items-center justify-center">
              {isMounted && (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.cardBarChart} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                      <XAxis dataKey="name" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                      <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip formatter={(value: any) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                      <Legend 
                        iconType="rect"
                        iconSize={10}
                        wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                      />
                      {/* Gerar uma barra para cada cartão com sua respectiva cor física */}
                      {cards.map(card => (
                        <Bar 
                          key={card.id}
                          dataKey={card.nome} 
                          stackId="a" 
                          fill={card.cor} 
                          name={card.nome}
                        />
                      ))}
                      <Bar 
                        key="Dinheiro/Pix"
                        dataKey="Dinheiro/Pix" 
                        stackId="a" 
                        fill="#4CAF50" 
                        name="Dinheiro/Pix"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </CardUI>

          {/* 4. GRÁFICO DE BARRAS: COMPOSIÇÃO POR TIPO (Fixas × Parceladas × Avulsas) */}
          <CardUI className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <CardHeader>
              <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                🏷️ Composição por Tipo de Despesa (Próximos 12 meses)
              </CardTitle>
              <CardDescription>
                Distribuição mensal entre despesas fixas, parceladas e avulsas.
              </CardDescription>
            </CardHeader>
            <CardContent className="min-h-[320px] flex items-center justify-center">
              {isMounted && (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.tipoBarChart} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                      <XAxis dataKey="name" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                      <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value: any) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                      <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
                      <Bar dataKey="Fixas" stackId="a" fill="#6b7280" name="Fixas" radius={[0,0,0,0]} />
                      <Bar dataKey="Parceladas" stackId="a" fill="#6366f1" name="Parceladas" radius={[0,0,0,0]} />
                      <Bar dataKey="Avulsas" stackId="a" fill="#f59e0b" name="Avulsas" radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </CardUI>

          {/* 5. BLOCO DE DESPESAS FIXAS E TOP 5 EXTRAS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Lista de Despesas Fixas */}
            <CardUI className="lg:col-span-6 border-zinc-200 dark:border-zinc-800 bg-white">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                    📌 Despesas Fixas do Mês
                  </CardTitle>
                  <span className="text-xs font-extrabold text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded-full dark:bg-zinc-800 dark:text-zinc-300">
                    Total: R$ {data.fixedExpenses.reduce((acc, curr) => acc + curr.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {data.fixedExpenses.length === 0 ? (
                  <div className="py-8 text-center text-zinc-400 text-sm">
                    Nenhuma despesa fixa ativada para este mês.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.fixedExpenses.map(fixed => (
                      <div 
                        key={fixed.id}
                        className={`p-3 rounded-lg border flex items-center justify-between gap-4 ${
                          fixed.pago 
                            ? 'bg-emerald-50/40 border-emerald-100 dark:bg-emerald-950/10 dark:border-emerald-900/30' 
                            : 'bg-zinc-50/50 border-zinc-200 dark:bg-zinc-900/20 dark:border-zinc-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span 
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: fixed.categoria_cor }}
                            title={fixed.categoria_nome}
                          />
                          <div>
                            <p className="font-extrabold text-zinc-800 dark:text-zinc-200 text-xs">{fixed.descricao}</p>
                            <p className="text-[10px] text-zinc-400 font-medium">{fixed.categoria_nome}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                            R$ {fixed.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            fixed.pago 
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' 
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                          }`}>
                            {fixed.pago ? 'Paga' : 'A pagar'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </CardUI>

            {/* Tabela de Maiores Gastos do Mês */}
            <CardUI className="lg:col-span-6 border-zinc-200 dark:border-zinc-800 bg-white">
              <CardHeader>
                <CardTitle className="text-base font-extrabold text-zinc-800 dark:text-zinc-100">
                  🔥 Maiores Gastos do Mês (Top 5)
                </CardTitle>
                <CardDescription>
                  Listagem das 5 maiores parcelas ou despesas lançadas no mês selecionado.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.topExpenses.length === 0 ? (
                  <div className="py-8 text-center text-zinc-400 text-sm">
                    Nenhum gasto lançado para este mês.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 pb-2">
                          <th className="py-2 font-bold">Gasto</th>
                          <th className="py-2 font-bold">Categoria</th>
                          <th className="py-2 font-bold">Forma Pgto</th>
                          <th className="py-2 text-right font-bold">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.topExpenses.map(expense => (
                          <tr 
                            key={expense.id}
                            className="border-b border-zinc-100 dark:border-zinc-900/60 last:border-0 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30"
                          >
                            <td className="py-3 font-bold text-zinc-800 dark:text-zinc-200">
                              {expense.descricao}
                            </td>
                            <td className="py-3">
                              <span 
                                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                                style={{ backgroundColor: expense.categoria_cor }}
                              >
                                {expense.categoria_nome}
                              </span>
                            </td>
                            <td className="py-3">
                              <span 
                                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border"
                                style={{ 
                                  borderColor: expense.cartao_cor || '#90A4AE',
                                  color: expense.cartao_cor || '#90A4AE',
                                  backgroundColor: `${expense.cartao_cor || '#90A4AE'}08`
                                }}
                              >
                                {expense.cartao_nome || 'Dinheiro/Pix'}
                              </span>
                            </td>
                            <td className="py-3 text-right font-extrabold text-zinc-900 dark:text-zinc-100">
                              R$ {expense.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </CardUI>

          </div>
        </>
      )}

    </div>
  );
}
