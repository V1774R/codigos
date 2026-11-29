import { Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import styled from 'styled-components/native'

export interface CabecalhoProps {
  options?: {
    title?: string
  }
  route?: {
    name?: string
  }
  navigation?: {
    canGoBack?: () => boolean
    goBack?: () => void
  }
}

const HeaderBar = styled.View`
  background-color: #ffffff;
  border-bottom-width: 1px;
  border-bottom-color: #e2e8f0;
  padding-top: 44px;
  padding-bottom: 12px;
  padding-horizontal: 20px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`

const LeftGroup = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 10px;
  flex: 1;
`

const IconBtn = styled(Pressable)`
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #e2e8f0;
  align-items: center;
  justify-content: center;
`

const HeaderTitle = styled.Text`
  flex: 1;
  font-size: 17px;
  font-weight: 800;
  color: #0f172a;
`

export function Cabecalho({ options, navigation, route }: CabecalhoProps) {
  const router = useRouter()
  const nomeRota = route?.name ?? ''
  const podeVoltar = Boolean(navigation?.canGoBack?.()) && nomeRota !== 'index'
  const mostrarPerfil = nomeRota !== 'cadastro' && nomeRota !== 'perfil'
  const titulo =
    typeof options?.title === 'string' && options.title.trim().length > 0
      ? options.title
      : 'Controle Financeiro'

  return (
    <HeaderBar>
      <LeftGroup>
        {podeVoltar ? (
          <IconBtn onPress={() => navigation?.goBack?.()}>
            <Ionicons name="arrow-back" size={19} color="#0f172a" />
          </IconBtn>
        ) : null}
        <HeaderTitle numberOfLines={1}>{titulo}</HeaderTitle>
      </LeftGroup>

      {mostrarPerfil ? (
        <IconBtn onPress={() => router.push('/(tabs)/perfil')}>
          <Ionicons name="person-outline" size={19} color="#0f172a" />
        </IconBtn>
      ) : null}
    </HeaderBar>
  )
}