import { Platform } from 'react-native'
import {
  IosAuthorizationStatus,
  type NotificationPermissionsStatus,
} from 'expo-notifications'
import * as Notifications from 'expo-notifications'
import { dbApi } from '../database/queries'

const TIPO_LEMBRETE = 'lembrete-pagamento'
const MESES_AGENDADOS = 12
const LIMITE_LEMBRETES = 60

let filaSincronizacao: Promise<void> = Promise.resolve()

function permissaoConcedida(permissao: NotificationPermissionsStatus): boolean {
  return (
    permissao.granted ||
    permissao.ios?.status === IosAuthorizationStatus.PROVISIONAL
  )
}

function formatarCompetencia(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`
}

function calcularDataLembrete(
  diaVencimento: number,
  competencia: string,
  hora: number,
  minuto: number,
  agora: Date,
): Date | null {
  const [ano, mes] = competencia.split('-').map(Number)
  const dia = Math.min(diaVencimento, new Date(ano, mes, 0).getDate())
  const data = new Date(ano, mes - 1, dia, hora, minuto)

  if (data >= agora) return data

  const hoje =
    data.getFullYear() === agora.getFullYear() &&
    data.getMonth() === agora.getMonth() &&
    data.getDate() === agora.getDate()

  return hoje ? new Date(agora.getTime() + 60_000) : null
}

async function agendarLembretes(): Promise<void> {
  const horaConfigurada = await dbApi.preferencias.obterHoraLembrete()
  const [hora, minuto] = horaConfigurada.split(':').map(Number)
  const agendadas = await Notifications.getAllScheduledNotificationsAsync()

  for (const notificacao of agendadas) {
    if (notificacao.content.data?.tipo === TIPO_LEMBRETE) {
      await Notifications.cancelScheduledNotificationAsync(notificacao.identifier)
    }
  }

  const agora = new Date()
  const lembretes: {
    id: number
    competencia: string
    titulo: string
    data: Date
  }[] = []

  for (let deslocamento = 0; deslocamento < MESES_AGENDADOS; deslocamento += 1) {
    const competencia = formatarCompetencia(
      new Date(agora.getFullYear(), agora.getMonth() + deslocamento, 1),
    )
    const lancamentos = await dbApi.consultas.doMes(competencia, { tipo: 'despesa' })

    for (const lancamento of lancamentos) {
      if (lancamento.pago) continue

      const data = calcularDataLembrete(
        lancamento.dia_vencimento,
        competencia,
        hora,
        minuto,
        agora,
      )
      if (!data) continue

      lembretes.push({
        id: lancamento.id,
        competencia,
        titulo: lancamento.titulo,
        data,
      })
    }
  }

  lembretes.sort((a, b) => a.data.getTime() - b.data.getTime())

  for (const lembrete of lembretes.slice(0, LIMITE_LEMBRETES)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Vencimento hoje',
        body: `Ei! ${lembrete.titulo} vence hoje.`,
        data: {
          tipo: TIPO_LEMBRETE,
          lancamentoId: lembrete.id,
          competencia: lembrete.competencia,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: lembrete.data,
      },
    })
  }
}

export async function sincronizarLembretesPagamento(
  solicitarPermissao = false,
): Promise<boolean> {
  if (Platform.OS === 'web') return false

  let permissao = await Notifications.getPermissionsAsync()
  if (!permissaoConcedida(permissao) && solicitarPermissao) {
    permissao = await Notifications.requestPermissionsAsync()
  }
  if (!permissaoConcedida(permissao)) return false

  const anterior = filaSincronizacao
  filaSincronizacao = anterior
    .catch((erro: unknown) => {
      console.error('A sincronização anterior dos lembretes falhou.', erro)
    })
    .then(agendarLembretes)

  await filaSincronizacao
  return true
}

export async function dispensarLembretesLancamento(
  lancamentoId: number,
  competencia?: string,
): Promise<void> {
  if (Platform.OS === 'web') return

  const [agendadas, exibidas] = await Promise.all([
    Notifications.getAllScheduledNotificationsAsync(),
    Notifications.getPresentedNotificationsAsync(),
  ])

  for (const notificacao of agendadas) {
    const dados = notificacao.content.data
    if (
      dados?.tipo === TIPO_LEMBRETE &&
      dados.lancamentoId === lancamentoId &&
      (!competencia || dados.competencia === competencia)
    ) {
      await Notifications.cancelScheduledNotificationAsync(notificacao.identifier)
    }
  }

  for (const notificacao of exibidas) {
    const dados = notificacao.request.content.data
    if (
      dados?.tipo === TIPO_LEMBRETE &&
      dados.lancamentoId === lancamentoId &&
      (!competencia || dados.competencia === competencia)
    ) {
      await Notifications.dismissNotificationAsync(notificacao.request.identifier)
    }
  }
}
