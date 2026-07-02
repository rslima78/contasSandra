import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Garantir que a pasta do banco existe
const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'despesas.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Ativar chaves estrangeiras
db.pragma('foreign_keys = ON');

// Inicialização de tabelas (Schema)
db.exec(`
  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    cor TEXT NOT NULL,
    dia_vencimento INTEGER NOT NULL,
    arquivado INTEGER NOT NULL DEFAULT 0 CHECK(arquivado IN (0, 1))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    cor TEXT NOT NULL,
    icone TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    descricao TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    card_id INTEGER,
    tipo TEXT NOT NULL CHECK(tipo IN ('fixa', 'parcelada', 'avulsa')),
    valor_total REAL NOT NULL,
    numero_parcelas INTEGER NOT NULL,
    mes_inicio INTEGER NOT NULL,
    ano_inicio INTEGER NOT NULL,
    observacoes TEXT,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    FOREIGN KEY (card_id) REFERENCES cards (id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS expense_installments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER NOT NULL,
    mes INTEGER NOT NULL,
    ano INTEGER NOT NULL,
    valor REAL NOT NULL,
    parcela_atual INTEGER NOT NULL,
    pago INTEGER NOT NULL DEFAULT 0 CHECK(pago IN (0, 1)),
    observacoes TEXT,
    FOREIGN KEY (expense_id) REFERENCES expenses (id) ON DELETE CASCADE
  );
`);

// Migração: Adicionar coluna arquivado se não existir
try {
  db.exec('ALTER TABLE cards ADD COLUMN arquivado INTEGER NOT NULL DEFAULT 0 CHECK(arquivado IN (0, 1));');
  console.log('Migração: Coluna "arquivado" adicionada à tabela "cards".');
} catch (e) {
  // A coluna já existe, ignoramos
}

// Migração: Renomear Dinheiro/Débito para Dinheiro/Pix se existir
try {
  db.prepare("UPDATE cards SET nome = 'Dinheiro/Pix' WHERE nome = 'Dinheiro/Débito'").run();
  console.log('Migração: Nome da conta "Dinheiro/Débito" atualizado para "Dinheiro/Pix".');
} catch (e) {
  // Ignora se der erro
}

// Função para aplicar o seed inicial caso as tabelas estejam vazias
const seedDatabase = () => {
  // Verificar se já há cartões
  const cardsCount = db.prepare('SELECT COUNT(*) as count FROM cards').get() as { count: number };
  if (cardsCount.count === 0) {
    const insertCard = db.prepare('INSERT INTO cards (nome, cor, dia_vencimento) VALUES (?, ?, ?)');
    const cardsSeed = [
      { nome: 'Cartão Santander', cor: '#EC1C24', dia_vencimento: 10 },
      { nome: 'Cartão Nubank', cor: '#820AD1', dia_vencimento: 5 },
      { nome: 'Cartão Hiper', cor: '#FFCC00', dia_vencimento: 15 },
      { nome: 'Dinheiro/Pix', cor: '#4CAF50', dia_vencimento: 1 },
    ];
    
    const transaction = db.transaction((cards) => {
      for (const card of cards) {
        insertCard.run(card.nome, card.cor, card.dia_vencimento);
      }
    });
    transaction(cardsSeed);
    console.log('Seed de Cartões aplicado com sucesso.');
  }

  // Verificar se já há categorias
  const categoriesCount = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
  if (categoriesCount.count === 0) {
    const insertCategory = db.prepare('INSERT INTO categories (nome, cor, icone) VALUES (?, ?, ?)');
    const categoriesSeed = [
      { nome: 'Vestuário', cor: '#FF4081', icone: 'Shirt' },
      { nome: 'Transporte', cor: '#00B0FF', icone: 'Car' },
      { nome: 'Presentes', cor: '#E040FB', icone: 'Gift' },
      { nome: 'Alimentação', cor: '#FF9100', icone: 'Utensils' },
      { nome: 'Saúde', cor: '#00E676', icone: 'HeartPulse' },
      { nome: 'Casa/Moradia', cor: '#FF5252', icone: 'Home' },
      { nome: 'Educação', cor: '#651FFF', icone: 'GraduationCap' },
      { nome: 'Lazer', cor: '#D500F9', icone: 'Sparkles' },
      { nome: 'Assinaturas', cor: '#2979FF', icone: 'Tv' },
      { nome: 'Diversos', cor: '#90A4AE', icone: 'HelpCircle' },
    ];

    const transaction = db.transaction((categories) => {
      for (const category of categories) {
        insertCategory.run(category.nome, category.cor, category.icone);
      }
    });
    transaction(categoriesSeed);
    console.log('Seed de Categorias aplicado com sucesso.');
  }
};

// Executar seed ao inicializar
seedDatabase();

export default db;
