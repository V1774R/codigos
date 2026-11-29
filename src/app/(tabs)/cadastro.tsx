import { useState } from 'react'
import { Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { dbApi } from '../../database/queries'

const Screen = styled.View`
  flex: 1;
  background-color: #f4f6f8;
`

const Content = styled(ScrollView).attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 20,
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
  padding-vertical: 4px;
`

const BackText = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: #475569;
`

const HeaderBlock = styled.View`
  gap: 6px;
`

const Title = styled.Text`
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.5px;
`

const Subtitle = styled.Text`
  font-size: 14px;
  line-height: 20px;
  color: #64748b;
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

const InputBox = styled.View`
  flex-direction: row;
  align-items: center;
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #cbd5e1;
  border-radius: 12px;
  padding-horizontal: 12px;
  gap: 8px;
`

const StyledInput = styled.TextInput`
  flex: 1;
  padding-vertical: 12px;
  font-size: 15px;
  color: #0f172a;
`

const ErrorBox = styled.View`
  background-color: #fee2e2;
  border-width: 1px;
  border-color: #fca5a5;
  border-radius: 12px;
  padding: 12px;
`

const ErrorText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: #b91c1c;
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

function parseValorMonetario(texto: string): number {
  const normalizado = texto.trim().replace(/\s+/g, '').replace(',', '.')
  if (!normalizado) return 0
  const numero = Number(normalizado)
  return Number.isFinite(numero) && numero >= 0 ? numero : 0
}

export default function CadastroScreen() {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [renda, setRenda] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function handleSalvar() {
    if (salvando) return

    const nomeLimpo = nome.trim()
    if (!nomeLimpo) {
      setErro('Informe como quer ser chamado.')
      return
    }

    if (senha.length < 4) {
      setErro('Crie uma senha com pelo menos 4 caracteres.')
      return
    }

    setErro('')
    setSalvando(true)

    try {
      await dbApi.usuario.salvar({
        nome: nomeLimpo,
        rendaBase: parseValorMonetario(renda),
        senha,
      })

      router.replace('/(tabs)')
    } catch {
      setErro('Não foi possível salvar seu cadastro. Tente novamente.')
      setSalvando(false)
    }
  }

  return (
    <Screen>
      <Content showsVerticalScrollIndicator={false}>
        <TopSection>
          {/* <BackButton onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#475569" />
            <BackText>Voltar</BackText>
          </BackButton> */}

          <HeaderBlock>
            <Title>Seu perfil inicial</Title>
            <Subtitle>
              Preencha o básico para personalizar o app e definir sua senha de
              acesso.
            </Subtitle>
          </HeaderBlock>

          <FormCard>
            <FieldGroup>
              <Label>Como quer ser chamado</Label>
              <InputBox>
                <Ionicons name="person-outline" size={18} color="#64748b" />
                <StyledInput
                  value={nome}
                  onChangeText={setNome}
                  placeholder="Digite seu nome"
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="words"
                />
              </InputBox>
            </FieldGroup>

            <FieldGroup>
              <Label>Renda base do mês (opcional)</Label>
              <InputBox>
                <Ionicons name="cash-outline" size={18} color="#64748b" />
                <StyledInput
                  value={renda}
                  onChangeText={setRenda}
                  placeholder="Ex: 3500"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                />
              </InputBox>
            </FieldGroup>

            <FieldGroup>
              <Label>Senha</Label>
              <InputBox>
                <Ionicons name="lock-closed-outline" size={18} color="#64748b" />
                <StyledInput
                  value={senha}
                  onChangeText={setSenha}
                  placeholder="Mínimo de 4 caracteres"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                />
              </InputBox>
            </FieldGroup>

            {erro ? (
              <ErrorBox>
                <ErrorText>{erro}</ErrorText>
              </ErrorBox>
            ) : null}
          </FormCard>
        </TopSection>

        <PrimaryButton onPress={handleSalvar} disabled={salvando}>
          <PrimaryButtonText>
            {salvando ? 'Salvando...' : 'Concluir cadastro'}
          </PrimaryButtonText>
          <Ionicons name="arrow-forward" size={18} color="#ffffff" />
        </PrimaryButton>
      </Content>
    </Screen>
  )
}