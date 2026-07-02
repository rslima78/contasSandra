'use client';

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Plus, Edit, Trash2, CreditCard, 
  Archive, ArchiveRestore, CheckCircle2, AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card as CardUI, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { 
  createCardAction, 
  updateCardAction, 
  deleteCardAction,
  toggleArchiveCardAction
} from '@/app/actions';
import { Card as CardData } from '@/lib/db/cards';
import { Expense } from '@/lib/db/expenses';
import ThemeToggle from '@/components/ThemeToggle';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

const PRESET_COLORS = [
  '#FF4081', '#00B0FF', '#E040FB', '#FF9100', '#00E676', 
  '#FF5252', '#651FFF', '#D500F9', '#2979FF', '#90A4AE',
  '#EC1C24', '#820AD1', '#FFCC00', '#4CAF50'
];

export default function CartoesPage() {
  const [cards, setCards] = useState<CardData[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#820AD1');
  const [diaVencimento, setDiaVencimento] = useState('10');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/expenses-data');
      if (res.ok) {
        const data = await res.json();
        setCards(data.cards);
        setExpenses(data.expenses);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setNome('');
    setCor('#820AD1');
    setDiaVencimento('10');
    setIsOpen(true);
  };

  const handleOpenEdit = (card: CardData) => {
    setEditingId(card.id);
    setNome(card.nome);
    setCor(card.cor);
    setDiaVencimento(card.dia_vencimento.toString());
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome) return;

    let res;
    if (editingId) {
      res = await updateCardAction(editingId, nome, cor, parseInt(diaVencimento) || 10);
    } else {
      res = await createCardAction(nome, cor, parseInt(diaVencimento) || 10);
    }

    if (res.success) {
      setIsOpen(false);
      loadData();
    } else {
      alert('Erro ao salvar cartão: ' + res.error);
    }
  };

  const handleToggleArchive = async (card: CardData) => {
    const isArchiving = card.arquivado === 0;
    const actionText = isArchiving ? 'arquivar' : 'desarquivar';
    
    if (confirm(`Tem certeza que deseja ${actionText} o cartão "${card.nome}"? Ele ${isArchiving ? 'não' : 'voltará a'} aparecer na criação de despesas.`)) {
      const res = await toggleArchiveCardAction(card.id, isArchiving);
      if (res.success) {
        loadData();
      } else {
        alert('Erro ao alterar status: ' + res.error);
      }
    }
  };

  const handleDelete = async (card: CardData) => {
    // Bloquear remoção do cartão "Dinheiro/Pix" (essencial ao sistema)
    if (card.nome === 'Dinheiro/Pix') {
      alert('⚠️ Bloqueado: A conta padrão "Dinheiro/Pix" é essencial para o funcionamento do app e não pode ser excluída.');
      return;
    }

    const usageCount = expenses.filter(e => e.card_id === card.id).length;
    if (usageCount > 0) {
      alert(`⚠️ Bloqueado: O cartão "${card.nome}" possui ${usageCount} despesas associadas no histórico. Não é possível excluir fisicamente. Utilize a opção "Arquivar" para desativar o cartão sem perder o histórico.`);
      return;
    }

    if (confirm(`Tem certeza que deseja excluir fisicamente o cartão "${card.nome}"?`)) {
      const res = await deleteCardAction(card.id);
      if (res.success) {
        loadData();
      } else {
        alert('Erro ao excluir: ' + res.error);
      }
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900 pb-16 font-sans">
      {/* Header */}
      <header className="border-b border-zinc-200/80 bg-white/70 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/70 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <span className="font-black text-sm tracking-tighter">D$</span>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                Despesas Sandra
              </h1>
              <p className="text-[10px] text-zinc-400 font-medium">Administração de Cartões e Contas</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/">
              <Button variant="outline" size="sm" className="h-9 gap-1.5 border-zinc-300">
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <CardUI className="border-zinc-200 shadow-lg dark:border-zinc-800">
          <CardHeader className="flex flex-row justify-between items-center border-b border-zinc-100 pb-4 dark:border-zinc-800">
            <div>
              <CardTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                💳 Gestão de Cartões & Contas
              </CardTitle>
              <CardDescription>Cadastre novos cartões, ajuste o vencimento ou arquive cartões antigos.</CardDescription>
            </div>
            <Button onClick={handleOpenAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Novo Cartão</span>
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            
            {loading ? (
              <div className="text-center py-12 text-zinc-500 font-bold">Carregando cartões...</div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 font-bold border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider text-[10px]">
                      <th className="p-3">Cor / Identificador</th>
                      <th className="p-3">Nome do Cartão/Conta</th>
                      <th className="p-3 text-center">Dia de Vencimento</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Despesas no Histórico</th>
                      <th className="p-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map(card => {
                      const usageCount = expenses.filter(e => e.card_id === card.id).length;
                      const isArchived = card.arquivado === 1;

                      return (
                        <tr 
                          key={card.id} 
                          className={`border-b border-zinc-100 dark:border-zinc-900/60 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 ${
                            isArchived ? 'opacity-60 bg-zinc-50/30 dark:bg-zinc-900/10' : ''
                          }`}
                        >
                          <td className="p-3">
                            <span 
                              className="inline-block w-6 h-6 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-xs" 
                              style={{ backgroundColor: card.cor }}
                            />
                          </td>
                          <td className="p-3 font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                            {card.nome}
                          </td>
                          <td className="p-3 text-center font-bold text-zinc-700 dark:text-zinc-300">
                            Dia {card.dia_vencimento}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                              isArchived 
                                ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400' 
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400'
                            }`}>
                              {isArchived ? 'Arquivado' : 'Ativo'}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              usageCount > 0 
                                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400' 
                                : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800'
                            }`}>
                              {usageCount} despesa{usageCount !== 1 && 's'}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-2">
                              {/* Botão Arquivar / Desarquivar */}
                              {card.nome !== 'Dinheiro/Pix' && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => handleToggleArchive(card)}
                                  className="h-8 border-zinc-300 text-zinc-600 hover:text-indigo-600"
                                  title={isArchived ? 'Desarquivar cartão' : 'Arquivar cartão'}
                                >
                                  {isArchived ? (
                                    <>
                                      <ArchiveRestore className="w-3.5 h-3.5 mr-1" />
                                      Desarquivar
                                    </>
                                  ) : (
                                    <>
                                      <Archive className="w-3.5 h-3.5 mr-1" />
                                      Arquivar
                                    </>
                                  )}
                                </Button>
                              )}

                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleOpenEdit(card)}
                                className="h-8 border-zinc-300 text-zinc-600 hover:text-indigo-600"
                                disabled={card.nome === 'Dinheiro/Pix'}
                              >
                                <Edit className="w-3.5 h-3.5 mr-1" />
                                Editar
                              </Button>
                              
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleDelete(card)}
                                className="h-8 border-zinc-300 text-zinc-600 hover:text-red-600"
                                disabled={card.nome === 'Dinheiro/Pix'}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" />
                                Excluir
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

          </CardContent>
        </CardUI>
      </div>

      {/* DIALOG: Criar / Editar Cartão */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingId ? '📝 Editar Cartão' : '💳 Novo Cartão/Conta'}</DialogTitle>
            <DialogDescription>
              {editingId ? 'Altere o nome, cor ou dia de vencimento do cartão.' : 'Defina os dados para criar uma nova conta/cartão.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="space-y-4 py-3">
              <div className="space-y-2">
                <Label htmlFor="card_nome">Nome do Cartão/Conta</Label>
                <Input 
                  id="card_nome" 
                  value={nome} 
                  onChange={e => setNome(e.target.value)} 
                  placeholder="Ex: Nubank Sandra" 
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dia_vencimento">Dia de Vencimento</Label>
                  <Input 
                    id="dia_vencimento" 
                    type="number" 
                    min="1" 
                    max="31" 
                    value={diaVencimento} 
                    onChange={e => setDiaVencimento(e.target.value)} 
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Cor de Destaque</Label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PRESET_COLORS.map(color => (
                      <button 
                        key={color} 
                        type="button" 
                        onClick={() => setCor(color)}
                        className={`w-5 h-5 rounded-full border-2 transition-transform ${cor === color ? 'scale-125 border-zinc-950 dark:border-white' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">Salvar Cartão</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </main>
  );
}
