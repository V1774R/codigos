import { useCallback, useState } from 'react'
import { Alert, Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { getDatabase, type UsuarioRow } from '../../database/db'
import { dbApi } from '../../database/queries'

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
  gap: 16px;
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

const FormCard = styled.View`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 18px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 14px;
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
  padding-vertical: 12px;
  font-size: 15px;
  color: #0f172a;
`

const HelperText = styled.Text`
  font-size: 12px;
  color: #64748b;
`

const FeedbackText = styled.Text<{ $erro?: boolean }>`
  font-size: 13px;
  font-weight: 600;
  color: ${({ $erro }) => ($erro ? '#b91c1c' : '#047857')};
`

const ActionsStack = styled.View`
  gap: 10px;
`

const PrimaryButton = styled(Pressable)`
  background-color: #0f172a;
  padding-vertical: 16px;
  border-radius: 14px;
  align-items: center;
  justify-content: center;
`

const PrimaryButtonText = styled.Text`
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
`

const DangerCard = styled.View`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 18px;
  border-width: 1px;
  border-color: #fecaca;
  gap: 10px;
`

const DangerTitle = styled.Text`
  font-size: 14px;
  font-weight: 800;
  color: #b91c1c;
`

const DangerButton = styled(Pressable)`
  background-color: #fef2f2;
  border-width: 1px;
  border-color: #fca5a5;
  padding-vertical: 13px;
  border-radius: 12px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
`

const DangerButtonText = styled.Text`
  font-size: 14px;
  font-weight: 700;
  color: #b91c1c;
`

function parseValor(texto: string): number {
  const limpo = texto.trim().replace(/\s+/g, '').replace(',', '.')
  const n = Number(limpo)
  return Number.isFinite(n) ? n : NaN
}

async function apagarUsuarioDoBanco(): Promise<void> {
  const db = await getDatabase()
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM pagamentos_mensais')
    await db.runAsync('DELETE FROM lancamentos')
    await db.runAsync('DELETE FROM usuario')
  })
}

export default function PerfilScreen() {
  const router = useRouter()

  const [usuarioAtual, setUsuarioAtual] = useState<UsuarioRow | null>(null)
  const [nome, setNome] = useState('')
  const [rendaBase, setRendaBase] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [apagando, setApagando] = useState(false)

  useFocusEffect(
    useCallback(() => {
      let ativo = true

      async function carregar() {
        const encontrado = await dbApi.usuario.buscar()
        if (!ativo || !encontrado) return

        setUsuarioAtual(encontrado)
        setNome(encontrado.nome)
        setRendaBase(String(encontrado.renda_base))
      }

      carregar()

      return () => {
        ativo = false
      }
    }, []),
  )

  async function handleSalvar() {
    if (salvando) return

    const nomeLimpo = nome.trim()
    const rendaNum = parseValor(rendaBase)

    if (!nomeLimpo) {
      setErro('Informe o seu nome.')
      setMensagem('')
      return
    }
    if (!Number.isFinite(rendaNum) || rendaNum < 0) {
      setErro('Informe uma renda base válida.')
      setMensagem('')
      return
    }

    setErro('')
    setMensagem('')
    setSalvando(true)

    try {
      await dbApi.usuario.salvar({
        nome: nomeLimpo,
        rendaBase: rendaNum,
        senha: novaSenha.trim() || usuarioAtual?.senha || '',
      })

      setNovaSenha('')
      setMensagem('Dados atualizados com sucesso.')
    } catch {
      setErro('Não foi possível atualizar os dados.')
    } finally {
      setSalvando(false)
    }
  }

  async function executarExclusao() {
    if (apagando) return
    setApagando(true)
    setErro('')

    try {
      await apagarUsuarioDoBanco()
      router.replace('/')
    } catch {
      setErro('Não foi possível apagar o usuário.')
      setApagando(false)
    }
  }

  function handleConfirmarExclusao() {
    Alert.alert(
      'Apagar usuário',
      'Isso vai remover seu cadastro e os lançamentos salvos neste dispositivo. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar tudo',
          style: 'destructive',
          onPress: executarExclusao,
        },
      ],
    )
  }

  return (
    <Screen>
      <Content showsVerticalScrollIndicator={false}>
        <TopSection>
          {/* <BackButton onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#475569" />
            <BackText>Voltar</BackText>
          </BackButton> */}

          <Title>Meu cadastro</Title>

          <FormCard>
            <FieldGroup>
              <Label>Nome</Label>
              <StyledInput
                value={nome}
                onChangeText={setNome}
                placeholder="Seu nome"
                placeholderTextColor="#94a3b8"
              />
            </FieldGroup>

            <FieldGroup>
              <Label>Renda base mensal</Label>
              <StyledInput
                value={rendaBase}
                onChangeText={setRendaBase}
                placeholder="Ex: 3500"
                placeholderTextColor="#94a3b8"
                keyboardType="decimal-pad"
              />
              <HelperText>
                Usada para calcular quanto sobra no mês e o potencial sem pontuais.
              </HelperText>
            </FieldGroup>

            <FieldGroup>
              <Label>Nova senha (opcional)</Label>
              <StyledInput
                value={novaSenha}
                onChangeText={setNovaSenha}
                placeholder="Deixe em branco para manter a atual"
                placeholderTextColor="#94a3b8"
                secureTextEntry
              />
            </FieldGroup>

            {erro ? <FeedbackText $erro>{erro}</FeedbackText> : null}
            {mensagem ? <FeedbackText>{mensagem}</FeedbackText> : null}
          </FormCard>

          <DangerCard>
            <DangerTitle>Zona de exclusão</DangerTitle>
            <HelperText>
              Apaga o usuário cadastrado e limpa os dados locais do app.
            </HelperText>
            <DangerButton onPress={handleConfirmarExclusao} disabled={apagando}>
              <Ionicons name="trash-outline" size={18} color="#b91c1c" />
              <DangerButtonText>
                {apagando ? 'Apagando...' : 'Apagar usuário'}
              </DangerButtonText>
            </DangerButton>
          </DangerCard>
        </TopSection>

        <ActionsStack>
          <PrimaryButton onPress={handleSalvar} disabled={salvando}>
            <PrimaryButtonText>
              {salvando ? 'Salvando...' : 'Salvar alterações'}
            </PrimaryButtonText>
          </PrimaryButton>
        </ActionsStack>
      </Content>
    </Screen>
  )
}