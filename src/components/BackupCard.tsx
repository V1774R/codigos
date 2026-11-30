import { useState } from 'react'
import { Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import styled from 'styled-components/native'
import { exportarBackupJson, importarBackupJson } from '../database/backup'

interface BackupCardProps {
  onRestaurado?: () => void | Promise<void>
}

const Card = styled.View`
  background-color: #ffffff;
  border-radius: 18px;
  padding: 18px;
  border-width: 1px;
  border-color: #e2e8f0;
  gap: 12px;
`

const Title = styled.Text`
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
`

const Description = styled.Text`
  font-size: 13px;
  line-height: 18px;
  color: #475569;
`

const ActionButton = styled.Pressable<{
  $disabled?: boolean
  $variant?: 'primary' | 'secondary'
}>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-vertical: 14px;
  border-radius: 12px;
  border-width: 1px;
  opacity: ${({ $disabled }) => ($disabled ? 0.6 : 1)};
  background-color: ${({ $variant }) =>
    $variant === 'primary' ? '#0f172a' : '#f8fafc'};
  border-color: ${({ $variant }) =>
    $variant === 'primary' ? '#0f172a' : '#cbd5e1'};
`

const ActionButtonText = styled.Text<{ $variant?: 'primary' | 'secondary' }>`
  font-size: 14px;
  font-weight: 700;
  color: ${({ $variant }) => ($variant === 'primary' ? '#ffffff' : '#0f172a')};
`

const StatusText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: #334155;
`

export function BackupCard({ onRestaurado }: BackupCardProps) {
  const [ocupado, setOcupado] = useState(false)
  const [mensagem, setMensagem] = useState('')

  async function handleExportar() {
    if (ocupado) return
    setOcupado(true)
    setMensagem('')
    try {
      const arquivo = await exportarBackupJson()
      setMensagem(`Backup gerado: ${arquivo}`)
    } catch (err) {
      const texto = err instanceof Error ? err.message : 'Falha ao exportar backup.'
      setMensagem(texto)
    } finally {
      setOcupado(false)
    }
  }

  function confirmarImportacao() {
    if (ocupado) return
    Alert.alert(
      'Restaurar backup',
      'Isso substituirá usuário, lançamentos e pagamentos mensais atuais pelos dados do arquivo. Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: async () => {
            setOcupado(true)
            setMensagem('')
            try {
              const restaurou = await importarBackupJson()
              if (restaurou) {
                setMensagem('Backup restaurado com sucesso.')
                await onRestaurado?.()
              }
            } catch (err) {
              const texto =
                err instanceof Error ? err.message : 'Falha ao importar backup.'
              setMensagem(texto)
            } finally {
              setOcupado(false)
            }
          },
        },
      ],
    )
  }

  return (
    <Card>
      <Title>Backup local</Title>
      <Description>
        Exporte um arquivo .json com perfil, lançamentos e pagamentos mensais, ou restaure um arquivo salvo.
      </Description>

      <ActionButton
        $variant="primary"
        $disabled={ocupado}
        disabled={ocupado}
        onPress={handleExportar}
      >
        <Ionicons name="download-outline" size={18} color="#ffffff" />
        <ActionButtonText $variant="primary">
          {ocupado ? 'Processando...' : 'Exportar backup'}
        </ActionButtonText>
      </ActionButton>

      <ActionButton
        $variant="secondary"
        $disabled={ocupado}
        disabled={ocupado}
        onPress={confirmarImportacao}
      >
        <Ionicons name="folder-open-outline" size={18} color="#0f172a" />
        <ActionButtonText $variant="secondary">
          Importar e restaurar
        </ActionButtonText>
      </ActionButton>

      {mensagem ? <StatusText>{mensagem}</StatusText> : null}
    </Card>
  )
}