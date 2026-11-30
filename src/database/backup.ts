import * as FileSystemLegacy from 'expo-file-system/legacy'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import * as DocumentPicker from 'expo-document-picker'
import {
  getDatabase,
  type LancamentoRow,
  type PagamentoMensalRow,
  type UsuarioRow,
} from './db'

export interface BackupPrumo {
  app: 'prumo'
  versao: number
  exportadoEm: string
  usuario: UsuarioRow[]
  lancamentos: LancamentoRow[]
  pagamentosMensais: PagamentoMensalRow[]
}

export async function exportarBackupJson(): Promise<string> {
  const db = getDatabase()

  const usuarioRows = await db.getAllAsync<UsuarioRow>(
    'SELECT * FROM usuario ORDER BY id ASC',
  )
  const lancamentosRows = await db.getAllAsync<LancamentoRow>(
    'SELECT * FROM lancamentos ORDER BY id ASC',
  )
  const pagamentosRows = await db.getAllAsync<PagamentoMensalRow>(
    'SELECT * FROM pagamentos_mensais ORDER BY id ASC',
  )

  const payload: BackupPrumo = {
    app: 'prumo',
    versao: 1,
    exportadoEm: new Date().toISOString(),
    usuario: usuarioRows,
    lancamentos: lancamentosRows,
    pagamentosMensais: pagamentosRows,
  }

  const baseDir = Paths.document ?? Paths.cache
  if (!baseDir) {
    throw new Error('Diretório local indisponível para salvar o backup.')
  }

  const dataHoje = new Date().toISOString().slice(0, 10)
  const nomeArquivo = `prumo-backup-${dataHoje}.json`
  const arquivo = `${baseDir.uri.replace(/\/$/, '')}/${nomeArquivo}`

  const fileObj = new File(arquivo)
  fileObj.write(JSON.stringify(payload, null, 2))

  const disponivel = await Sharing.isAvailableAsync()
  if (!disponivel) {
    throw new Error('Compartilhamento de arquivo indisponível neste dispositivo.')
  }

  await Sharing.shareAsync(fileObj.uri, {
    mimeType: '*/*',
    dialogTitle: 'Salvar backup do Prumo',
  })

  return nomeArquivo
}

export async function importarBackupJson(): Promise<boolean> {
  const resultado = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: false,
    multiple: false,
  })

  if (resultado.canceled || !resultado.assets?.length) {
    return false
  }

  const asset = resultado.assets[0]
  let conteudo: string

  try {
    conteudo = await new File(asset.uri).text()
  } catch {
    if (!FileSystemLegacy.cacheDirectory) {
      throw new Error('Diretório de cache indisponível para ler o arquivo.')
    }
    const destino = `${FileSystemLegacy.cacheDirectory}prumo-import-${Date.now()}.json`
    await FileSystemLegacy.copyAsync({
      from: asset.uri,
      to: destino,
    })
    conteudo = await FileSystemLegacy.readAsStringAsync(destino, {
      encoding: FileSystemLegacy.EncodingType.UTF8,
    })
  }

  let parsed: Partial<BackupPrumo>
  try {
    parsed = JSON.parse(conteudo) as Partial<BackupPrumo>
  } catch {
    throw new Error('O arquivo selecionado não é um JSON válido.')
  }

  if (
    parsed.app !== 'prumo' ||
    !Array.isArray(parsed.usuario) ||
    !Array.isArray(parsed.lancamentos) ||
    !Array.isArray(parsed.pagamentosMensais)
  ) {
    throw new Error('Arquivo de backup incompatível com o Prumo.')
  }

  const db = getDatabase()

  await db.withTransactionAsync(async () => {
    // Limpa qualquer resíduo do estado atual antes de aplicar o backup
    await db.execAsync(`
      DELETE FROM pagamentos_mensais;
      DELETE FROM lancamentos;
      DELETE FROM usuario;
    `)

    for (const u of parsed.usuario!) {
      await db.runAsync(
        `INSERT INTO usuario (nome, renda_base, senha)
         VALUES (?, ?, ?)`,
        u.nome,
        u.renda_base,
        u.senha,
      )
    }

    const mapaLancamentoId = new Map<number, number>()

    for (const l of parsed.lancamentos!) {
      const res = await db.runAsync(
        `INSERT INTO lancamentos (
          tipo, titulo, valor, categoria, dia_vencimento,
          data_inicio, recorrente, total_parcelas, ativo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        l.tipo,
        l.titulo,
        l.valor,
        l.categoria,
        l.dia_vencimento,
        l.data_inicio,
        l.recorrente,
        l.total_parcelas,
        l.ativo,
      )
      mapaLancamentoId.set(l.id, Number(res.lastInsertRowId))
    }

    for (const p of parsed.pagamentosMensais!) {
      const novoLancamentoId = mapaLancamentoId.get(p.lancamento_id)
      if (!novoLancamentoId) continue

      await db.runAsync(
        `INSERT INTO pagamentos_mensais (
          lancamento_id, competencia, pago, valor_pago, data_pagamento
        ) VALUES (?, ?, ?, ?, ?)`,
        novoLancamentoId,
        p.competencia,
        p.pago,
        p.valor_pago,
        p.data_pagamento,
      )
    }
  })

  return true
}