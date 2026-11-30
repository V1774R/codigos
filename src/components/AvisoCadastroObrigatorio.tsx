import { Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import styled from 'styled-components/native'

interface AvisoCadastroObrigatorioProps {
  rotaCadastro?: string
  titulo?: string
  mensagem?: string
  textoBotao?: string
}

const Card = styled.View`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 20px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 12px;
`

const IconBadge = styled.View`
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background-color: #fef3c7;
  align-items: center;
  justify-content: center;
`

const Title = styled.Text`
  font-size: 18px;
  font-weight: 800;
  color: #0f172a;
`

const Description = styled.Text`
  font-size: 14px;
  line-height: 20px;
  color: #475569;
`

const ActionButton = styled(Pressable)`
  margin-top: 4px;
  background-color: #0f172a;
  padding-vertical: 14px;
  padding-horizontal: 18px;
  border-radius: 12px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
`

const ActionButtonText = styled.Text`
  font-size: 15px;
  font-weight: 700;
  color: #ffffff;
`

export function AvisoCadastroObrigatorio({
  rotaCadastro = '/(tabs)/perfil',
  titulo = 'Cadastro necessário',
  mensagem = 'Você precisa preencher seus dados de cadastro para continuar.',
  textoBotao = 'Ir para o cadastro',
}: AvisoCadastroObrigatorioProps) {
  const router = useRouter()

  return (
    <Card>
      <IconBadge>
        <Ionicons name="person-add-outline" size={20} color="#b45309" />
      </IconBadge>

      <Title>{titulo}</Title>
      <Description>{mensagem}</Description>

      <ActionButton onPress={() => router.push(rotaCadastro as never)}>
        <ActionButtonText>{textoBotao}</ActionButtonText>
        <Ionicons name="arrow-forward" size={18} color="#ffffff" />
      </ActionButton>
    </Card>
  )
}