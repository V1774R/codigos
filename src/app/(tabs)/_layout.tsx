import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Resumo',
          tabBarIcon: ({ color, size, focused }) => {
            const iconColor = typeof color === 'string' ? color : '#000000'

            return (
              <Ionicons
                name={focused ? 'wallet' : 'wallet-outline'}
                size={size}
                color={iconColor}
              />
            )
          },
        }}
      />
      {/* <Tabs.Screen
        name="cadastro"
        options={{
          title: 'Cadastro',
          tabBarIcon: ({ color, size, focused }) => {
            const iconColor = typeof color === 'string' ? color : '#000000'

            return (
              <Ionicons
                name={focused ? 'wallet' : 'wallet-outline'}
                size={size}
                color={iconColor}
              />
            )
          },
        }}
      /> */}

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarItemStyle: { display: 'none' },
          tabBarIcon: ({ color, size, focused }) => {
            const iconColor = typeof color === 'string' ? color : '#000000'
            return (
              <Ionicons name="person-outline" size={size} color={iconColor} />
            )
          },
        }}

      />
      <Tabs.Screen
        name="detalhes-mes"
        options={{
          title: 'Detalhes',
          tabBarIcon: ({ color, size, focused }) => {
            const iconColor = typeof color === 'string' ? color : '#000000'
            return (
              <Ionicons name="list-outline" size={size} color={iconColor} />
            )
          },
        }}

      />
      <Tabs.Screen
        name="novo-lancamento"
        options={{
          title: 'Adicionar item',
          tabBarIcon: ({ color, size, focused }) => {
            const iconColor = typeof color === 'string' ? color : '#000000'
            return (
              <Ionicons name="add-circle" size={size} color={iconColor} />
            )
          },
        }}
      />
    </Tabs>
  )
}