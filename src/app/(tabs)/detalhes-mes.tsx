import { useCallback, useEffect, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { LancamentoItemCard } from '../../components/lancamentoItemCard'
import { formatarCompetencia } from '../../database/db'
import { dbApi, type LancamentoDoMes } from '../../database/queries'
import { AvisoCadastroObrigatorio } from '@/components/AvisoCadastroObrigatorio'
import {
  dispensarLembretesLancamento,
  sincronizarLembretesPagamento,
} from '../../services/notifications'

const Screen = styled.View`
  flex: 1;
  background-color: #f4f6f8;
`

const Content = styled(ScrollView).attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'center',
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

const ModalBackdrop = styled(Pressable)`
  flex: 1;
  background-color: rgba(15, 23, 42, 0.45);
  justify-content: center;
  padding: 20px;
`

const ModalCard = styled(Pressable)`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 18px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 14px;
`

const ModalHeader = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`

const ModalTitle = styled.Text`
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
`

const CloseBtn = styled(Pressable)`
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background-color: #f1f5f9;
  align-items: center;
  justify-content: center;
`

const FieldGroup = styled.View`
  gap: 6px;
`

const Label = styled.Text`
  font-size: 13px;
  font-weight: 700;
  color: #334155;
`

const StyledInput = styled.TextInput`
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #cbd5e1;
  border-radius: 12px;
  padding-horizontal: 12px;
  padding-vertical: 11px;
  font-size: 15px;
  color: #0f172a;
`

const ErrorText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: #b91c1c;
`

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

function formatarCentavos(centavos: number): string {
  return (centavos / 100).toFixed(2)
}

function handleChangeCentavos(texto: string, setCentavos: (v: number) => void) {
  const apenasDigitos = texto.replace(/\D/g, '').slice(0, 11)
  setCentavos(Number(apenasDigitos || '0'))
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

  const [itemEditando, setItemEditando] = useState<LancamentoDoMes | null>(null)
  const [editTitulo, setEditTitulo] = useState('')
  const [editCentavos, setEditCentavos] = useState(0)
  const [editCategoria, setEditCategoria] = useState('')
  const [editDia, setEditDia] = useState('5')
  const [erroEdicao, setErroEdicao] = useState('')
  const [salvandoEdicao, setSalvandoEdicao] = useState(false)
  const [temUser, setTemUser] = useState<boolean>(false)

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
    try {
      if (!item.pago) {
        await dispensarLembretesLancamento(item.id, competencia)
      }
      await sincronizarLembretesPagamento()
    } catch (erro) {
      console.error('O pagamento foi atualizado, mas os lembretes não foram sincronizados.', erro)
      Alert.alert(
        'Pagamento atualizado',
        'Não foi possível atualizar os lembretes. Reabra o app para tentar novamente.',
      )
    }
    await carregarItens(competencia)
  }

  function handleRemoverItem(item: LancamentoDoMes) {
    Alert.alert(
      'Excluir despesa',
      `Deseja realmente excluir "${item.titulo}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await dbApi.lancamentos.desativar(item.id)
            try {
              await dispensarLembretesLancamento(item.id)
              await sincronizarLembretesPagamento()
            } catch (erro) {
              console.error('A despesa foi excluída, mas os lembretes não foram sincronizados.', erro)
              Alert.alert(
                'Despesa excluída',
                'Não foi possível atualizar os lembretes. Reabra o app para tentar novamente.',
              )
            }
            await carregarItens(competencia)
          },
        },
      ],
    )
  }

  function abrirEdicao(item: LancamentoDoMes) {
    setItemEditando(item)
    setEditTitulo(item.titulo)
    setEditCentavos(Math.round(item.valor * 100))
    setEditCategoria(item.categoria)
    setEditDia(String(item.dia_vencimento))
    setErroEdicao('')
  }

  async function handleSalvarEdicao() {
    if (!itemEditando || salvandoEdicao) return

    const tituloLimpo = editTitulo.trim()
    const categoriaLimpa = editCategoria.trim()
    const diaNum = Number(editDia)
    const valorNum = editCentavos / 100

    if (!tituloLimpo) {
      setErroEdicao('Informe a descrição da despesa.')
      return
    }
    if (editCentavos <= 0 || !Number.isFinite(valorNum)) {
      setErroEdicao('Informe um valor maior que zero.')
      return
    }
    if (!categoriaLimpa) {
      setErroEdicao('Informe a categoria.')
      return
    }
    if (!Number.isInteger(diaNum) || diaNum < 1 || diaNum > 31) {
      setErroEdicao('O dia do vencimento deve ser entre 1 e 31.')
      return
    }

    setErroEdicao('')
    setSalvandoEdicao(true)

    try {
      await dbApi.lancamentos.atualizar(itemEditando.id, {
        titulo: tituloLimpo,
        valor: valorNum,
        categoria: categoriaLimpa,
        diaVencimento: diaNum,
      })
    } catch {
      setErroEdicao('Não foi possível salvar as alterações.')
      setSalvandoEdicao(false)
      return
    }

    try {
      await sincronizarLembretesPagamento()
    } catch (erro) {
      console.error('A despesa foi editada, mas os lembretes não foram sincronizados.', erro)
      Alert.alert(
        'Despesa atualizada',
        'Não foi possível atualizar os lembretes. Reabra o app para tentar novamente.',
      )
    }

    try {
      setItemEditando(null)
      await carregarItens(competencia)
    } finally {
      setSalvandoEdicao(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      let ativo = true

      async function usuarioEstaCadastrado() {
        const usuario = await dbApi.usuario.buscar()
        if (!ativo) return
        setTemUser(Boolean(usuario && usuario.id))
      }

      usuarioEstaCadastrado()

      return () => {
        ativo = false
      }
    }, []),
  )

  return (
    temUser ?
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
                <LancamentoItemCard
                  key={item.id}
                  item={item}
                  onAlternarPago={handleAlternarPago}
                  onEditar={abrirEdicao}
                  onRemover={handleRemoverItem}
                />
              ))
            )}
          </TopSection>

          <PrimaryButton onPress={() => router.push('/novo-lancamento')}>
            <PrimaryButtonText>Adicionar despesa</PrimaryButtonText>
            <Ionicons name="add" size={20} color="#ffffff" />
          </PrimaryButton>
        </Content>

        <Modal
          visible={itemEditando !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setItemEditando(null)}
        >
          <ModalBackdrop onPress={() => setItemEditando(null)}>
            <ModalCard onPress={(e) => e.stopPropagation()}>
              <ModalHeader>
                <ModalTitle>Editar despesa</ModalTitle>
                <CloseBtn onPress={() => setItemEditando(null)}>
                  <Ionicons name="close" size={18} color="#0f172a" />
                </CloseBtn>
              </ModalHeader>

              <FieldGroup>
                <Label>Descrição</Label>
                <StyledInput
                  value={editTitulo}
                  onChangeText={setEditTitulo}
                  placeholder="Descrição"
                  placeholderTextColor="#94a3b8"
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Valor</Label>
                <StyledInput
                  value={editCentavos === 0 ? '' : formatarCentavos(editCentavos)}
                  onChangeText={(texto) => handleChangeCentavos(texto, setEditCentavos)}
                  placeholder="0.00"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Categoria</Label>
                <StyledInput
                  value={editCategoria}
                  onChangeText={setEditCategoria}
                  placeholder="Categoria"
                  placeholderTextColor="#94a3b8"
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Dia do vencimento (1 a 31)</Label>
                <StyledInput
                  value={editDia}
                  onChangeText={setEditDia}
                  placeholder="5"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </FieldGroup>

              {erroEdicao ? <ErrorText>{erroEdicao}</ErrorText> : null}

              <PrimaryButton onPress={handleSalvarEdicao} disabled={salvandoEdicao}>
                <PrimaryButtonText>
                  {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
                </PrimaryButtonText>
              </PrimaryButton>
            </ModalCard>
          </ModalBackdrop>
        </Modal>
      </Screen>
      :
      <Content>
        <AvisoCadastroObrigatorio />
      </Content>
  )
}