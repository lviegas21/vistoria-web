# Checkpoint Admin

## Sistema de Gerenciamento para Vistorias

Checkpoint Admin é um painel administrativo completo para gerenciar vistorias criadas através do aplicativo móvel Checkpoint. Desenvolvido com Vue 3, Vuetify e Firebase, oferece uma interface intuitiva para administradores visualizarem, analisarem e gerenciarem todas as vistorias realizadas em campo.

## Características

- **Dashboard Analítico**: Métricas e gráficos para acompanhamento de vistorias
- **Gerenciamento Completo de Vistorias**: Visualização, edição e aprovação de vistorias
- **Formulários Personalizáveis**: Criação e edição de modelos de vistoria
- **Controle de Usuários**: Diferentes níveis de acesso (admin-dev, admin-sys, user-app)
- **Exportação de Relatórios**: Geração de relatórios detalhados em PDF
- **Integração com App Móvel**: Sincronização com aplicativo usado em campo
- **Interface Responsiva**: Design moderno adaptável a diferentes dispositivos

## Requisitos

- Node.js 16+
- NPM ou Yarn
- Projeto Firebase configurado

## Configuração

1. Clone o repositório
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Configure as credenciais do Firebase em `src/firebase/config.js`
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## Estrutura de Usuários

- **admin-dev**: Acesso total ao sistema, pode criar admin-sys
- **admin-sys**: Pode gerenciar vistorias e criar user-app
- **user-app**: Acesso apenas ao aplicativo móvel

## Scripts Disponíveis

- `npm run dev`: Inicia o servidor de desenvolvimento
- `npm run build`: Gera a build de produção
- `npm run preview`: Visualiza a build de produção localmente

## Tecnologias Utilizadas

- Vue 3 com Composition API
- Vuetify 3 para UI
- Firebase (Auth e Firestore)
- Vite como bundler
- Chart.js para gráficos
- jsPDF para geração de PDFs
