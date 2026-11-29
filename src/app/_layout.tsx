
import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { Stack } from 'expo-router'
import { Cabecalho } from '../components/Cabecalho'
import { initDatabase } from '../database/db'

export default function RootLayout() {
  const [bancoPronto, setBancoPronto] = useState(false)
  const [erroBanco, setErroBanco] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true

    initDatabase()
      .then(() => {
        if (ativo) setBancoPronto(true)
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setErroBanco(
            erro instanceof Error ? erro.message : String(erro),
          )
        }
      })

    return () => {
      ativo = false
    }
  }, [])

  if (erroBanco) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: 24,
          backgroundColor: '#f4f6f8',
        }}
      >
        <Text style={{ color: '#b91c1c', fontWeight: '700' }}>
          Não foi possível preparar o banco de dados.
        </Text>
        <Text style={{ color: '#475569', marginTop: 8 }}>{erroBanco}</Text>
      </View>
    )
  }

  if (!bancoPronto) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          backgroundColor: '#f4f6f8',
        }}
      >
        <ActivityIndicator color="#0f172a" />
        <Text style={{ color: '#475569' }}>Preparando banco de dados...</Text>
      </View>
    )
  }

  return (
    <Stack screenOptions={{ header: (props) => <Cabecalho {...props} /> }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  )
}

