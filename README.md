# Prumo App

Aplicativo mobile minimalista de controle financeiro pessoal focado em clareza mensal, leitura rápida e funcionamento offline com SQLite local.

## Funcionalidades

- **Visão geral do mês:** navegação entre competências (`YYYY-MM`), cálculo de sobra prevista, potencial de sobra sem despesas pontuais, totais de fixas e pontuais e resumo por categoria.
- **Detalhes item por item:** listagem das despesas do mês com categoria, dia de vencimento, tipo (`Fixa` ou `Pontual`), alternância de status (`Pago` / `Em aberto`) e desativação/remoção de lançamentos.
- **Novo lançamento:** cadastro de despesas recorrentes ou pontuais com seleção de data/dia de vencimento e categoria.
- **Cadastro e perfil:** criação inicial de usuário (nome, renda base e senha) e edição ou exclusão dos dados locais no banco.
- **Cabeçalho global e abas:** navegação com `expo-router`, cabeçalho compartilhado entre telas e rotas ocultas na barra de abas quando acessadas via navegação direta.

## Stack

- **Framework:** [Expo](https://expo.dev/) + [Expo Router](https://docs.expo.dev/router/introduction/)
- **UI:** React Native, TypeScript, `styled-components/native` e `@expo/vector-icons`
- **Banco de dados local:** `expo-sqlite`

## Estrutura do projeto

```text
src/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   └── detalhes-mes.tsx
│   ├── _layout.tsx
│   ├── cadastro.tsx
│   ├── novo-lancamento.tsx
│   └── perfil.tsx
├── components/
│   └── Cabecalho.tsx
└── database/
    ├── db.ts
    └── queries.ts