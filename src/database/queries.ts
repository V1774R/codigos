import {
  formatarCompetencia,
  getDatabase,
  initDatabase,
  type LancamentoRow,
  type PagamentoMensalRow,
  type TipoLancamento,
  type UsuarioRow,
} from './db'

export interface CriarUsuarioInput {
  nome: string
  rendaBase?: number
  senha: string
}

export interface AtualizarUsuarioInput {
  nome?: string
  rendaBase?: number
  senha?: string
}

export interface CriarLancamentoInput {
  tipo: TipoLancamento
  titulo: string
  valor: number
  categoria: string
  diaVencimento: number
  dataInicio: string
  recorrente?: boolean
  totalParcelas?: number | null
}

export type AtualizarLancamentoInput = Partial<CriarLancamentoInput> & {
  ativo?: boolean
}

export interface LancamentoDoMes extends LancamentoRow {
  competencia: string
  numeroParcela: number | null
  pago: boolean
  valorEfetivo: number
  dataPagamento: string | null
}

export interface ResumoMensal {
  competencia: string
  totalReceitas: number
  totalDespesas: number
  totalPago: number
  totalEmAberto: number
  saldoPrevisto: number
}

function normalizarCategoria(categoria: string): string {
  return categoria.trim().replace(/\s+/g, ' ')
}

function diferencaEmMeses(inicioStr: string, competencia: string): number {
  const [anoInicio, mesInicio] = inicioStr.split('-').map(Number)
  const [anoAlvo, mesAlvo] = competencia.split('-').map(Number)
  return (anoAlvo - anoInicio) * 12 + (mesAlvo - mesInicio)
}

function ocorrenciaValidaNoMes(
  lancamento: LancamentoRow,
  competencia: string,
): { valida: boolean; numeroParcela: number | null } {
  if (lancamento.ativo !== 1) {
    return { valida: false, numeroParcela: null }
  }

  const diff = diferencaEmMeses(lancamento.data_inicio, competencia)
  if (diff < 0) {
    return { valida: false, numeroParcela: null }
  }

  const competenciaInicio = lancamento.data_inicio.slice(0, 7)

  if (lancamento.recorrente === 0) {
    return {
      valida: competenciaInicio === competencia,
      numeroParcela: null,
    }
  }

  if (lancamento.total_parcelas && lancamento.total_parcelas > 0) {
    const parcelaAtual = diff + 1
    if (parcelaAtual > lancamento.total_parcelas) {
      return { valida: false, numeroParcela: null }
    }
    return { valida: true, numeroParcela: parcelaAtual }
  }

  return { valida: true, numeroParcela: null }
}

// --- CRUD: USUARIO ---

export async function buscarUsuario(): Promise<UsuarioRow | null> {
  const db = getDatabase()
  const row = await db.getFirstAsync<UsuarioRow>(
    'SELECT * FROM usuario ORDER BY id ASC LIMIT 1',
  )
  return row ?? null
}

export async function salvarUsuario(input: CriarUsuarioInput): Promise<UsuarioRow> {
  const db = getDatabase()
  const nomeLimpo = input.nome.trim()
  const rendaLimpa = Number.isFinite(input.rendaBase) ? Number(input.rendaBase) : 0
  const existente = await buscarUsuario()

  if (existente) {
    await db.runAsync(
      `UPDATE usuario
       SET nome = ?, renda_base = ?, senha = ?
       WHERE id = ?`,
      nomeLimpo,
      rendaLimpa,
      input.senha,
      existente.id,
    )
  } else {
    await db.runAsync(
      `INSERT INTO usuario (nome, renda_base, senha)
       VALUES (?, ?, ?)`,
      nomeLimpo,
      rendaLimpa,
      input.senha,
    )
  }

  const salvo = await buscarUsuario()
  if (!salvo) {
    throw new Error('Falha ao salvar usuário no banco local.')
  }
  return salvo
}

export async function atualizarUsuario(
  input: AtualizarUsuarioInput,
): Promise<UsuarioRow | null> {
  const atual = await buscarUsuario()
  if (!atual) return null

  const db = getDatabase()
  const nome = input.nome !== undefined ? input.nome.trim() : atual.nome
  const rendaBase =
    input.rendaBase !== undefined && Number.isFinite(input.rendaBase)
      ? Number(input.rendaBase)
      : atual.renda_base
  const senha = input.senha !== undefined ? input.senha : atual.senha

  await db.runAsync(
    `UPDATE usuario
     SET nome = ?, renda_base = ?, senha = ?
     WHERE id = ?`,
    nome,
    rendaBase,
    senha,
    atual.id,
  )

  return buscarUsuario()
}

export async function excluirUsuario(): Promise<void> {
  const db = getDatabase()
  await db.runAsync('DELETE FROM usuario')
}

export async function verificarSenhaUsuario(senhaInformada: string): Promise<boolean> {
  const usuario = await buscarUsuario()
  if (!usuario) return false
  return usuario.senha === senhaInformada
}

export async function obterHoraLembrete(): Promise<string> {
  const db = getDatabase()
  const row = await db.getFirstAsync<{ hora_lembrete: string }>(
    'SELECT hora_lembrete FROM preferencias WHERE id = 1',
  )

  if (!row) {
    throw new Error('Horário de lembrete não encontrado nas preferências locais.')
  }

  return row.hora_lembrete
}

export async function definirHoraLembrete(hora: string): Promise<void> {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    throw new Error('Informe um horário válido no formato HH:mm.')
  }

  const db = getDatabase()
  await db.runAsync(
    'UPDATE preferencias SET hora_lembrete = ? WHERE id = 1',
    hora,
  )
}

// --- CRUD: LANCAMENTOS ---

export async function criarLancamento(input: CriarLancamentoInput): Promise<number> {
  const db = getDatabase()
  const tituloLimpo = input.titulo.trim()
  const categoriaLimpa = normalizarCategoria(input.categoria) || 'Outros'
  const recorrenteFlag = input.recorrente === false ? 0 : 1
  const parcelas =
    recorrenteFlag === 1 && input.totalParcelas && input.totalParcelas > 0
      ? Math.floor(input.totalParcelas)
      : null

  const result = await db.runAsync(
    `INSERT INTO lancamentos (
      tipo, titulo, valor, categoria, dia_vencimento, data_inicio, recorrente, total_parcelas, ativo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    input.tipo,
    tituloLimpo,
    input.valor,
    categoriaLimpa,
    input.diaVencimento,
    input.dataInicio,
    recorrenteFlag,
    parcelas,
  )

  return Number(result.lastInsertRowId)
}

export async function listarLancamentos(apenasAtivos = true): Promise<LancamentoRow[]> {
  const db = getDatabase()
  if (apenasAtivos) {
    return db.getAllAsync<LancamentoRow>(
      'SELECT * FROM lancamentos WHERE ativo = 1 ORDER BY dia_vencimento ASC, id DESC',
    )
  }
  return db.getAllAsync<LancamentoRow>(
    'SELECT * FROM lancamentos ORDER BY ativo DESC, dia_vencimento ASC, id DESC',
  )
}

export async function buscarLancamentoPorId(id: number): Promise<LancamentoRow | null> {
  const db = getDatabase()
  const row = await db.getFirstAsync<LancamentoRow>(
    'SELECT * FROM lancamentos WHERE id = ?',
    id,
  )
  return row ?? null
}

export async function atualizarLancamento(
  id: number,
  input: AtualizarLancamentoInput,
): Promise<void> {
  const db = getDatabase()
  const atual = await buscarLancamentoPorId(id)
  if (!atual) return

  const tipo = input.tipo ?? atual.tipo
  const titulo = input.titulo !== undefined ? input.titulo.trim() : atual.titulo
  const valor = input.valor ?? atual.valor
  const categoria =
    input.categoria !== undefined
      ? normalizarCategoria(input.categoria) || 'Outros'
      : atual.categoria
  const diaVencimento = input.diaVencimento ?? atual.dia_vencimento
  const dataInicio = input.dataInicio ?? atual.data_inicio
  const recorrente =
    input.recorrente !== undefined ? (input.recorrente ? 1 : 0) : atual.recorrente
  const totalParcelas =
    input.totalParcelas !== undefined ? input.totalParcelas : atual.total_parcelas
  const ativo = input.ativo !== undefined ? (input.ativo ? 1 : 0) : atual.ativo

  await db.runAsync(
    `UPDATE lancamentos
     SET tipo = ?, titulo = ?, valor = ?, categoria = ?, dia_vencimento = ?,
         data_inicio = ?, recorrente = ?, total_parcelas = ?, ativo = ?
     WHERE id = ?`,
    tipo,
    titulo,
    valor,
    categoria,
    diaVencimento,
    dataInicio,
    recorrente,
    totalParcelas,
    ativo,
    id,
  )
}

export async function desativarLancamento(id: number): Promise<void> {
  const db = getDatabase()
  await db.runAsync('UPDATE lancamentos SET ativo = 0 WHERE id = ?', id)
}

export async function excluirLancamentoDefinitivo(id: number): Promise<void> {
  const db = getDatabase()
  await db.runAsync('DELETE FROM lancamentos WHERE id = ?', id)
}

// --- CRUD: PAGAMENTOS_MENSAIS ---

export async function listarPagamentosPorCompetencia(
  competencia: string = formatarCompetencia(),
): Promise<PagamentoMensalRow[]> {
  const db = getDatabase()
  return db.getAllAsync<PagamentoMensalRow>(
    'SELECT * FROM pagamentos_mensais WHERE competencia = ? ORDER BY id ASC',
    competencia,
  )
}

export async function buscarPagamentoMes(
  lancamentoId: number,
  competencia: string = formatarCompetencia(),
): Promise<PagamentoMensalRow | null> {
  const db = getDatabase()
  const row = await db.getFirstAsync<PagamentoMensalRow>(
    'SELECT * FROM pagamentos_mensais WHERE lancamento_id = ? AND competencia = ?',
    lancamentoId,
    competencia,
  )
  return row ?? null
}

export async function definirStatusPagamentoMes(params: {
  lancamentoId: number
  competencia?: string
  pago: boolean
  valorPago?: number | null
  dataPagamento?: string | null
}): Promise<void> {
  const db = getDatabase()
  const competencia = params.competencia ?? formatarCompetencia()
  const pagoInt = params.pago ? 1 : 0
  const dataPgto = params.pago
    ? params.dataPagamento ?? new Date().toISOString().slice(0, 10)
    : null
  const valorPgto = params.pago ? (params.valorPago ?? null) : null

  await db.runAsync(
    `INSERT INTO pagamentos_mensais (lancamento_id, competencia, pago, valor_pago, data_pagamento)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(lancamento_id, competencia)
     DO UPDATE SET
       pago = excluded.pago,
       valor_pago = excluded.valor_pago,
       data_pagamento = excluded.data_pagamento`,
    params.lancamentoId,
    competencia,
    pagoInt,
    valorPgto,
    dataPgto,
  )
}

export async function excluirPagamentoMes(
  lancamentoId: number,
  competencia: string = formatarCompetencia(),
): Promise<void> {
  const db = getDatabase()
  await db.runAsync(
    'DELETE FROM pagamentos_mensais WHERE lancamento_id = ? AND competencia = ?',
    lancamentoId,
    competencia,
  )
}

// --- CONSULTAS E CATEGORIAS ---

export async function listarCategoriasDisponiveis(
  categoriasPadrao: string[] = [
    'Moradia',
    'Transporte',
    'Alimentação',
    'Saúde',
    'Lazer',
    'Educação',
    'Outros',
  ],
): Promise<string[]> {
  const db = getDatabase()
  const rows = await db.getAllAsync<{ categoria: string }>(
    `SELECT DISTINCT categoria
     FROM lancamentos
     WHERE ativo = 1 AND TRIM(categoria) != ''
     ORDER BY categoria ASC`,
  )

  const mapa = new Map<string, string>()

  for (const cat of categoriasPadrao) {
    mapa.set(cat.toLocaleLowerCase('pt-BR'), cat)
  }

  for (const row of rows) {
    const chave = row.categoria.toLocaleLowerCase('pt-BR')
    if (!mapa.has(chave)) {
      mapa.set(chave, row.categoria)
    }
  }

  return Array.from(mapa.values())
}

export async function listarLancamentosDoMes(
  competencia: string = formatarCompetencia(),
  filtros?: {
    tipo?: TipoLancamento
    categoria?: string
    apenasPagos?: boolean
    apenasEmAberto?: boolean
  },
): Promise<LancamentoDoMes[]> {
  const db = getDatabase()

  const rows = await db.getAllAsync<
    LancamentoRow & {
      pago_db: number | null
      valor_pago: number | null
      data_pagamento: string | null
    }
  >(
    `SELECT
      l.*,
      p.pago AS pago_db,
      p.valor_pago,
      p.data_pagamento
     FROM lancamentos l
     LEFT JOIN pagamentos_mensais p
       ON p.lancamento_id = l.id AND p.competencia = ?
     WHERE l.ativo = 1
     ORDER BY l.dia_vencimento ASC, l.id ASC`,
    competencia,
  )

  const categoriaFiltro = filtros?.categoria?.trim().toLocaleLowerCase('pt-BR')
  const resultado: LancamentoDoMes[] = []

  for (const row of rows) {
    if (filtros?.tipo && row.tipo !== filtros.tipo) {
      continue
    }

    if (
      categoriaFiltro &&
      categoriaFiltro !== 'todas' &&
      row.categoria.toLocaleLowerCase('pt-BR') !== categoriaFiltro
    ) {
      continue
    }

    const { valida, numeroParcela } = ocorrenciaValidaNoMes(row, competencia)
    if (!valida) {
      continue
    }

    const pago = row.pago_db === 1
    if (filtros?.apenasPagos && !pago) continue
    if (filtros?.apenasEmAberto && pago) continue

    const valorEfetivo =
      pago && row.valor_pago !== null && row.valor_pago !== undefined
        ? row.valor_pago
        : row.valor

    resultado.push({
      ...row,
      competencia,
      numeroParcela,
      pago,
      valorEfetivo,
      dataPagamento: row.data_pagamento ?? null,
    })
  }

  return resultado
}

export async function obterResumoMensal(
  competencia: string = formatarCompetencia(),
): Promise<ResumoMensal> {
  const itens = await listarLancamentosDoMes(competencia)

  let totalReceitas = 0
  let totalDespesas = 0
  let totalPago = 0
  let totalEmAberto = 0

  for (const item of itens) {
    if (item.tipo === 'receita') {
      totalReceitas += item.valorEfetivo
    } else {
      totalDespesas += item.valorEfetivo
      if (item.pago) {
        totalPago += item.valorEfetivo
      } else {
        totalEmAberto += item.valorEfetivo
      }
    }
  }

  return {
    competencia,
    totalReceitas,
    totalDespesas,
    totalPago,
    totalEmAberto,
    saldoPrevisto: totalReceitas - totalDespesas,
  }
}

export async function limparTodosDados(): Promise<void> {
  const db = getDatabase()
  await db.execAsync(`
    DELETE FROM pagamentos_mensais;
    DELETE FROM lancamentos;
    DELETE FROM usuario;
  `)
}

// --- OBJETO UNIFICADO ---

export const dbApi = {
  init: initDatabase,
  getDb: getDatabase,
  formatarCompetencia,
  limparTodosDados,
  usuario: {
    buscar: buscarUsuario,
    salvar: salvarUsuario,
    atualizar: atualizarUsuario,
    excluir: excluirUsuario,
    verificarSenha: verificarSenhaUsuario,
  },
  preferencias: {
    obterHoraLembrete,
    definirHoraLembrete,
  },
  lancamentos: {
    criar: criarLancamento,
    listar: listarLancamentos,
    buscarPorId: buscarLancamentoPorId,
    atualizar: atualizarLancamento,
    desativar: desativarLancamento,
    excluirDefinitivo: excluirLancamentoDefinitivo,
  },
  pagamentosMensais: {
    listarPorCompetencia: listarPagamentosPorCompetencia,
    buscar: buscarPagamentoMes,
    marcarPago: definirStatusPagamentoMes,
    excluir: excluirPagamentoMes,
  },
  consultas: {
    categorias: listarCategoriasDisponiveis,
    doMes: listarLancamentosDoMes,
    resumoMensal: obterResumoMensal,
  },
}

export default dbApi