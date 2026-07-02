'use client';

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Plus, Edit, Trash2, HelpCircle, 
  Shirt, Car, Gift, Utensils, HeartPulse, Home, 
  GraduationCap, Sparkles, Tv, CheckCircle2, AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { 
  createCategoryAction, 
  updateCategoryAction, 
  deleteCategoryAction 
} from '@/app/actions';
import { Category } from '@/lib/db/categories';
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

export default function CategoriasPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#FF4081');
  const [icone, setIcone] = useState('HelpCircle');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/expenses-data');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories);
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
    setCor('#FF4081');
    setIcone('HelpCircle');
    setIsOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingId(cat.id);
    setNome(cat.nome);
    setCor(cat.cor);
    setIcone(cat.icone);
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome) return;

    let res;
    if (editingId) {
      res = await updateCategoryAction(editingId, nome, cor, icone);
    } else {
      res = await createCategoryAction(nome, cor, icone);
    }

    if (res.success) {
      setIsOpen(false);
      loadData();
    } else {
      alert('Erro ao salvar categoria: ' + res.error);
    }
  };

  const handleDelete = async (cat: Category) => {
    const usageCount = expenses.filter(e => e.category_id === cat.id).length;
    if (usageCount > 0) {
      alert(`⚠️ Bloqueado: A categoria "${cat.nome}" possui ${usageCount} despesas associadas. Recategorize-as na planilha principal antes de excluir.`);
      return;
    }

    if (confirm(`Tem certeza que deseja excluir a categoria "${cat.nome}"?`)) {
      const res = await deleteCategoryAction(cat.id);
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
              <p className="text-[10px] text-zinc-400 font-medium">Administração de Categorias</p>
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
        <Card className="border-zinc-200 shadow-lg dark:border-zinc-800">
          <CardHeader className="flex flex-row justify-between items-center border-b border-zinc-100 pb-4 dark:border-zinc-800">
            <div>
              <CardTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                🏷️ Gestão de Categorias
              </CardTitle>
              <CardDescription>Configure cores e ícones para categorizar seus gastos.</CardDescription>
            </div>
            <Button onClick={handleOpenAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Nova Categoria</span>
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            
            {loading ? (
              <div className="text-center py-12 text-zinc-500 font-bold">Carregando categorias...</div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 font-bold border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider text-[10px]">
                      <th className="p-3">Cor / Identificador</th>
                      <th className="p-3">Ícone</th>
                      <th className="p-3">Nome da Categoria</th>
                      <th className="p-3 text-center">Despesas Vinculadas</th>
                      <th className="p-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(cat => {
                      const usageCount = expenses.filter(e => e.category_id === cat.id).length;
                      
                      return (
                        <tr 
                          key={cat.id} 
                          className="border-b border-zinc-100 dark:border-zinc-900/60 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30"
                        >
                          <td className="p-3">
                            <span 
                              className="inline-block w-6 h-6 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-xs" 
                              style={{ backgroundColor: cat.cor }}
                            />
                          </td>
                          <td className="p-3">
                            <div className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              <CategoryIcon name={cat.icone} className="w-4 h-4" />
                            </div>
                          </td>
                          <td className="p-3 font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                            {cat.nome}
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
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleOpenEdit(cat)}
                                className="h-8 border-zinc-300 text-zinc-600 hover:text-indigo-600"
                              >
                                <Edit className="w-3.5 h-3.5 mr-1" />
                                Editar
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleDelete(cat)}
                                className="h-8 border-zinc-300 text-zinc-600 hover:text-red-600"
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
        </Card>
      </div>

      {/* DIALOG: Criar / Editar Categoria */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingId ? '📝 Editar Categoria' : '🏷️ Nova Categoria'}</DialogTitle>
            <DialogDescription>
              {editingId ? 'Altere o nome, cor ou ícone da categoria.' : 'Defina os dados para criar uma nova categoria.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave}>
            <div className="space-y-4 py-3">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome da Categoria</Label>
                <Input 
                  id="nome" 
                  value={nome} 
                  onChange={e => setNome(e.target.value)} 
                  placeholder="Ex: Farmácia" 
                  required
                />
              </div>

              {/* Cores */}
              <div className="space-y-2">
                <Label>Cor Visual</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map(color => (
                    <button 
                      key={color} 
                      type="button" 
                      onClick={() => setCor(color)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${cor === color ? 'scale-125 border-zinc-950 dark:border-white' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Ícones */}
              <div className="space-y-2">
                <Label>Ícone Representative</Label>
                <div className="grid grid-cols-5 gap-3 border p-3 rounded-md bg-zinc-50 dark:bg-zinc-900">
                  {Object.keys(IconMap).map(iconName => {
                    const Icon = IconMap[iconName];
                    return (
                      <button 
                        key={iconName} 
                        type="button" 
                        onClick={() => setIcone(iconName)}
                        className={`p-2.5 rounded-md border flex items-center justify-center transition-all ${icone === iconName ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-zinc-200 hover:bg-zinc-100 text-zinc-700 dark:bg-zinc-950 dark:border-zinc-800'}`}
                      >
                        <Icon className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">Salvar Categoria</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </main>
  );
}
