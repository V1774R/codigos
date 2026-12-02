import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Modal, Platform, Pressable, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import styled from 'styled-components/native'
import { dbApi } from '../../database/queries'
import { sincronizarLembretesPagamento } from '../../services/notifications'
import { AvisoCadastroObrigatorio } from '@/components/AvisoCadastroObrigatorio'
import { useFocusEffect } from 'expo-router'

type TipoDespesa = 'fixa' | 'eventual'

const CATEGORIAS_SELECT = [
    'Alimentação',
    'Educação',
    'Financiamento',
    'Moradia',
    'Lazer',
    'Transporte',
    'Saúde',
    'Outro',
]

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const DIAS_1_A_31 = Array.from({ length: 31 }, (_, i) => i + 1)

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
  gap: 16px;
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

const HelperText = styled.Text`
  font-size: 12px;
  line-height: 17px;
  color: #64748b;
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

const PickerTrigger = styled(Pressable)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #cbd5e1;
  border-radius: 12px;
  padding-horizontal: 12px;
  padding-vertical: 12px;
`

const PickerTriggerText = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
`

const ChipsRow = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px;
`

const Chip = styled(Pressable) <{ $ativo: boolean }>`
  padding-horizontal: 12px;
  padding-vertical: 8px;
  border-radius: 999px;
  border-width: 1px;
  background-color: ${({ $ativo }) => ($ativo ? '#0f172a' : '#f8fafc')};
  border-color: ${({ $ativo }) => ($ativo ? '#0f172a' : '#cbd5e1')};
`

const ChipText = styled.Text<{ $ativo: boolean }>`
  font-size: 13px;
  font-weight: 600;
  color: ${({ $ativo }) => ($ativo ? '#ffffff' : '#334155')};
`

const ErrorText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: #b91c1c;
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

const NavBtn = styled(Pressable)`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background-color: #f1f5f9;
  align-items: center;
  justify-content: center;
`

const WeekHeader = styled.View`
  flex-direction: row;
`

const WeekDayText = styled.Text`
  flex: 1;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
`

const CalendarGrid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
`

const DayCellWrapper = styled.View`
  width: 14.2857%;
  padding: 2px;
`

const DayCell = styled(Pressable) <{ $selecionado?: boolean; $vazio?: boolean }>`
  height: 38px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  background-color: ${({ $selecionado, $vazio }) =>
        $vazio ? 'transparent' : $selecionado ? '#0f172a' : '#f8fafc'};
`

const DayCellText = styled.Text<{ $selecionado?: boolean }>`
  font-size: 14px;
  font-weight: 700;
  color: ${({ $selecionado }) => ($selecionado ? '#ffffff' : '#0f172a')};
`

const Grid31 = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
`

const NumCellWrapper = styled.View`
  width: 14.2857%;
  padding: 3px;
`

const NumCell = styled(Pressable) <{ $selecionado: boolean }>`
  height: 40px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  border-width: 1px;
  background-color: ${({ $selecionado }) => ($selecionado ? '#0f172a' : '#f8fafc')};
  border-color: ${({ $selecionado }) => ($selecionado ? '#0f172a' : '#cbd5e1')};
`

const NumCellText = styled.Text<{ $selecionado: boolean }>`
  font-size: 14px;
  font-weight: 700;
  color: ${({ $selecionado }) => ($selecionado ? '#ffffff' : '#0f172a')};
`

function formatarCentavos(centavos: number): string {
    return (centavos / 100).toFixed(2)
}

function handleChangeCentavos(texto: string, setCentavos: (v: number) => void) {
    const apenasDigitos = texto.replace(/\D/g, '').slice(0, 11)
    setCentavos(Number(apenasDigitos || '0'))
}

function formatarDataISO(ano: number, mes1a12: number, dia: number): string {
    const mm = String(mes1a12).padStart(2, '0')
    const dd = String(dia).padStart(2, '0')
    return `${ano}-${mm}-${dd}`
}

function formatarDataBR(iso: string): string {
    const partes = iso.split('-')
    if (partes.length !== 3) return iso
    return `${partes[2]}/${partes[1]}/${partes[0]}`
}

function dataHojeISO(): string {
    const hoje = new Date()
    return formatarDataISO(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate())
}

export default function NovoLancamentoScreen() {
    const hojeInicial = new Date()
    const dataInicialPadrao = dataHojeISO()

    const [titulo, setTitulo] = useState('')
    const [centavos, setCentavos] = useState(0)
    const [categoriaSelecionada, setCategoriaSelecionada] = useState('Alimentação')
    const [categoriaPersonalizada, setCategoriaPersonalizada] = useState('')
    const [diaVencimento, setDiaVencimento] = useState(5)
    const [dataInicio, setDataInicio] = useState(dataInicialPadrao)
    const [tipoDespesa, setTipoDespesa] = useState<TipoDespesa>('fixa')
    const [erro, setErro] = useState('')
    const [salvando, setSalvando] = useState(false)

    const [modalDiaAberto, setModalDiaAberto] = useState(false)
    const [modalCalendarioAberto, setModalCalendarioAberto] = useState(false)
    const [anoCalendario, setAnoCalendario] = useState(hojeInicial.getFullYear())
    const [mesCalendario, setMesCalendario] = useState(hojeInicial.getMonth() + 1)
    const [temUser, setTemUser] = useState<boolean>(false)

    const categoriasOrdenadas = useMemo(
        () => [...CATEGORIAS_SELECT].sort((a, b) => a.localeCompare(b)),
        []
    )

    const tituloMesAno = useMemo(() => {
        const data = new Date(anoCalendario, mesCalendario - 1, 1)
        return data.toLocaleDateString('pt-BR', {
            month: 'long',
            year: 'numeric',
        })
    }, [anoCalendario, mesCalendario])

    const celulasCalendario = useMemo(() => {
        const primeiroDiaSemana = new Date(anoCalendario, mesCalendario - 1, 1).getDay()
        const totalDiasNoMes = new Date(anoCalendario, mesCalendario, 0).getDate()

        const itens: (number | null)[] = []
        for (let i = 0; i < primeiroDiaSemana; i++) {
            itens.push(null)
        }
        for (let dia = 1; dia <= totalDiasNoMes; dia++) {
            itens.push(dia)
        }
        while (itens.length % 7 !== 0) {
            itens.push(null)
        }
        return itens
    }, [anoCalendario, mesCalendario])

    function abrirCalendario() {
        const hoje = new Date()
        const hojeISO = formatarDataISO(
            hoje.getFullYear(),
            hoje.getMonth() + 1,
            hoje.getDate()
        )
        setDataInicio(hojeISO)
        setAnoCalendario(hoje.getFullYear())
        setMesCalendario(hoje.getMonth() + 1)
        setModalCalendarioAberto(true)
    }

    function mudarMesCalendario(delta: number) {
        let novoMes = mesCalendario + delta
        let novoAno = anoCalendario

        if (novoMes < 1) {
            novoMes = 12
            novoAno -= 1
        } else if (novoMes > 12) {
            novoMes = 1
            novoAno += 1
        }

        setMesCalendario(novoMes)
        setAnoCalendario(novoAno)
    }

    function selecionarDiaCalendario(dia: number) {
        const iso = formatarDataISO(anoCalendario, mesCalendario, dia)
        setDataInicio(iso)
        setModalCalendarioAberto(false)
    }

    function limparFormulario() {
        setTitulo('')
        setCentavos(0)
        setTipoDespesa('fixa')
        setDiaVencimento(5)
        setDataInicio(dataHojeISO())
        setCategoriaPersonalizada('')
        setCategoriaSelecionada('Alimentação')
        setErro('')
        setSalvando(false)
    }

    async function handleSalvar() {
        if (salvando) return

        const tituloLimpo = titulo.trim()
        const valorNum = centavos / 100
        const categoriaFinal =
            categoriaSelecionada === 'Outro'
                ? categoriaPersonalizada.trim()
                : categoriaSelecionada

        if (!tituloLimpo) {
            setErro('Informe a descrição da despesa.')
            return
        }
        if (centavos <= 0 || !Number.isFinite(valorNum)) {
            setErro('Informe um valor maior que zero.')
            return
        }
        if (!categoriaFinal) {
            setErro('Escolha uma categoria ou descreva em Outro.')
            return
        }

        setErro('')
        setSalvando(true)

        try {
            await dbApi.lancamentos.criar({
                tipo: 'despesa',
                titulo: tituloLimpo,
                valor: valorNum,
                categoria: categoriaFinal,
                diaVencimento,
                dataInicio,
                recorrente: tipoDespesa === 'fixa',
            })
        } catch {
            setErro('Não foi possível salvar a despesa.')
            setSalvando(false)
            return
        }

        try {
            const lembretesAtivados = await sincronizarLembretesPagamento(true)
            if (lembretesAtivados) {
                Alert.alert(
                    'Despesa salva',
                    'Os lembretes de vencimento foram agendados.',
                )
            } else {
                Alert.alert(
                    'Despesa salva',
                    Platform.OS === 'web'
                        ? 'Os lembretes estão disponíveis no app para celular.'
                        : 'Ative as notificações do Prumo nas configurações do celular.',
                )
            }
        } catch (erroNotificacao) {
            console.error('A despesa foi salva, mas o lembrete não pôde ser agendado.', erroNotificacao)
            Alert.alert(
                'Despesa salva',
                'Não foi possível agendar o lembrete. Verifique as permissões de notificação.',
            )
        } finally {
            limparFormulario()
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
                        <FormCard>
                            <FieldGroup>
                                <Label>Frequência da despesa</Label>
                                <ChipsRow>
                                    <Chip
                                        $ativo={tipoDespesa === 'fixa'}
                                        onPress={() => setTipoDespesa('fixa')}
                                    >
                                        <ChipText $ativo={tipoDespesa === 'fixa'}>
                                            Despesa fixa
                                        </ChipText>
                                    </Chip>
                                    <Chip
                                        $ativo={tipoDespesa === 'eventual'}
                                        onPress={() => setTipoDespesa('eventual')}
                                    >
                                        <ChipText $ativo={tipoDespesa === 'eventual'}>
                                            Despesa eventual
                                        </ChipText>
                                    </Chip>
                                </ChipsRow>
                                <HelperText>
                                    {tipoDespesa === 'fixa'
                                        ? 'Repete todos os meses a partir da data inicial até você excluir.'
                                        : 'Aparece apenas no mês da data inicial selecionada.'}
                                </HelperText>
                            </FieldGroup>

                            <FieldGroup>
                                <Label>Descrição</Label>
                                <StyledInput
                                    value={titulo}
                                    onChangeText={setTitulo}
                                    placeholder="Ex: Compras"
                                    placeholderTextColor="#94a3b8"
                                />
                            </FieldGroup>

                            <FieldGroup>
                                <Label>Valor</Label>
                                <StyledInput
                                    value={centavos === 0 ? '' : formatarCentavos(centavos)}
                                    onChangeText={(texto) => handleChangeCentavos(texto, setCentavos)}
                                    placeholder="Ex: 500.00"
                                    placeholderTextColor="#94a3b8"
                                    keyboardType="number-pad"
                                />
                            </FieldGroup>

                            <FieldGroup>
                                <Label>Categoria</Label>
                                <ChipsRow>
                                    {categoriasOrdenadas.map((cat) => (
                                        <Chip
                                            key={cat}
                                            $ativo={categoriaSelecionada === cat}
                                            onPress={() => setCategoriaSelecionada(cat)}
                                        >
                                            <ChipText $ativo={categoriaSelecionada === cat}>
                                                {cat}
                                            </ChipText>
                                        </Chip>
                                    ))}
                                </ChipsRow>

                                {categoriaSelecionada === 'Outro' ? (
                                    <StyledInput
                                        value={categoriaPersonalizada}
                                        onChangeText={setCategoriaPersonalizada}
                                        placeholder="Descreva a categoria..."
                                        placeholderTextColor="#94a3b8"
                                    />
                                ) : null}
                            </FieldGroup>

                            <FieldGroup>
                                <Label>Dia do vencimento</Label>
                                <PickerTrigger onPress={() => setModalDiaAberto(true)}>
                                    <PickerTriggerText>Dia {diaVencimento}</PickerTriggerText>
                                    <Ionicons name="keypad-outline" size={18} color="#475569" />
                                </PickerTrigger>
                            </FieldGroup>

                            <FieldGroup>
                                <Label>Data inicial</Label>
                                <PickerTrigger onPress={abrirCalendario}>
                                    <PickerTriggerText>{formatarDataBR(dataInicio)}</PickerTriggerText>
                                    <Ionicons name="calendar-outline" size={18} color="#475569" />
                                </PickerTrigger>
                            </FieldGroup>

                            {erro ? <ErrorText>{erro}</ErrorText> : null}
                        </FormCard>
                    </TopSection>

                    <PrimaryButton onPress={handleSalvar} disabled={salvando}>
                        <PrimaryButtonText>
                            {salvando ? 'Salvando...' : 'Salvar despesa'}
                        </PrimaryButtonText>
                    </PrimaryButton>
                </Content>

                <Modal
                    visible={modalDiaAberto}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setModalDiaAberto(false)}
                >
                    <ModalBackdrop onPress={() => setModalDiaAberto(false)}>
                        <ModalCard onPress={(e) => e.stopPropagation()}>
                            <ModalHeader>
                                <ModalTitle>Escolha o dia (1 a 31)</ModalTitle>
                                <NavBtn onPress={() => setModalDiaAberto(false)}>
                                    <Ionicons name="close" size={18} color="#0f172a" />
                                </NavBtn>
                            </ModalHeader>

                            <Grid31>
                                {DIAS_1_A_31.map((dia) => {
                                    const selecionado = dia === diaVencimento
                                    return (
                                        <NumCellWrapper key={dia}>
                                            <NumCell
                                                $selecionado={selecionado}
                                                onPress={() => {
                                                    setDiaVencimento(dia)
                                                    setModalDiaAberto(false)
                                                }}
                                            >
                                                <NumCellText $selecionado={selecionado}>{dia}</NumCellText>
                                            </NumCell>
                                        </NumCellWrapper>
                                    )
                                })}
                            </Grid31>
                        </ModalCard>
                    </ModalBackdrop>
                </Modal>

                <Modal
                    visible={modalCalendarioAberto}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setModalCalendarioAberto(false)}
                >
                    <ModalBackdrop onPress={() => setModalCalendarioAberto(false)}>
                        <ModalCard onPress={(e) => e.stopPropagation()}>
                            <ModalHeader>
                                <NavBtn onPress={() => mudarMesCalendario(-1)}>
                                    <Ionicons name="chevron-back" size={18} color="#0f172a" />
                                </NavBtn>
                                <ModalTitle>{tituloMesAno}</ModalTitle>
                                <NavBtn onPress={() => mudarMesCalendario(1)}>
                                    <Ionicons name="chevron-forward" size={18} color="#0f172a" />
                                </NavBtn>
                            </ModalHeader>

                            <WeekHeader>
                                {DIAS_SEMANA.map((letra, idx) => (
                                    <WeekDayText key={`${letra}-${idx}`}>{letra}</WeekDayText>
                                ))}
                            </WeekHeader>

                            <CalendarGrid>
                                {celulasCalendario.map((dia, index) => {
                                    if (!dia) {
                                        return (
                                            <DayCellWrapper key={`empty-${index}`}>
                                                <DayCell $vazio disabled />
                                            </DayCellWrapper>
                                        )
                                    }

                                    const isoAtual = formatarDataISO(anoCalendario, mesCalendario, dia)
                                    const selecionado = isoAtual === dataInicio

                                    return (
                                        <DayCellWrapper key={isoAtual}>
                                            <DayCell
                                                $selecionado={selecionado}
                                                onPress={() => selecionarDiaCalendario(dia)}
                                            >
                                                <DayCellText $selecionado={selecionado}>{dia}</DayCellText>
                                            </DayCell>
                                        </DayCellWrapper>
                                    )
                                })}
                            </CalendarGrid>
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