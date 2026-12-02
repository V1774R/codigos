import * as SQLite from 'expo-sqlite'

const db = SQLite.openDatabaseSync('financeiro.db')

export interface UsuarioRow {
  id: number
  nome: string
  renda_base: number
  senha: string
  criado_em: string
}

export type TipoLancamento = 'receita' | 'despesa'

export interface LancamentoRow {
  id: number
  tipo: TipoLancamento
  titulo: string
  valor: number
  categoria: string
  dia_vencimento: number
  data_inicio: string
  recorrente: number
  total_parcelas: number | null
  ativo: number
  criado_em: string
}

export interface PagamentoMensalRow {
  id: number
  lancamento_id: number
  competencia: string
  pago: number
  valor_pago: number | null
  data_pagamento: string | null
}

export function formatarCompetencia(data: Date = new Date()): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${ano}-${mes}`
}

export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS usuario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      renda_base REAL NOT NULL DEFAULT 0,
      senha TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS preferencias (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      hora_lembrete TEXT NOT NULL DEFAULT '09:00'
    );

    INSERT OR IGNORE INTO preferencias (id, hora_lembrete)
    VALUES (1, '09:00');

    CREATE TABLE IF NOT EXISTS lancamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
      titulo TEXT NOT NULL,
      valor REAL NOT NULL CHECK (valor > 0),
      categoria TEXT NOT NULL,
      dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
      data_inicio TEXT NOT NULL,
      recorrente INTEGER NOT NULL DEFAULT 1 CHECK (recorrente IN (0, 1)),
      total_parcelas INTEGER CHECK (total_parcelas IS NULL OR total_parcelas > 0),
      ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
      criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pagamentos_mensais (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lancamento_id INTEGER NOT NULL,
      competencia TEXT NOT NULL,
      pago INTEGER NOT NULL DEFAULT 0 CHECK (pago IN (0, 1)),
      valor_pago REAL CHECK (valor_pago IS NULL OR valor_pago >= 0),
      data_pagamento TEXT,
      UNIQUE (lancamento_id, competencia),
      FOREIGN KEY (lancamento_id) REFERENCES lancamentos(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_lancamentos_ativo_tipo
      ON lancamentos (ativo, tipo);

    CREATE INDEX IF NOT EXISTS idx_lancamentos_categoria
      ON lancamentos (categoria);

    CREATE INDEX IF NOT EXISTS idx_pagamentos_competencia
      ON pagamentos_mensais (competencia, lancamento_id);
  `)

  return db
}

export function getDatabase(): SQLite.SQLiteDatabase {
  return db
}