import { useCallback, useState } from 'react'
import { Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { formatarCompetencia, type UsuarioRow } from '../../database/db'
import { dbApi, type LancamentoDoMes } from '../../database/queries'

interface VisaoGeralMes {
  rendaBase: number
  totalFixas: number
  totalPontuais: number
  totalDespesas: number
  sobraAtual: number
  potencialSobraSemPontuais: number
  categorias: { categoria: string; total: number }[]
}

const Screen = styled.View`
  flex: 1;
  background-color: #f4f6f8;
`

const Content = styled(ScrollView).attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 24,
  },
})`
  flex: 1;
`

const TopSection = styled.View`
  margin-top: 16px;
  gap: 14px;
`

const HeaderRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`

const Title = styled.Text`
  flex: 1;
  font-size: 30px;
  font-weight: 800;
  color: #0f172a;
  line-height: 36px;
  letter-spacing: -0.6px;
`

const ProfileButton = styled(Pressable)`
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background-color: #ffffff;
  border-width: 1px;
  border-color: #e2e8f0;
  align-items: center;
  justify-content: center;
`

const Subtitle = styled.Text`
  font-size: 15px;
  line-height: 22px;
  color: #475569;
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

const Card = styled.View`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 18px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 12px;


`

const CardTitle = styled.Text`
  font-size: 13px;
  font-weight: 700;
  color: #334155;
`

const HighlightRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  padding-bottom: 10px;
  border-bottom-width: 1px;
  border-bottom-color: #f1f5f9;
`

const HighlightLabel = styled.Text`
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
`

const HighlightValue = styled.Text<{ $positivo: boolean }>`
  font-size: 18px;
  font-weight: 800;
  color: ${({ $positivo }) => ($positivo ? '#0f766e' : '#b91c1c')};
`

const Row = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
`

const TotalDespesas = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  border-top-width: 1px;
  border-top-color: #d8d7d7;
  padding-top: 10px;

`

const Caption = styled.Text`
  font-size: 13px;
  color: #64748b;
`

const ValueText = styled.Text`
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
`

const EmptyText = styled.Text`
  font-size: 13px;
  color: #64748b;
`

const DetailsButton = styled(Pressable)`
  background-color: #ffffff;
  border-width: 1px;
  border-color: #cbd5e1;
  padding-vertical: 13px;
  padding-horizontal: 16px;
  border-radius: 14px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`

const DetailsButtonText = styled.Text`
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
`

const ActionsStack = styled.View`
  gap: 10px;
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

function calcularVisaoGeral(
  rendaBase: number,
  despesas: LancamentoDoMes[],
): VisaoGeralMes {
  let totalFixas = 0
  let totalPontuais = 0
  const mapaCategorias = new Map<string, number>()

  for (const item of despesas) {
    const valor = item.valorEfetivo

    if (item.recorrente === 1) {
      totalFixas += valor
    } else {
      totalPontuais += valor
    }

    const catNome = item.categoria.trim() || 'Outros'
    mapaCategorias.set(catNome, (mapaCategorias.get(catNome) ?? 0) + valor)
  }

  const totalDespesas = totalFixas + totalPontuais
  const sobraAtual = rendaBase - totalDespesas
  const potencialSobraSemPontuais = rendaBase - totalFixas

  const categorias = Array.from(mapaCategorias.entries())
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total)

  return {
    rendaBase,
    totalFixas,
    totalPontuais,
    totalDespesas,
    sobraAtual,
    potencialSobraSemPontuais,
    categorias,
  }
}

export default function IndexScreen() {
  const router = useRouter()
  const [usuario, setUsuario] = useState<UsuarioRow | null>(null)
  const [competenciaSelecionada, setCompetenciaSelecionada] = useState(() =>
    formatarCompetencia(),
  )
  const [visao, setVisao] = useState<VisaoGeralMes | null>(null)
  const [carregando, setCarregando] = useState(true)

  const carregarVisaoDoMes = useCallback(async (competenciaAlvo: string) => {
    const encontrado = await dbApi.usuario.buscar()
    setUsuario(encontrado)

    if (encontrado) {
      const despesas = await dbApi.consultas.doMes(competenciaAlvo, {
        tipo: 'despesa',
      })
      setVisao(calcularVisaoGeral(encontrado.renda_base, despesas))
    } else {
      setVisao(null)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      let ativo = true

      async function sincronizar() {
        try {
          await carregarVisaoDoMes(competenciaSelecionada)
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
    }, [carregarVisaoDoMes, competenciaSelecionada]),
  )

  async function handleMudarMes(delta: number) {
    const proxima = deslocarCompetencia(competenciaSelecionada, delta)
    setCompetenciaSelecionada(proxima)
    await carregarVisaoDoMes(proxima)
  }

  function handleVerDetalhes() {
    router.push({
      pathname: '/(tabs)/detalhes-mes',
      params: { competencia: competenciaSelecionada },
    })
  }

  if (carregando) {
    return (
      <Screen>
        <Content>
          <TopSection>
            <Title>Carregando...</Title>
          </TopSection>
        </Content>
      </Screen>
    )
  }

  if (!usuario) {
    return (
      <Screen>
        <Content>
          <TopSection>
            <Title>Controle financeiro claro</Title>
            <Subtitle>
              Veja quanto sobra no mês, separe fixas de pontuais e acompanhe
              seus gastos por categoria.
            </Subtitle>
          </TopSection>

          <PrimaryButton onPress={() => router.push('/perfil')}>
            <PrimaryButtonText>Começar</PrimaryButtonText>
            <Ionicons name="arrow-forward" size={18} color="#ffffff" />
          </PrimaryButton>
        </Content>
      </Screen>
    )
  }

  const dados = visao ?? {
    rendaBase: usuario.renda_base,
    totalFixas: 0,
    totalPontuais: 0,
    totalDespesas: 0,
    sobraAtual: usuario.renda_base,
    potencialSobraSemPontuais: usuario.renda_base,
    categorias: [],
  }

  return (
    <Screen>
      <Content showsVerticalScrollIndicator={false}>
        <TopSection>
          <HeaderRow>
            <Title>Olá, {usuario.nome}</Title>
            {/* <ProfileButton onPress={() => router.push('/perfil')}>
              <Ionicons name="person-outline" size={20} color="#0f172a" />
            </ProfileButton> */}
          </HeaderRow>

          <MonthBar>
            <MonthNavButton onPress={() => handleMudarMes(-1)}>
              <Ionicons name="chevron-back" size={18} color="#0f172a" />
            </MonthNavButton>
            <MonthLabel>{formatarTituloMes(competenciaSelecionada)}</MonthLabel>
            <MonthNavButton onPress={() => handleMudarMes(1)}>
              <Ionicons name="chevron-forward" size={18} color="#0f172a" />
            </MonthNavButton>
          </MonthBar>

          <Card>
            <CardTitle>Visão geral do mês</CardTitle>

            <HighlightRow>
              <HighlightLabel>Sobra prevista</HighlightLabel>
              <HighlightValue $positivo={dados.sobraAtual >= 0}>
                {formatarMoeda(dados.sobraAtual)}
              </HighlightValue>
            </HighlightRow>

            <Row>
              <Caption>Potencial de sobra (sem pontuais)</Caption>
              <ValueText>{formatarMoeda(dados.potencialSobraSemPontuais)}</ValueText>
            </Row>

            <Row>
              <Caption>Despesas fixas</Caption>
              <ValueText>{formatarMoeda(dados.totalFixas)}</ValueText>
            </Row>

            <Row>
              <Caption>Despesas pontuais</Caption>
              <ValueText>{formatarMoeda(dados.totalPontuais)}</ValueText>
            </Row>
            <TotalDespesas className='total'>
              <Caption>Total de despesas</Caption>
              <ValueText>{formatarMoeda(dados.totalDespesas)}</ValueText>
            </TotalDespesas>
          </Card>

          <Card>
            <CardTitle>Gastos por categoria</CardTitle>
            {dados.categorias.length === 0 ? (
              <EmptyText>Nenhuma despesa registrada neste mês.</EmptyText>
            ) : (
              dados.categorias.map((cat) => (
                <Row key={cat.categoria}>
                  <Caption>{cat.categoria}</Caption>
                  <ValueText>{formatarMoeda(cat.total)}</ValueText>
                </Row>
              ))
            )}
          </Card>

          <DetailsButton onPress={handleVerDetalhes}>
            <DetailsButtonText>Ver detalhes</DetailsButtonText>
            <Ionicons name="chevron-forward" size={18} color="#0f172a" />
          </DetailsButton>
        </TopSection>

        <ActionsStack>
          {/* <PrimaryButton onPress={() => router.push('/novo-lancamento')}>
            <PrimaryButtonText>Adicionar despesa</PrimaryButtonText>
            <Ionicons name="add" size={20} color="#ffffff" />
          </PrimaryButton> */}
        </ActionsStack>
      </Content>
    </Screen>
  )
}