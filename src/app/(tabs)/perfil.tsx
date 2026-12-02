import { useCallback, useState } from 'react'
import { Alert, Platform, Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import styled from 'styled-components/native'
import { exportarBackupJson, importarBackupJson } from '../../database/backup'
import { getDatabase, type UsuarioRow } from '../../database/db'
import { dbApi } from '../../database/queries'
import { sincronizarLembretesPagamento } from '../../services/notifications'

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

const CardHeaderRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`

const SectionTitle = styled.Text`
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
`

const EditButton = styled(Pressable)`
  flex-direction: row;
  align-items: center;
  gap: 5px;
  padding-vertical: 6px;
  padding-horizontal: 10px;
  border-radius: 10px;
  background-color: #f1f5f9;
`

const EditButtonText = styled.Text`
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
`

const FieldGroup = styled.View`
  gap: 6px;
`

const Label = styled.Text`
  font-size: 13px;
  font-weight: 700;
  color: #334155;
`

const InfoValue = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #e2e8f0;
  border-radius: 12px;
  padding-horizontal: 12px;
  padding-vertical: 12px;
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
  line-height: 17px;
  color: #64748b;
`

const FeedbackText = styled.Text<{ $erro?: boolean }>`
  font-size: 13px;
  font-weight: 600;
  color: ${({ $erro }) => ($erro ? '#b91c1c' : '#047857')};
`

const BackupButton = styled(Pressable) <{
  $variant?: 'primary' | 'secondary'
  $disabled?: boolean
}>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-vertical: 13px;
  border-radius: 12px;
  border-width: 1px;
  opacity: ${({ $disabled }) => ($disabled ? 0.6 : 1)};
  background-color: ${({ $variant }) =>
    $variant === 'primary' ? '#0f172a' : '#f8fafc'};
  border-color: ${({ $variant }) =>
    $variant === 'primary' ? '#0f172a' : '#cbd5e1'};
`

const BackupButtonText = styled.Text<{ $variant?: 'primary' | 'secondary' }>`
  font-size: 14px;
  font-weight: 700;
  color: ${({ $variant }) => ($variant === 'primary' ? '#ffffff' : '#0f172a')};
`

const ActionsStack = styled.View`
  gap: 10px;
`

const PrimaryButton = styled(Pressable) <{ $disabled?: boolean }>`
  background-color: #0f172a;
  padding-vertical: 16px;
  border-radius: 14px;
  align-items: center;
  justify-content: center;
  opacity: ${({ $disabled }) => ($disabled ? 0.65 : 1)};
`

const PrimaryButtonText = styled.Text`
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
`

const SecondaryButton = styled(Pressable) <{ $disabled?: boolean }>`
  background-color: #ffffff;
  border-width: 1px;
  border-color: #cbd5e1;
  padding-vertical: 13px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  opacity: ${({ $disabled }) => ($disabled ? 0.65 : 1)};
`

const SecondaryButtonText = styled.Text`
  font-size: 14px;
  font-weight: 700;
  color: #334155;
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

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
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
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState('')
  const [rendaBase, setRendaBase] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [statusBackup, setStatusBackup] = useState('')
  const [horaLembrete, setHoraLembrete] = useState('09:00')
  const [erroHoraLembrete, setErroHoraLembrete] = useState('')
  const [mensagemHoraLembrete, setMensagemHoraLembrete] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [salvandoHoraLembrete, setSalvandoHoraLembrete] = useState(false)
  const [ativandoNotificacoes, setAtivandoNotificacoes] = useState(false)
  const [apagando, setApagando] = useState(false)
  const [processandoBackup, setProcessandoBackup] = useState(false)

  const ocupado =
    salvando ||
    salvandoHoraLembrete ||
    ativandoNotificacoes ||
    apagando ||
    processandoBackup
  const temUsuario = Boolean(usuarioAtual)
  const mostrarInputs = !temUsuario || editando

  const carregarUsuario = useCallback(async (ativoRef?: { current: boolean }) => {
    const [encontrado, horaSalva] = await Promise.all([
      dbApi.usuario.buscar(),
      dbApi.preferencias.obterHoraLembrete(),
    ])
    if (ativoRef && !ativoRef.current) return

    setHoraLembrete(horaSalva)

    if (!encontrado) {
      setUsuarioAtual(null)
      setEditando(false)
      setNome('')
      setRendaBase('')
      return
    }

    setUsuarioAtual(encontrado)
    setNome(encontrado.nome)
    setRendaBase(String(encontrado.renda_base))
  }, [])

  useFocusEffect(
    useCallback(() => {
      const ativoRef = { current: true }
      carregarUsuario(ativoRef)
      return () => {
        ativoRef.current = false
      }
    }, [carregarUsuario]),
  )

  function handleIniciarEdicao() {
    if (!usuarioAtual || ocupado) return
    setNome(usuarioAtual.nome)
    setRendaBase(String(usuarioAtual.renda_base))
    setNovaSenha('')
    setErro('')
    setMensagem('')
    setEditando(true)
  }

  function handleCancelarEdicao() {
    if (!usuarioAtual || ocupado) return
    setNome(usuarioAtual.nome)
    setRendaBase(String(usuarioAtual.renda_base))
    setNovaSenha('')
    setErro('')
    setEditando(false)
  }

  async function handleSalvar() {
    if (ocupado) return

    const nomeLimpo = nome.trim()
    const rendaNum = temUsuario
      ? parseValor(rendaBase)
      : rendaBase.trim()
        ? parseValor(rendaBase)
        : 0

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
    if (!temUsuario && novaSenha.trim().length < 4) {
      setErro('Crie uma senha com pelo menos 4 caracteres.')
      setMensagem('')
      return
    }

    setErro('')
    setMensagem('')
    setSalvando(true)

    try {
      const salvo = await dbApi.usuario.salvar({
        nome: nomeLimpo,
        rendaBase: rendaNum,
        senha: novaSenha.trim() || usuarioAtual?.senha || '',
      })

      setUsuarioAtual(salvo)
      setNome(salvo.nome)
      setRendaBase(String(salvo.renda_base))
      setNovaSenha('')
      setEditando(false)
      setMensagem(
        temUsuario
          ? 'Dados atualizados com sucesso.'
          : 'Cadastro concluído com sucesso.',
      )
    } catch {
      setErro(
        temUsuario
          ? 'Não foi possível atualizar os dados.'
          : 'Não foi possível concluir o cadastro.',
      )
    } finally {
      setSalvando(false)
    }
  }

  async function handleSalvarHoraLembrete() {
    if (ocupado) return

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(horaLembrete)) {
      setErroHoraLembrete('Informe um horário válido entre 00:00 e 23:59.')
      setMensagemHoraLembrete('')
      return
    }

    setErroHoraLembrete('')
    setMensagemHoraLembrete('')
    setSalvandoHoraLembrete(true)

    try {
      await dbApi.preferencias.definirHoraLembrete(horaLembrete)
    } catch (erroSalvar) {
      console.error('Não foi possível salvar o horário do lembrete.', erroSalvar)
      setErroHoraLembrete('Não foi possível salvar o horário.')
      setSalvandoHoraLembrete(false)
      return
    }

    try {
      const ativadas = await sincronizarLembretesPagamento()
      setMensagemHoraLembrete(
        ativadas
          ? 'Horário salvo e lembretes atualizados.'
          : 'Horário salvo. Ative as notificações para receber os lembretes.',
      )
    } catch (erroSincronizacao) {
      console.error('O horário foi salvo, mas os lembretes não foram atualizados.', erroSincronizacao)
      setErroHoraLembrete('Horário salvo, mas não foi possível atualizar os lembretes.')
    } finally {
      setSalvandoHoraLembrete(false)
    }
  }

  async function handleAtivarNotificacoes() {
    if (ocupado) return

    setErroHoraLembrete('')
    setMensagemHoraLembrete('')
    setAtivandoNotificacoes(true)

    try {
      const ativadas = await sincronizarLembretesPagamento(true)
      if (ativadas) {
        setMensagemHoraLembrete('Notificações ativadas e lembretes agendados.')
      } else {
        setErroHoraLembrete(
          Platform.OS === 'web'
            ? 'Os lembretes estão disponíveis no app para celular.'
            : 'Permissão não concedida. Ative as notificações do Prumo nas configurações do celular.',
        )
      }
    } catch (erroAtivacao) {
      console.error('Não foi possível ativar as notificações.', erroAtivacao)
      setErroHoraLembrete('Não foi possível ativar as notificações. Tente novamente.')
    } finally {
      setAtivandoNotificacoes(false)
    }
  }

  async function handleExportarBackup() {
    if (ocupado || !temUsuario) return
    setProcessandoBackup(true)
    setStatusBackup('')

    try {
      const nomeArquivo = await exportarBackupJson()
      setStatusBackup(`Backup exportado: ${nomeArquivo}`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao exportar backup.'
      setStatusBackup(msg)
    } finally {
      setProcessandoBackup(false)
    }
  }

  async function executarRestauracao() {
    if (ocupado) return
    setProcessandoBackup(true)
    setStatusBackup('')
    setErro('')
    setMensagem('')

    try {
      const restaurou = await importarBackupJson()
      if (restaurou) {
        await carregarUsuario()
        setNovaSenha('')
        setEditando(false)
        setStatusBackup('Backup restaurado com sucesso.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao restaurar backup.'
      setStatusBackup(msg)
    } finally {
      setProcessandoBackup(false)
    }
  }

  function handleConfirmarRestauracao() {
    if (ocupado) return

    if (!temUsuario) {
      executarRestauracao()
      return
    }

    Alert.alert(
      'Restaurar backup',
      'Isso substituirá o perfil, lançamentos e pagamentos mensais atuais pelos dados do arquivo selecionado. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: executarRestauracao,
        },
      ],
    )
  }

  async function executarExclusao() {
    if (ocupado || !temUsuario) return
    setApagando(true)
    setErro('')

    try {
      await apagarUsuarioDoBanco()
      setUsuarioAtual(null)
      setEditando(false)
      setNome('')
      setRendaBase('')
      setNovaSenha('')
      setMensagem('')
      setStatusBackup('')
      router.replace('/')
    } catch {
      setErro('Não foi possível apagar o usuário.')
    } finally {
      setApagando(false)
    }
  }

  function handleConfirmarExclusao() {
    if (!temUsuario) return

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
          <Title>{temUsuario ? 'Meu cadastro' : 'Seu perfil inicial'}</Title>

          <FormCard>
            {temUsuario ? (
              <CardHeaderRow>
                <SectionTitle>Dados do perfil</SectionTitle>
                {!editando ? (
                  <EditButton onPress={handleIniciarEdicao} disabled={ocupado}>
                    <Ionicons name="pencil-outline" size={14} color="#0f172a" />
                    <EditButtonText>Editar</EditButtonText>
                  </EditButton>
                ) : null}
              </CardHeaderRow>
            ) : null}

            {mostrarInputs ? (
              <>
                <FieldGroup>
                  <Label>{temUsuario ? 'Nome' : 'Como quer ser chamado'}</Label>
                  <StyledInput
                    value={nome}
                    onChangeText={setNome}
                    placeholder="Seu nome"
                    placeholderTextColor="#94a3b8"
                    editable={!ocupado}
                  />
                </FieldGroup>

                <FieldGroup>
                  <Label>
                    {temUsuario
                      ? 'Renda base mensal'
                      : 'Renda base do mês (opcional)'}
                  </Label>
                  <StyledInput
                    value={rendaBase}
                    onChangeText={setRendaBase}
                    placeholder="Ex: 3500"
                    placeholderTextColor="#94a3b8"
                    keyboardType="decimal-pad"
                    editable={!ocupado}
                  />
                  <HelperText>
                    Usada para calcular quanto sobra no mês e o potencial sem pontuais.
                  </HelperText>
                </FieldGroup>

                <FieldGroup>
                  <Label>{temUsuario ? 'Nova senha (opcional)' : 'Senha'}</Label>
                  <StyledInput
                    value={novaSenha}
                    onChangeText={setNovaSenha}
                    placeholder={
                      temUsuario
                        ? 'Deixe em branco para manter a atual'
                        : 'Mínimo de 4 caracteres'
                    }
                    placeholderTextColor="#94a3b8"
                    secureTextEntry
                    editable={!ocupado}
                  />
                </FieldGroup>
              </>
            ) : (
              <>
                <FieldGroup>
                  <Label>Nome</Label>
                  <InfoValue>{usuarioAtual?.nome}</InfoValue>
                </FieldGroup>

                <FieldGroup>
                  <Label>Renda base mensal</Label>
                  <InfoValue>
                    {formatarMoeda(Number(usuarioAtual?.renda_base ?? 0))}
                  </InfoValue>
                  <HelperText>
                    Usada para calcular quanto sobra no mês e o potencial sem pontuais.
                  </HelperText>
                </FieldGroup>

                <FieldGroup>
                  <Label>Senha</Label>
                  <InfoValue>••••</InfoValue>
                </FieldGroup>
              </>
            )}

            {erro ? <FeedbackText $erro>{erro}</FeedbackText> : null}
            {mensagem ? <FeedbackText>{mensagem}</FeedbackText> : null}

            {mostrarInputs ? (
              <ActionsStack>
                <PrimaryButton
                  onPress={handleSalvar}
                  disabled={ocupado}
                  $disabled={ocupado}
                >
                  <PrimaryButtonText>
                    {salvando
                      ? 'Salvando...'
                      : temUsuario
                        ? 'Salvar alterações'
                        : 'Concluir cadastro'}
                  </PrimaryButtonText>
                </PrimaryButton>

                {temUsuario && editando ? (
                  <SecondaryButton
                    onPress={handleCancelarEdicao}
                    disabled={ocupado}
                    $disabled={ocupado}
                  >
                    <SecondaryButtonText>Cancelar</SecondaryButtonText>
                  </SecondaryButton>
                ) : null}
              </ActionsStack>
            ) : null}
          </FormCard>

          <FormCard>
            <SectionTitle>Horário dos lembretes</SectionTitle>
            <HelperText>
              Escolha a hora dos avisos. Ela será usada em todos os lançamentos.
            </HelperText>
            <FieldGroup>
              <Label>Horário (24 horas)</Label>
              <StyledInput
                value={horaLembrete}
                onChangeText={(valor) => {
                  setHoraLembrete(valor)
                  setErroHoraLembrete('')
                  setMensagemHoraLembrete('')
                }}
                placeholder="09:00"
                placeholderTextColor="#94a3b8"
                maxLength={5}
                editable={!ocupado}
              />
            </FieldGroup>
            <SecondaryButton
              onPress={handleAtivarNotificacoes}
              disabled={ocupado}
              $disabled={ocupado}
            >
              <SecondaryButtonText>
                {ativandoNotificacoes ? 'Solicitando permissão...' : 'Ativar notificações'}
              </SecondaryButtonText>
            </SecondaryButton>
            {erroHoraLembrete ? (
              <FeedbackText $erro>{erroHoraLembrete}</FeedbackText>
            ) : null}
            {mensagemHoraLembrete ? (
              <FeedbackText>{mensagemHoraLembrete}</FeedbackText>
            ) : null}
            <PrimaryButton
              onPress={handleSalvarHoraLembrete}
              disabled={ocupado}
              $disabled={ocupado}
            >
              <PrimaryButtonText>
                {salvandoHoraLembrete ? 'Salvando...' : 'Salvar horário'}
              </PrimaryButtonText>
            </PrimaryButton>
          </FormCard>

          <FormCard>
            <SectionTitle>Backup local</SectionTitle>
            <HelperText>
              {temUsuario
                ? 'Salve um arquivo .json com seu perfil, lançamentos e pagamentos mensais, ou restaure um arquivo salvo na memória.'
                : 'Se já tiver um backup salvo no aparelho, restaure para continuar a partir dele.'}
            </HelperText>

            {temUsuario ? (
              <BackupButton
                $variant="primary"
                $disabled={ocupado}
                disabled={ocupado}
                onPress={handleExportarBackup}
              >
                <Ionicons name="download-outline" size={18} color="#ffffff" />
                <BackupButtonText $variant="primary">
                  {processandoBackup ? 'Processando...' : 'Exportar backup'}
                </BackupButtonText>
              </BackupButton>
            ) : null}

            <BackupButton
              $variant="secondary"
              $disabled={ocupado}
              disabled={ocupado}
              onPress={handleConfirmarRestauracao}
            >
              <Ionicons name="folder-open-outline" size={18} color="#0f172a" />
              <BackupButtonText $variant="secondary">
                {temUsuario ? 'Importar e restaurar' : 'Restaurar backup'}
              </BackupButtonText>
            </BackupButton>

            {statusBackup ? <HelperText>{statusBackup}</HelperText> : null}
          </FormCard>

          {temUsuario ? (
            <DangerCard>
              <DangerTitle>Zona de exclusão</DangerTitle>
              <HelperText>
                Apaga o usuário cadastrado e limpa os dados locais do app.
              </HelperText>
              <DangerButton onPress={handleConfirmarExclusao} disabled={ocupado}>
                <Ionicons name="trash-outline" size={18} color="#b91c1c" />
                <DangerButtonText>
                  {apagando ? 'Apagando...' : 'Apagar usuário'}
                </DangerButtonText>
              </DangerButton>
            </DangerCard>
          ) : null}
        </TopSection>
      </Content>
    </Screen>
  )
}