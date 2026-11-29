import { useCallback, useState } from 'react'
import { Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { formatarCompetencia } from '../../database/db'
import { dbApi, type LancamentoDoMes } from '../../database/queries'

const Screen = styled.View`
  flex: 1;
  background-color: #f4f6f8;
`

const Content = styled(ScrollView).attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: 24,
    gap: 18,
  },
})`
  flex: 1;
`

const TopSection = styled.View`
  gap: 14px;
`

const BackButton = styled(Pressable)`
  flex-direction: row;
  align-items: center;
  align-self: flex-start;
  gap: 6px;
`

const BackText = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: #475569;
`

const Title = styled.Text`
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
`

const MonthBar = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background-color: #ffffff;
  border-radius: 14px;
  padding: 10px 14px;
  border-width: 1px;
  border-color: #e2e8f0;
`

const MonthNavButton = styled(Pressable)`
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background-color: #f1f5f9;
  align-items: center;
  justify-content: center;
`

const MonthLabel = styled.Text`
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
  text-transform: capitalize;
`

const ItemCard = styled.View`
  background-color: #ffffff;
  border-radius: 16px;
  padding: 16px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 12px;
`

const ItemTop = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
`

const ItemInfo = styled.View`
  flex: 1;
  gap: 4px;
`

const ItemTitle = styled.Text`
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
`

const ItemMeta = styled.Text`
  font-size: 12px;
  color: #64748b;
`

const ItemAmount = styled.Text`
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
`

const ItemActions = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top-width: 1px;
  border-top-color: #f1f5f9;
`

const StatusButton = styled(Pressable)<{ $pago: boolean }>`
  flex: 1;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding-vertical: 10px;
  padding-horizontal: 12px;
  border-radius: 10px;
  border-width: 1px;
  background-color: ${({ $pago }) => ($pago ? '#ecfdf5' : '#f8fafc')};
  border-color: ${({ $pago }) => ($pago ? '#6ee7b7' : '#cbd5e1')};
`

const StatusButtonText = styled.Text<{ $pago: boolean }>`
  font-size: 13px;
  font-weight: 700;
  color: ${({ $pago }) => ($pago ? '#047857' : '#334155')};
`

const DeleteButton = styled(Pressable)`
  padding-vertical: 10px;
  padding-horizontal: 12px;
  border-radius: 10px;
  background-color: #fef2f2;
  border-width: 1px;
  border-color: #fecaca;
  align-items: center;
  justify-content: center;
`

const EmptyCard = styled.View`
  background-color: #ffffff;
  border-radius: 16px;
  padding: 20px;
  border-width: 1px;
  border-color: #e2e8f0;
  align-items: center;
`

const EmptyText = styled.Text`
  font-size: 14px;
  color: #64748b;
`

const PrimaryButton = styled(Pressable)`
  background-color: #0f172a;
  padding-vertical: 16px;
  padding-horizontal: 20px;
  border-radius: 14px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
`

const PrimaryButtonText = styled.Text`
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
`

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function deslocarCompetencia(competencia: string, deltaMeses: number): string {
  const [ano, mes] = competencia.split('-').map(Number)
  const data = new Date(ano, (mes || 1) - 1 + deltaMeses, 1)
  const novoAno = data.getFullYear()
  const novoMes = String(data.getMonth() + 1).padStart(2, '0')
  return `${novoAno}-${novoMes}`
}

function formatarTituloMes(competencia: string): string {
  const [ano, mes] = competencia.split('-').map(Number)
  const data = new Date(ano, (mes || 1) - 1, 1)
  return data.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })
}

export default function DetalhesMesScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ competencia?: string }>()

  const competenciaInicial =
    typeof params.competencia === 'string' && /^\d{4}-\d{2}$/.test(params.competencia)
      ? params.competencia
      : formatarCompetencia()

  const [competencia, setCompetencia] = useState(competenciaInicial)
  const [itens, setItens] = useState<LancamentoDoMes[]>([])
  const [carregando, setCarregando] = useState(true)

  const carregarItens = useCallback(async (compAlvo: string) => {
    const lista = await dbApi.consultas.doMes(compAlvo, { tipo: 'despesa' })
    setItens(lista)
  }, [])

  useFocusEffect(
    useCallback(() => {
      let ativo = true

      async function sincronizar() {
        try {
          await carregarItens(competencia)
        } finally {
          if (ativo) {
            setCarregando(false)
          }
        }
      }

      sincronizar()

      return () => {
        ativo = false
      }
    }, [carregarItens, competencia]),
  )

  async function handleMudarMes(delta: number) {
    const proxima = deslocarCompetencia(competencia, delta)
    setCompetencia(proxima)
    await carregarItens(proxima)
  }

  async function handleAlternarPago(item: LancamentoDoMes) {
    await dbApi.pagamentosMensais.marcarPago({
      lancamentoId: item.id,
      competencia,
      pago: !item.pago,
      valorPago: !item.pago ? item.valor : null,
    })
    await carregarItens(competencia)
  }

  async function handleRemoverItem(id: number) {
    await dbApi.lancamentos.desativar(id)
    await carregarItens(competencia)
  }

  return (
    <Screen>
      <Content showsVerticalScrollIndicator={false}>
        <TopSection>
          <BackButton onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#475569" />
            <BackText>Voltar</BackText>
          </BackButton>

          <Title>Detalhes do mês</Title>

          <MonthBar>
            <MonthNavButton onPress={() => handleMudarMes(-1)}>
              <Ionicons name="chevron-back" size={18} color="#0f172a" />
            </MonthNavButton>
            <MonthLabel>{formatarTituloMes(competencia)}</MonthLabel>
            <MonthNavButton onPress={() => handleMudarMes(1)}>
              <Ionicons name="chevron-forward" size={18} color="#0f172a" />
            </MonthNavButton>
          </MonthBar>

          {carregando ? (
            <EmptyCard>
              <EmptyText>Carregando itens...</EmptyText>
            </EmptyCard>
          ) : itens.length === 0 ? (
            <EmptyCard>
              <EmptyText>Nenhuma despesa encontrada neste mês.</EmptyText>
            </EmptyCard>
          ) : (
            itens.map((item) => (
              <ItemCard key={item.id}>
                <ItemTop>
                  <ItemInfo>
                    <ItemTitle>{item.titulo}</ItemTitle>
                    <ItemMeta>
                      {item.categoria} • Dia {item.dia_vencimento} •{' '}
                      {item.recorrente === 1 ? 'Fixa' : 'Pontual'}
                    </ItemMeta>
                  </ItemInfo>
                  <ItemAmount>{formatarMoeda(item.valorEfetivo)}</ItemAmount>
                </ItemTop>

                <ItemActions>
                  <StatusButton
                    $pago={item.pago}
                    onPress={() => handleAlternarPago(item)}
                  >
                    <Ionicons
                      name={item.pago ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={item.pago ? '#047857' : '#334155'}
                    />
                    <StatusButtonText $pago={item.pago}>
                      {item.pago ? 'Pago' : 'Marcar como pago'}
                    </StatusButtonText>
                  </StatusButton>

                  <DeleteButton onPress={() => handleRemoverItem(item.id)}>
                    <Ionicons name="trash-outline" size={16} color="#b91c1c" />
                  </DeleteButton>
                </ItemActions>
              </ItemCard>
            ))
          )}
        </TopSection>

        <PrimaryButton onPress={() => router.push('/novo-lancamento')}>
          <PrimaryButtonText>Adicionar despesa</PrimaryButtonText>
          <Ionicons name="add" size={20} color="#ffffff" />
        </PrimaryButton>
      </Content>
    </Screen>
  )
}