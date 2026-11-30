import { Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import styled from 'styled-components/native'
import type { LancamentoDoMes } from '../database/queries'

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
  gap: 8px;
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

const IconActionButton = styled(Pressable)`
  padding-vertical: 10px;
  padding-horizontal: 12px;
  border-radius: 10px;
  background-color: #f8fafc;
  border-width: 1px;
  border-color: #cbd5e1;
  align-items: center;
  justify-content: center;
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

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

interface LancamentoItemCardProps {
  item: LancamentoDoMes
  onAlternarPago: (item: LancamentoDoMes) => void
  onEditar: (item: LancamentoDoMes) => void
  onRemover: (item: LancamentoDoMes) => void
}

export function LancamentoItemCard({
  item,
  onAlternarPago,
  onEditar,
  onRemover,
}: LancamentoItemCardProps) {
  return (
    <ItemCard>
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
        <StatusButton $pago={item.pago} onPress={() => onAlternarPago(item)}>
          <Ionicons
            name={item.pago ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={item.pago ? '#047857' : '#334155'}
          />
          <StatusButtonText $pago={item.pago}>
            {item.pago ? 'Pago' : 'Marcar como pago'}
          </StatusButtonText>
        </StatusButton>

        <IconActionButton onPress={() => onEditar(item)}>
          <Ionicons name="pencil-outline" size={16} color="#0f172a" />
        </IconActionButton>

        <DeleteButton onPress={() => onRemover(item)}>
          <Ionicons name="trash-outline" size={16} color="#b91c1c" />
        </DeleteButton>
      </ItemActions>
    </ItemCard>
  )
}