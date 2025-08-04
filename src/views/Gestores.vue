<template>
  <v-container>
    <v-row class="mb-2">
      <v-col cols="12" md="6">
        <div class="d-flex align-center">
          <v-icon icon="mdi-account-tie" size="x-large" color="primary" class="mr-3"></v-icon>
          <h1 class="text-h4 font-weight-medium mb-0">Gestores Responsáveis</h1>
        </div>
        <p class="text-body-1 text-medium-emphasis mt-2 mb-0">
          Gerencie os gestores responsáveis pelas vistorias no aplicativo
        </p>
      </v-col>
      <v-col cols="12" md="6" class="d-flex justify-end align-center">
        <v-btn 
          color="primary" 
          prepend-icon="mdi-plus" 
          @click="abrirDialogGestor()"
          size="large"
          variant="elevated"
          class="px-6"
          rounded="pill"
        >
          Novo Gestor
        </v-btn>
      </v-col>
    </v-row>
    
    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="busca"
          label="Buscar gestor"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          @update:model-value="filtrarGestores"
        ></v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-select
          v-model="filtroStatus"
          :items="opcoesStatus"
          label="Status"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          @update:model-value="filtrarGestores"
        ></v-select>
      </v-col>
      <v-col cols="12" md="5" class="d-flex align-center justify-end">
        <v-chip
          class="mr-2"
          color="primary"
          variant="outlined"
        >
          <v-icon start icon="mdi-account-multiple"></v-icon>
          Total: {{ gestoresStore.gestores.length }}
        </v-chip>
        <v-chip
          class="mr-2"
          color="success"
          variant="outlined"
        >
          <v-icon start icon="mdi-check-circle"></v-icon>
          Ativos: {{ gestoresStore.gestoresAtivos.length }}
        </v-chip>
      </v-col>
    </v-row>
    
    <v-divider class="mb-6"></v-divider>

    <!-- Lista de gestores -->
    <div class="mb-6" style="width: 100%;">
      <v-card variant="flat" class="rounded-lg">
        <v-card-text class="pa-0">
          <div v-if="gestoresStore.carregando" class="pa-4">
            <v-skeleton-loader type="table"></v-skeleton-loader>
          </div>
          
          <v-alert v-else-if="!gestoresStore.carregando && gestoresStore.gestores.length === 0" type="info" variant="tonal" class="ma-4">
            <div class="d-flex align-center">
              <v-icon icon="mdi-information-outline" class="mr-2"></v-icon>
              <span>Nenhum gestor encontrado. Clique em "Novo Gestor" para começar.</span>
            </div>
          </v-alert>

          <v-data-table
            v-else
            :headers="headers"
            :items="gestoresStore.gestoresOrdenados"
            :items-per-page="10"
            class="elevation-0"
          >
            <template v-slot:item.ativo="{ item }">
              <v-chip 
                :color="item.ativo ? 'success' : 'error'" 
                size="small" 
                variant="tonal"
                class="font-weight-medium"
              >
                {{ item.ativo ? 'Ativo' : 'Inativo' }}
              </v-chip>
            </template>
            
            <template v-slot:item.actions="{ item }">
              <div class="d-flex">
                <v-btn icon variant="text" color="primary" @click="editarGestor(item)" class="mr-1">
                  <v-icon>mdi-pencil</v-icon>
                  <v-tooltip activator="parent" location="top">Editar</v-tooltip>
                </v-btn>
                <v-btn icon variant="text" color="error" @click="confirmarRemoverGestor(item)">
                  <v-icon>mdi-delete</v-icon>
                  <v-tooltip activator="parent" location="top">Remover</v-tooltip>
                </v-btn>
              </div>
            </template>
          </v-data-table>
        </v-card-text>
      </v-card>
    </div>

    <!-- Dialog Gestor -->
    <v-dialog v-model="dialogGestor" max-width="500px" persistent>
      <v-card class="rounded-lg">
        <v-toolbar density="compact" :color="gestorEmEdicao.id ? 'primary' : 'success'" dark>
          <v-icon class="mr-2">{{ gestorEmEdicao.id ? 'mdi-account-edit' : 'mdi-account-plus' }}</v-icon>
          <v-toolbar-title>
            {{ gestorEmEdicao.id ? 'Editar Gestor' : 'Novo Gestor' }}
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon @click="dialogGestor = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        
        <v-card-text class="pt-6">
          <v-form @submit.prevent="salvarGestor" ref="formGestor">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="gestorEmEdicao.nome"
                    label="Nome do Gestor"
                    placeholder="Ex: João Silva"
                    variant="outlined"
                    required
                    autofocus
                    :rules="[v => !!v || 'Nome é obrigatório']"
                    prepend-inner-icon="mdi-account"
                  ></v-text-field>
                </v-col>
                <v-col cols="12" class="d-flex align-center">
                  <v-icon color="success" class="mr-3">mdi-check-circle</v-icon>
                  <v-switch
                    v-model="gestorEmEdicao.ativo"
                    label="Gestor Ativo"
                    color="success"
                    hide-details
                    class="mt-0"
                  >
                    <template v-slot:label>
                      <div>
                        <span class="font-weight-medium">Gestor Ativo</span>
                        <div class="text-caption text-medium-emphasis">
                          Gestores inativos não aparecerão no aplicativo móvel
                        </div>
                      </div>
                    </template>
                  </v-switch>
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        
        <v-card-actions class="pb-6 px-6">
          <v-spacer></v-spacer>
          <v-btn 
            variant="outlined" 
            @click="dialogGestor = false"
            class="mr-2"
          >
            Cancelar
          </v-btn>
          <v-btn 
            color="primary" 
            variant="elevated" 
            @click="salvarGestor"
            :loading="gestoresStore.carregando"
            :disabled="!gestorEmEdicao.nome"
          >
            Salvar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Dialog Confirmar Remoção -->
    <v-dialog v-model="dialogConfirmarRemocao" max-width="400px" persistent>
      <v-card class="rounded-lg">
        <v-card-title class="text-h5 pa-4 bg-error text-white">
          <v-icon icon="mdi-alert-circle" class="mr-2"></v-icon>
          Confirmar Remoção
        </v-card-title>
        <v-card-text class="pt-5 pb-4">
          <p class="mb-2">Tem certeza que deseja remover o gestor:</p>
          <div class="d-flex align-center pa-3 bg-error-lighten-5 rounded-lg mb-3">
            <v-avatar color="error" class="mr-3">
              <v-icon icon="mdi-account-remove" color="white"></v-icon>
            </v-avatar>
            <div>
              <div class="text-h6 font-weight-medium">{{ gestorRemovendo?.nome }}</div>
              <div class="text-caption text-medium-emphasis">
                {{ gestorRemovendo?.ativo ? 'Gestor Ativo' : 'Gestor Inativo' }}
              </div>
            </div>
          </div>
          <p class="text-body-2 text-medium-emphasis mb-0">
            Esta ação não pode ser desfeita e pode afetar vistorias associadas a este gestor.
          </p>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-spacer></v-spacer>
          <v-btn variant="outlined" @click="dialogConfirmarRemocao = false" class="mr-2">Cancelar</v-btn>
          <v-btn color="error" variant="elevated" @click="removerGestor" :loading="gestoresStore.carregando">
            <v-icon icon="mdi-delete" class="mr-1"></v-icon>
            Remover
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar 
      v-model="snackbar" 
      :color="snackbarColor" 
      :timeout="snackbarTimeout"
      location="top"
      class="rounded-lg"
    >
      <div class="d-flex align-center">
        <v-icon 
          :icon="snackbarColor === 'success' ? 'mdi-check-circle' : 'mdi-alert-circle'" 
          class="mr-2"
        ></v-icon>
        <span>{{ snackbarText }}</span>
      </div>
      <template v-slot:actions>
        <v-btn variant="text" @click="snackbar = false">Fechar</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useGestoresStore } from '@/stores/gestores'

const gestoresStore = useGestoresStore()

// Estado
const dialogGestor = ref(false)
const dialogConfirmarRemocao = ref(false)
const gestorEmEdicao = ref({
  id: null,
  nome: '',
  ativo: true
})
const gestorRemovendo = ref(null)
const mensagemConfirmacao = ref('')
const snackbar = ref(false)
const snackbarText = ref('')
const snackbarColor = ref('success')
const snackbarTimeout = ref(3000)
const formGestor = ref(null)

// Headers para a tabela de dados
const headers = [
  { title: 'Nome', key: 'nome', sortable: true },
  { title: 'Status', key: 'ativo', sortable: true },
  { title: 'Ações', key: 'actions', sortable: false, align: 'end' }
]

// Carregar dados
onMounted(async () => {
  await gestoresStore.carregarGestores()
})

// Funções
function abrirDialogGestor(gestor = null) {
  if (gestor) {
    gestorEmEdicao.value = { 
      id: gestor.id,
      nome: gestor.nome,
      ativo: gestor.ativo
    }
  } else {
    gestorEmEdicao.value = {
      id: null,
      nome: '',
      ativo: true
    }
  }
  
  // Reset do formulário se existir
  if (formGestor.value) {
    formGestor.value.resetValidation()
  }
  
  dialogGestor.value = true
}

function editarGestor(gestor) {
  abrirDialogGestor(gestor)
}

function confirmarRemoverGestor(gestor) {
  gestorRemovendo.value = gestor
  dialogConfirmarRemocao.value = true
}

async function salvarGestor() {
  // Validar formulário
  if (formGestor.value) {
    const { valid } = await formGestor.value.validate()
    if (!valid) {
      return
    }
  }

  try {
    const isEdicao = !!gestorEmEdicao.value.id
    const nomeGestor = gestorEmEdicao.value.nome
    
    if (isEdicao) {
      await gestoresStore.atualizarGestor(gestorEmEdicao.value)
      snackbarText.value = `Gestor "${nomeGestor}" atualizado com sucesso!`
    } else {
      await gestoresStore.adicionarGestor(gestorEmEdicao.value)
      snackbarText.value = `Gestor "${nomeGestor}" adicionado com sucesso!`
    }
    
    snackbarColor.value = 'success'
    dialogGestor.value = false
  } catch (error) {
    console.error('Erro ao salvar gestor:', error)
    snackbarText.value = `Erro ao salvar gestor: ${error.message || 'Erro desconhecido'}`
    snackbarColor.value = 'error'
    snackbarTimeout.value = 5000 // Mais tempo para ler mensagens de erro
  }
  
  snackbar.value = true
}

async function removerGestor() {
  if (!gestorRemovendo.value) return
  
  try {
    const nomeGestor = gestorRemovendo.value.nome
    await gestoresStore.removerGestor(gestorRemovendo.value.id)
    
    snackbarText.value = `Gestor "${nomeGestor}" removido com sucesso!`
    snackbarColor.value = 'success'
    snackbarTimeout.value = 3000
    dialogConfirmarRemocao.value = false
    gestorRemovendo.value = null
  } catch (error) {
    console.error('Erro ao remover gestor:', error)
    snackbarText.value = `Erro ao remover gestor: ${error.message || 'Erro desconhecido'}`
    snackbarColor.value = 'error'
    snackbarTimeout.value = 5000 // Mais tempo para ler mensagens de erro
  }
  
  snackbar.value = true
}

function mostrar(texto, cor = 'success') {
  snackbarText.value = texto
  snackbarColor.value = cor
  snackbar.value = true
}
</script>

<style scoped>
.v-container {
  max-width: none !important;
}
</style>
