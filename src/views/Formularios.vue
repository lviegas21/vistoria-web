<template>
  <v-container fluid class="pa-0" style="width: 100%; max-width: 100%;">
    <v-row class="mb-4 px-4" style="width: 100%" justify="space-between" align="center">
      <div>
        <h2 class="text-h4 font-weight-bold primary--text">Gerenciamento de Formulários</h2>
        <p class="text-subtitle-1 text-medium-emphasis">Configure as seções e perguntas para os formulários de vistoria</p>
      </div>
      <v-btn 
        v-if="podeEditar" 
        color="primary" 
        prepend-icon="mdi-plus" 
        @click="abrirDialogSecao()"
        size="large"
        variant="elevated"
      >
        Nova Seção
      </v-btn>
    </v-row>

    <!-- Lista de seções -->
    <div class="px-4 mb-6" style="width: 100%;">
        <v-skeleton-loader v-if="formulariosStore.carregando" type="table"></v-skeleton-loader>
        <v-alert v-else-if="!formulariosStore.carregando && secoesOrdenadas.length === 0" type="info" variant="tonal">
          <div class="d-flex align-center">
            <v-icon icon="mdi-information-outline" class="mr-2"></v-icon>
            <span>Nenhuma seção encontrada. Clique em "Nova Seção" para começar.</span>
          </div>
        </v-alert>

        <v-expansion-panels v-if="!formulariosStore.carregando && secoesOrdenadas.length > 0" v-model="abertos" multiple variant="accordion" class="elevation-0 full-width" style="width: 100%; max-width: 100%; border: none;">
          <draggable v-model="secoesOrdenadas" item-key="id" handle=".drag-handle" @end="reordenarSecoes" class="w-100" style="width: 100%; display: block;">
        <template #item="{ element: secao }">
          <v-expansion-panel class="mb-3 secao-panel" style="width: 100%;">
            <v-expansion-panel-title class="secao-title">
              <div class="d-flex align-center py-1">
                <v-icon class="mr-3 drag-handle" icon="mdi-drag" color="grey"></v-icon>
                <span class="text-subtitle-1 font-weight-medium">{{ secao.titulo }}</span>
                <v-spacer></v-spacer>
                <v-chip 
                  :color="secao.ativa ? 'success' : 'error'" 
                  size="small" 
                  class="mr-2"
                  variant="tonal"
                >
                  {{ secao.ativa ? 'Ativa' : 'Inativa' }}
                </v-chip>
                
                <v-chip
                  v-if="secao.gestorId"
                  color="primary"
                  size="small"
                  class="mr-2"
                  variant="outlined"
                  prepend-icon="mdi-account-tie"
                >
                  {{ getNomeGestor(secao.gestorId) }}
                </v-chip>
                <v-menu v-if="podeEditar" class="ml-2" offset-x>
                <template #activator="{ props }">
                  <v-btn icon v-bind="props" variant="text" class="ml-2">
                    <v-icon>mdi-dots-vertical</v-icon>
                  </v-btn>
                </template>
                <v-list density="compact">
                  <v-list-item prepend-icon="mdi-pencil" title="Editar" @click="editarSecao(secao)"></v-list-item>
                  <v-list-item prepend-icon="mdi-delete" title="Remover" @click="confirmarRemoverSecao(secao)"></v-list-item>
                  <v-divider></v-divider>
                  <v-list-item prepend-icon="mdi-plus" title="Adicionar Pergunta" @click="adicionarPergunta(secao)"></v-list-item>
                </v-list>
              </v-menu>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-alert v-if="perguntasDaSecao(secao.id).length === 0" type="info" variant="tonal" class="mb-3">
                <div class="d-flex align-center">
                  <v-icon icon="mdi-information-outline" class="mr-2"></v-icon>
                  <span>Nenhuma pergunta nesta seção. Use o menu de opções para adicionar perguntas.</span>
                </div>
              </v-alert>
              <v-list v-else lines="two" class="bg-grey-lighten-5 rounded w-100 pa-2" style="width: 100%; max-width: 100%;">
                <draggable :list="perguntasDaSecao(secao.id)" item-key="id" handle=".drag-handle-pergunta" @end="() => reordenarPerguntas(secao.id)" class="w-100" style="width: 100%; display: block;">
                  <template #item="{ element: pergunta }">
                    <v-list-item style="width: 100%;" class="mb-1">
                      <template #prepend>
                        <v-icon class="mr-2 drag-handle-pergunta" icon="mdi-drag" color="grey"></v-icon>
                      </template>
                      <v-list-item-title class="font-weight-medium">{{ pergunta.texto }}</v-list-item-title>
                      <v-list-item-subtitle class="d-flex align-center mt-1">
                        <v-icon icon="mdi-format-list-checks" size="small" class="mr-1"></v-icon>
                        <span>{{ tiposPergunta[pergunta.tipo] || pergunta.tipo }}</span>
                        <v-chip 
                          :color="pergunta.ativa ? 'success' : 'error'" 
                          size="x-small" 
                          class="ml-2"
                          variant="tonal"
                        >
                          {{ pergunta.ativa ? 'Ativa' : 'Inativa' }}
                        </v-chip>
                        <v-chip 
                          v-if="pergunta.obrigatoria" 
                          color="warning" 
                          size="x-small" 
                          class="ml-2"
                          variant="tonal"
                        >
                          Obrigatória
                        </v-chip>
                      </v-list-item-subtitle>
                      <template #append v-if="podeEditar">
                        <v-btn icon variant="text" size="small" @click="editarPergunta(pergunta)" class="mr-1">
                          <v-icon>mdi-pencil</v-icon>
                          <v-tooltip activator="parent" location="top">Editar pergunta</v-tooltip>
                        </v-btn>
                        <v-btn icon variant="text" size="small" color="error" @click="confirmarRemoverPergunta(pergunta)">
                          <v-icon>mdi-delete</v-icon>
                          <v-tooltip activator="parent" location="top">Remover pergunta</v-tooltip>
                        </v-btn>
                      </template>
                    </v-list-item>
                  </template>
                </draggable>
              </v-list>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </template>
          </draggable>
        </v-expansion-panels>
    </div>

    <!-- Dialog Seção -->
    <v-dialog v-model="dialogSecao" max-width="500px" persistent>
      <v-card>
        <v-toolbar density="compact" :color="secaoEmEdicao.id ? 'primary' : 'success'" dark>
          <v-toolbar-title>
            <v-icon class="mr-2">{{ secaoEmEdicao.id ? 'mdi-pencil' : 'mdi-plus-circle' }}</v-icon>
            {{ secaoEmEdicao.id ? 'Editar' : 'Nova' }} Seção
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon @click="dialogSecao = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        
        <v-card-text class="pt-4">
          <v-form @submit.prevent="salvarSecao">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="secaoEmEdicao.titulo"
                    label="Título da Seção"
                    placeholder="Ex: Sala, Cozinha, Banheiro"
                    variant="outlined"
                    required
                    autofocus
                    :rules="[v => !!v || 'Título é obrigatório']"
                  ></v-text-field>
                </v-col>
                <v-col cols="12" md="6">
                  <v-switch
                    v-model="secaoEmEdicao.ativa"
                    label="Ativa"
                    color="success"
                    hide-details
                  ></v-switch>
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-select
                    v-model="secaoEmEdicao.gestorId"
                    :items="gestoresItems"
                    label="Gestor Responsável"
                    variant="outlined"
                    item-title="text"
                    item-value="value"
                    :loading="gestoresStore.carregando"
                    :disabled="gestoresStore.carregando"
                    clearable
                  >
                    <template v-slot:prepend-item>
                      <v-list-item v-if="gestoresStore.carregando">
                        <template v-slot:prepend>
                          <v-progress-circular indeterminate size="16"></v-progress-circular>
                        </template>
                        <v-list-item-title>Carregando gestores...</v-list-item-title>
                      </v-list-item>
                      <v-list-item v-else-if="gestoresItems.length === 0">
                        <v-list-item-title>Nenhum gestor cadastrado</v-list-item-title>
                      </v-list-item>
                    </template>
                  </v-select>
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        
        <v-divider></v-divider>
        
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="grey" variant="text" @click="dialogSecao = false">Cancelar</v-btn>
          <v-btn 
            :color="secaoEmEdicao.id ? 'primary' : 'success'" 
            variant="elevated" 
            @click="salvarSecao"
            :disabled="!secaoEmEdicao.titulo"
          >
            {{ secaoEmEdicao.id ? 'Atualizar' : 'Criar' }} Seção
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Dialog Pergunta -->
    <v-dialog v-model="dialogPergunta" max-width="700px" persistent @update:model-value="val => !val && (secaoOrigem = null)">
      <v-card>
        <v-toolbar density="compact" :color="perguntaEmEdicao.id ? 'primary' : 'success'" dark>
          <v-toolbar-title>
            <v-icon class="mr-2">{{ perguntaEmEdicao.id ? 'mdi-pencil' : 'mdi-plus-circle' }}</v-icon>
            {{ perguntaEmEdicao.id ? 'Editar' : 'Nova' }} Pergunta
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon @click="dialogPergunta = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        
        <v-card-text class="pt-4">
          <v-form @submit.prevent="salvarPergunta">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="perguntaEmEdicao.texto"
                    label="Texto da pergunta"
                    placeholder="Ex: PORCELANATO E CERÂMICA EM PERFEITAS CONDIÇÕES"
                    variant="outlined"
                    required
                    autofocus
                    :rules="[v => !!v || 'Texto da pergunta é obrigatório']"
                  ></v-text-field>
                </v-col>
                
                <v-col cols="12" md="6" v-if="!secaoOrigem">
                  <v-select
                    v-model="perguntaEmEdicao.secaoId"
                    :items="secoesItems"
                    label="Seção"
                    variant="outlined"
                    required
                    :rules="[v => !!v || 'Seção é obrigatória']"
                  ></v-select>
                </v-col>
                
                <v-col cols="12" md="6">
                  <v-select
                    v-model="perguntaEmEdicao.tipo"
                    :items="tiposPerguntaItems"
                    label="Tipo de Resposta"
                    variant="outlined"
                    required
                    :rules="[v => !!v || 'Tipo é obrigatório']"
                    @update:model-value="handleTipoChange"
                  ></v-select>
                  <div class="text-caption text-grey mt-1">
                    Selecione o tipo de resposta esperado para esta pergunta
                  </div>
                </v-col>
                
                <v-col cols="12" v-if="perguntaEmEdicao.tipo === 'opcoes'">
                  <v-card variant="outlined" class="pa-3 mb-2">
                    <div class="text-subtitle-2 mb-2">Opções de Resposta</div>
                    <v-combobox
                      v-model="perguntaEmEdicao.opcoes"
                      chips
                      clearable
                      label="Opções de resposta"
                      multiple
                      variant="outlined"
                    ></v-combobox>
                    <div class="text-caption text-grey mt-2">
                      Digite cada opção e pressione Enter para adicionar. Você pode adicionar quantas opções desejar.
                    </div>
                  </v-card>
                </v-col>
                
                <v-col cols="12" v-if="perguntaEmEdicao.tipo === 'vistoria'">
                  <v-card variant="outlined" class="pa-3 mb-2">
                    <div class="text-subtitle-2 mb-2">Opções de Vistoria</div>
                    <v-chip-group v-model="perguntaEmEdicao.opcoes" column multiple class="mb-2">
                      <v-chip 
                        v-for="opcao in opcoesVistoria" 
                        :key="opcao.valor" 
                        :value="opcao.valor"
                        :color="opcao.cor"
                        filter
                        variant="elevated"
                        class="ma-1"
                      >
                        {{ opcao.texto }} ({{ opcao.valor }})
                      </v-chip>
                    </v-chip-group>
                    <div class="text-caption text-grey mt-2">
                      C = Conforme | NC = Não Conforme | NA = Não se Aplica | CR = Corrigido
                    </div>
                  </v-card>
                </v-col>
                
                <v-col cols="12">
                  <v-card variant="outlined" class="pa-3">
                    <div class="text-subtitle-2 mb-2">Configurações Adicionais</div>
                    <v-row>
                      <v-col cols="12" md="6">
                        <v-switch
                          v-model="perguntaEmEdicao.ativa"
                          label="Pergunta Ativa"
                          color="success"
                          inset
                          hide-details
                        ></v-switch>
                        <div class="text-caption text-grey mt-1">
                          Perguntas inativas não aparecerão no aplicativo móvel.
                        </div>
                      </v-col>
                      <v-col cols="12" md="6">
                        <v-switch
                          v-model="perguntaEmEdicao.obrigatoria"
                          label="Resposta Obrigatória"
                          color="warning"
                          inset
                          hide-details
                        ></v-switch>
                        <div class="text-caption text-grey mt-1">
                          Exigir que esta pergunta seja respondida na vistoria.
                        </div>
                      </v-col>
                    </v-row>
                  </v-card>
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        
        <v-divider></v-divider>
        
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="grey" variant="text" @click="dialogPergunta = false">Cancelar</v-btn>
          <v-btn 
            :color="perguntaEmEdicao.id ? 'primary' : 'success'" 
            variant="elevated" 
            @click="salvarPergunta"
            :disabled="!perguntaEmEdicao.texto || !perguntaEmEdicao.secaoId || !perguntaEmEdicao.tipo"
          >
            {{ perguntaEmEdicao.id ? 'Atualizar' : 'Criar' }} Pergunta
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Dialog Confirmação -->
    <v-dialog v-model="dialogConfirmacao" max-width="400px">
      <v-card>
        <v-card-title class="text-h6">Confirmação</v-card-title>
        <v-card-text>{{ mensagemConfirmacao }}</v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="dialogConfirmacao=false">Cancelar</v-btn>
          <v-btn color="error" @click="confirmarRemocao">Remover</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar v-model="snackbar" :color="snackbarColor">
      {{ snackbarText }}
      <template #actions>
        <v-btn variant="text" @click="snackbar=false">Fechar</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useFormulariosStore } from '@/stores/formularios'
import { useGestoresStore } from '@/stores/gestores'
import { useAuthStore } from '@/stores/auth'
import draggable from 'vuedraggable'

const authStore = useAuthStore()
const formulariosStore = useFormulariosStore()
const gestoresStore = useGestoresStore()

// Permissão
const podeEditar = computed(() => ['admin-dev', 'admin-sys'].includes(authStore.userRole))

// UI state
const abertos = ref([])
const dialogSecao = ref(false)
const dialogPergunta = ref(false)
const dialogConfirmacao = ref(false)
const snackbar = ref(false)
const snackbarText = ref('')
const snackbarColor = ref('success')

// Form data
const secaoEmEdicao = ref({
  id: null,
  titulo: '',
  descricao: '',
  ativa: true,
  gestorId: null,
  ordem: 0
})
const perguntaEmEdicao = ref({
  id: null,
  texto: '',
  secaoId: '',
  tipo: 'texto',
  opcoes: [],
  instrucoes: '',
  obrigatoria: false,
  ativa: true,
  ordem: 0
})
const tiposPergunta = { texto:'Texto', numero:'Número', data:'Data', hora:'Hora', sim_nao:'Sim/Não', opcoes:'Opções', foto:'Foto', assinatura:'Assinatura', vistoria:'Vistoria (C/NC/NA/CR)' }
const tiposPerguntaItems = Object.entries(tiposPergunta).map(([value,title]) => ({ value, title }))

// Opções padrão para perguntas de vistoria
const opcoesVistoria = [
  { valor: 'C', texto: 'C - Conforme' },
  { valor: 'NC', texto: 'NC - Não Conforme' },
  { valor: 'NA', texto: 'NA - Não se Aplica' },
  { valor: 'CR', texto: 'CR - Corrigido' }
]

// Data
const secoesOrdenadas = ref([])
const secaoOrigem = ref(null)

// Computed property para os itens do select de gestores
const gestoresItems = computed(() => {
  return gestoresStore.gestoresAtivos.map(gestor => ({
    text: gestor.nome,
    value: gestor.id
  }))
})

onMounted(async () => {
  await Promise.all([
    formulariosStore.carregarSecoes(),
    formulariosStore.carregarPerguntas(),
    gestoresStore.carregarGestores()
  ])
  atualizarSecoesOrdenadas()
})

// Função para obter o nome do gestor pelo ID
function getNomeGestor(gestorId) {
  if (!gestorId) return 'Sem gestor'
  
  const gestor = gestoresStore.gestores.find(g => g.id === gestorId)
  return gestor ? gestor.nome : 'Gestor não encontrado'
}

function atualizarSecoesOrdenadas() {
  secoesOrdenadas.value = [...formulariosStore.secoesOrdenadas]
}

function perguntasDaSecao(id) {
  return formulariosStore.perguntasPorSecao[id] || []
}

import { toRaw } from 'vue'

function abrirDialogSecao(secao = null) {
  if (secao) {
    secaoEmEdicao.value = { ...toRaw(secao) }
  } else {
    secaoEmEdicao.value = {
      id: null,
      titulo: '',
      descricao: '',
      ativa: true,
      gestorId: null,
      ordem: secoesOrdenadas.value.length
    }
  }
  dialogSecao.value = true
}

function editarSecao(secao) {
  abrirDialogSecao({...secao})
}

async function salvarSecao() {
  try {
    if (secaoEmEdicao.value.id) {
      const { id: secaoId, ...dadosSecao } = secaoEmEdicao.value
      await formulariosStore.atualizarSecao(secaoId, dadosSecao)
      mostrar('Seção atualizada')
    } else {
      await formulariosStore.adicionarSecao(secaoEmEdicao.value)
      mostrar('Seção criada')
    }
    dialogSecao.value = false
    // Atualizar a lista de seções ordenadas
    atualizarSecoesOrdenadas()
  } catch (e) {
    console.error('Erro ao salvar seção:', e)
    mostrar('Erro ao salvar seção. Tente novamente.')
  }
}

async function removerSecao(secao) {
  try {
    await formulariosStore.removerSecao(secao.id)
    mostrar(`Seção "${secao.titulo}" removida`)
    // Atualizar a lista de seções ordenadas
    atualizarSecoesOrdenadas()
  } catch (e) {
    console.error('Erro ao remover seção:', e)
    mostrar('Erro ao remover seção. Tente novamente.')
  }
}

function confirmarRemoverSecao(secao){
  mensagemConfirmacao.value = `Remover seção "${secao.titulo}"?`
  itemRemovendo.value = toRaw(secao)
  tipoRemovendo.value = 'secao'
  dialogConfirmacao.value=true
}

function abrirDialogPergunta(secaoId = null, pergunta = null) {
  // Definir a seção de origem se estiver adicionando a partir de uma seção específica
  secaoOrigem.value = secaoId ? true : null;
  
  if (pergunta) {
    perguntaEmEdicao.value = { ...pergunta }
    // Se estiver editando uma pergunta existente, não considerar como adição a partir de uma seção
    secaoOrigem.value = null;
  } else {
    perguntaEmEdicao.value = {
      id: null,
      texto: '',
      secaoId: secaoId || '',
      tipo: 'texto',
      opcoes: [],
      instrucoes: '',
      obrigatoria: false,
      ativa: true,
      ordem: perguntasDaSecao(secaoId).length
    }
  }
  dialogPergunta.value = true
}

function adicionarPergunta(secao) {
  abrirDialogPergunta(secao.id)
}

function editarPergunta(pergunta) {
  abrirDialogPergunta(null, {...pergunta})
}

// Função removida para evitar duplicação

async function salvarPergunta(){
  try {
    if (perguntaEmEdicao.value.id) {
      const { id: perguntaId, ...dadosPergunta } = perguntaEmEdicao.value
      await formulariosStore.atualizarPergunta(perguntaId, dadosPergunta)
      mostrar('Pergunta atualizada')
    } else {
      await formulariosStore.adicionarPergunta(perguntaEmEdicao.value)
      mostrar('Pergunta criada')
    }
    dialogPergunta.value = false
  } catch (e) {
    console.error('Erro ao salvar pergunta:', e)
    mostrar('Erro ao salvar pergunta. Tente novamente.')
  }
}

function confirmarRemoverPergunta(pergunta){
  mensagemConfirmacao.value=`Remover pergunta "${pergunta.texto}"?`
  itemRemovendo.value=toRaw(pergunta)
  tipoRemovendo.value='pergunta'
  dialogConfirmacao.value=true
}

const itemRemovendo = ref(null)
const tipoRemovendo = ref('')
const mensagemConfirmacao = ref('')

async function confirmarRemocao(){
  try{
    console.log('ConfirmarRemocao tipo:', tipoRemovendo.value, 'item:', itemRemovendo.value)
    if(tipoRemovendo.value==='secao'){
      await formulariosStore.removerSecao(itemRemovendo.value.id)
      atualizarSecoesOrdenadas()
    }else{
      await formulariosStore.removerPergunta(itemRemovendo.value.id)
    }
    mostrar('Removido com sucesso')
  }catch(e){ mostrar(e.message,'error') }
  dialogConfirmacao.value=false
  itemRemovendo.value=null
}

async function reordenarSecoes(){
  try{ 
    await formulariosStore.reordenarSecoes(secoesOrdenadas.value); 
    // Atualizar a lista de seções ordenadas após reordenar
    atualizarSecoesOrdenadas();
    mostrar('Ordem atualizada') 
  } catch(e){ 
    mostrar(e.message,'error') 
  }
}

async function reordenarPerguntas(secaoId){
  try{ await formulariosStore.reordenarPerguntas(secaoId, perguntasDaSecao(secaoId)); mostrar('Ordem atualizada') }catch(e){ mostrar(e.message,'error') }
}

function mostrar(msg,color='success'){ snackbarText.value=msg; snackbarColor.value=color; snackbar.value=true }

function handleTipoChange(novoTipo) {
  // Se mudar para vistoria, adicionar opções padrão
  if (perguntaEmEdicao.value.tipo === 'vistoria') {
    perguntaEmEdicao.value.opcoes = ['C', 'NC', 'NA', 'CR']
  } else if (perguntaEmEdicao.value.tipo !== 'opcoes' && perguntaEmEdicao.value.opcoes?.length) {
    perguntaEmEdicao.value.opcoes = []
  }
}
</script>

<style scoped>
.drag-handle, .drag-handle-pergunta { 
  cursor: move; 
}

.v-expansion-panel-title {
  padding: 12px 16px;
}

.v-list-item {
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.v-list-item:last-child {
  border-bottom: none;
}

.v-expansion-panel {
  width: 100% !important;
  margin-bottom: 12px !important;
}

.secao-panel {
  border-left: 4px solid #9c27b0 !important;
  border-radius: 4px !important;
  transition: all 0.2s ease;
}

.secao-panel:hover {
  box-shadow: 0 3px 8px rgba(0,0,0,0.08) !important;
}

.secao-title {
  padding: 12px 16px !important;
  background-color: rgba(156, 39, 176, 0.04) !important;
}

.v-expansion-panel-title__overlay {
  opacity: 0 !important;
}

.v-expansion-panel-title:hover {
  background-color: rgba(156, 39, 176, 0.08) !important;
}

.v-expansion-panels {
  width: 100% !important;
}

.v-card-text {
  width: 100% !important;
}

.full-width {
  width: 100% !important;
  max-width: 100% !important;
}

.v-list {
  width: 100% !important;
  padding: 8px !important;
}

.v-container {
  max-width: none !important;
}
</style>
