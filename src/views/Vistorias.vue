<template>
  <v-container fluid class="pa-0">
    <!-- Cabeçalho com estatísticas -->
    <v-row class="mb-6">
      <v-col cols="12" sm="6" md="3">
        <v-card height="100%" elevation="2" rounded="lg">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="primary" rounded="lg" class="mr-3" size="50">
                <v-icon size="28" icon="mdi-clipboard-list-outline" color="white"></v-icon>
              </v-avatar>
            </template>
            <div>
              <div class="text-overline mb-1">Total de Vistorias</div>
              <div class="text-h5">{{ vistorias.length }}</div>
            </div>
          </v-card-item>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card height="100%" elevation="2" rounded="lg">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="success" rounded="lg" class="mr-3" size="50">
                <v-icon size="28" icon="mdi-check-circle-outline" color="white"></v-icon>
              </v-avatar>
            </template>
            <div>
              <div class="text-overline mb-1">Concluídas</div>
              <div class="text-h5">{{ vistorias.filter(v => v.status === 'Concluída').length }}</div>
            </div>
          </v-card-item>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card height="100%" elevation="2" rounded="lg">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="warning" rounded="lg" class="mr-3" size="50">
                <v-icon size="28" icon="mdi-progress-clock" color="white"></v-icon>
              </v-avatar>
            </template>
            <div>
              <div class="text-overline mb-1">Em Andamento</div>
              <div class="text-h5">{{ vistorias.filter(v => v.status === 'Em andamento').length }}</div>
            </div>
          </v-card-item>
        </v-card>
      </v-col>
      
      <v-col cols="12" sm="6" md="3">
        <v-card height="100%" elevation="2" rounded="lg">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="error" rounded="lg" class="mr-3" size="50">
                <v-icon size="28" icon="mdi-clock-alert-outline" color="white"></v-icon>
              </v-avatar>
            </template>
            <div>
              <div class="text-overline mb-1">Pendentes</div>
              <div class="text-h5">{{ vistorias.filter(v => v.status === 'Pendente').length }}</div>
            </div>
          </v-card-item>
        </v-card>
      </v-col>
    </v-row>
    
    <!-- Card principal com filtros e tabela -->
    <v-card elevation="2" rounded="lg" class="mb-6">
      <v-toolbar flat color="primary" density="comfortable" class="rounded-t-lg px-4">
        <v-toolbar-title class="text-h6 font-weight-medium">
          <v-icon start>mdi-clipboard-text-outline</v-icon>
          Vistorias
        </v-toolbar-title>
        <v-spacer></v-spacer>
        
        <!-- Busca com design melhorado -->
        <v-text-field
          v-model="search"
          prepend-inner-icon="mdi-magnify"
          placeholder="Buscar vistoria..."
          single-line
          hide-details
          density="compact"
          bg-color="white"
          class="rounded-pill mx-2"
          style="max-width: 280px"
          variant="solo-filled"
        ></v-text-field>
      </v-toolbar>
      
      <!-- Seção de filtros integrada diretamente na página -->
      <v-card-text class="pt-4 pb-0 px-4 bg-grey-lighten-5">
        <v-row align="center">
          <v-col cols="12" sm="4" md="3">
            <v-select
              v-model="filterStatus"
              :items="['Todos', 'Pendente', 'Em andamento', 'Concluída']"
              label="Status"
              variant="outlined"
              density="compact"
              hide-details
              bg-color="white"
              prepend-inner-icon="mdi-tag-outline"
              class="filter-select"
            ></v-select>
          </v-col>
          
          <v-col cols="12" sm="4" md="3">
            <v-select
              v-model="filterPeriodo"
              :items="['Hoje', 'Última semana', 'Último mês', 'Personalizado']"
              label="Período"
              variant="outlined"
              density="compact"
              hide-details
              bg-color="white"
              prepend-inner-icon="mdi-calendar-range"
              class="filter-select"
            ></v-select>
          </v-col>
          
          <v-col v-if="filterPeriodo === 'Personalizado'" cols="12" sm="4" md="2">
            <v-text-field
              v-model="dataInicio"
              type="date"
              label="Data Início"
              variant="outlined"
              density="compact"
              hide-details
              bg-color="white"
              class="filter-select"
            ></v-text-field>
          </v-col>
          
          <v-col v-if="filterPeriodo === 'Personalizado'" cols="12" sm="4" md="2">
            <v-text-field
              v-model="dataFim"
              type="date"
              label="Data Fim"
              variant="outlined"
              density="compact"
              hide-details
              bg-color="white"
              class="filter-select"
            ></v-text-field>
          </v-col>
          
          <v-col cols="auto" class="d-flex align-center">
            <v-btn
              color="primary"
              variant="tonal"
              size="small"
              class="mr-2"
              @click="aplicarFiltros"
              prepend-icon="mdi-filter-check"
            >
              Aplicar
            </v-btn>
            
            <v-btn
              v-if="filterStatus !== 'Todos' || filterPeriodo !== 'Hoje'"
              color="grey"
              variant="text"
              size="small"
              @click="vistoriasStore.resetFilters()"
              prepend-icon="mdi-refresh"
            >
              Limpar
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>

      <!-- Tabela com design moderno -->
      <v-card-text class="pa-4">
        <v-data-table
          :headers="headers"
          :items="vistorias"
          :search="search"
          :loading="loading"
          hover
          density="comfortable"
          item-value="id"
          class="rounded-lg border vistoria-table elevation-0"
          :items-per-page="10"
          :footer-props="{
            'items-per-page-options': [5, 10, 15, 20],
            showFirstLastPage: true,
            firstIcon: 'mdi-page-first',
            lastIcon: 'mdi-page-last',
            prevIcon: 'mdi-chevron-left',
            nextIcon: 'mdi-chevron-right',
            itemsPerPageText: 'Vistorias por página',
            pageText: '{0} de {1}'
          }"
        >
          <template v-slot:loading>
            <v-skeleton-loader
              type="table-row-divider"
              class="pa-4"
            ></v-skeleton-loader>
          </template>
          
          <!-- Cabeçalho personalizado -->
          <template v-slot:headers="{ headers }">
            <tr>
              <th 
                v-for="header in headers" 
                :key="header.key"
                class="text-primary text-subtitle-2 font-weight-bold"
                :class="{'text-center': header.key === 'status' || header.key === 'actions'}"
              >
                {{ header.title }}
              </th>
            </tr>
          </template>
          
          <!-- Status -->
          <template v-slot:item.status="{ item }">
            <div class="text-center">
              <v-chip
                :color="getStatusColor(item.status)"
                size="small"
                variant="elevated"
                label
                class="font-weight-medium px-2"
              >
                <v-icon start size="16" v-if="item.status === 'Concluída'">mdi-check-circle</v-icon>
                <v-icon start size="16" v-else-if="item.status === 'Em andamento'">mdi-progress-clock</v-icon>
                <v-icon start size="16" v-else>mdi-clock-alert</v-icon>
                {{ item.status }}
              </v-chip>
            </div>
          </template>

          <!-- Data -->
          <template v-slot:item.data="{ item }">
            <div class="d-flex align-center py-2">
              <v-avatar size="28" color="primary" variant="tonal" class="mr-2">
                <v-icon size="16" color="primary">mdi-calendar</v-icon>
              </v-avatar>
              <span class="font-weight-medium">{{ formatDate(item.data) }}</span>
            </div>
          </template>
          
          <!-- Local -->
          <template v-slot:item.local="{ item }">
            <div class="text-truncate" style="max-width: 200px;">
              <v-tooltip location="top" text="Ver detalhes">
                <template v-slot:activator="{ props }">
                  <div v-bind="props" class="d-flex align-center cursor-pointer" @click="visualizarVistoria(item)">
                    <v-avatar size="28" color="primary" variant="tonal" class="mr-2">
                      <v-icon size="16" color="primary">mdi-map-marker</v-icon>
                    </v-avatar>
                    <span class="text-primary font-weight-medium">{{ item.local || 'Não informado' }}</span>
                  </div>
                </template>
              </v-tooltip>
            </div>
          </template>
          
          <!-- Responsável -->
          <template v-slot:item.responsavel="{ item }">
            <div class="d-flex align-center py-2">
              <v-avatar size="28" color="primary" variant="tonal" class="mr-2">
                <v-icon size="16" color="primary">mdi-account</v-icon>
              </v-avatar>
              <span class="font-weight-medium">{{ item.responsavel || 'Não informado' }}</span>
            </div>
          </template>

          <!-- Ações -->
          <template v-slot:item.actions="{ item }">
            <div class="d-flex justify-center">
              <v-btn
                icon
                size="small"
                color="primary"
                variant="tonal"
                class="mr-2"
                @click="visualizarVistoria(item)"
              >
                <v-icon>mdi-eye-outline</v-icon>
                <v-tooltip activator="parent" location="top">Ver detalhes</v-tooltip>
              </v-btn>
              
              <v-btn
                size="small"
                color="error"
                variant="tonal"
                @click="exportarVistoriaPDF(item)"
                class="px-2"
              >
                <v-icon start size="18">mdi-file-pdf-box</v-icon>
                PDF
                <v-tooltip activator="parent" location="top">Exportar PDF</v-tooltip>
              </v-btn>
            </div>
          </template>
          
          <!-- Mensagem quando não há dados -->
          <template v-slot:no-data>
            <div class="d-flex flex-column align-center justify-center py-8">
              <v-avatar size="80" color="grey-lighten-4" class="mb-4">
                <v-icon size="48" color="grey">mdi-clipboard-text-off-outline</v-icon>
              </v-avatar>
              <span class="text-h6 text-primary font-weight-medium">Nenhuma vistoria encontrada</span>
              <span class="text-body-2 text-grey mt-2">Tente ajustar seus filtros ou adicione uma nova vistoria</span>
            </div>
          </template>
        </v-data-table>
      </v-card-text>
      
      <!-- Removido completamente a seção de paginação duplicada, pois já está integrada no v-data-table com footer-props -->
    </v-card>

    <!-- Dialog de Visualização Moderno -->
    <v-dialog v-model="dialogVistoria" max-width="800" transition="dialog-bottom-transition">
      <v-card v-if="vistoriaSelecionada" rounded="lg" elevation="24">
        <v-toolbar color="primary" dark flat class="rounded-t-lg">
          <v-toolbar-title class="text-h6">
            <v-icon start>mdi-clipboard-text</v-icon>
            Detalhes da Vistoria
          </v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn icon @click="dialogVistoria = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>

        <v-card-text class="pa-4 pt-6">
          <!-- Informações básicas em cards -->
          <v-row class="mb-6">
            <v-col cols="12" sm="6">
              <v-card height="100%" variant="outlined" rounded="lg">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="primary" variant="tonal" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-calendar"></v-icon>
                    </v-avatar>
                  </template>
                  <div>
                    <div class="text-overline mb-1">Data</div>
                    <div class="text-subtitle-1 font-weight-medium">{{ formatDate(vistoriaSelecionada.data) }}</div>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
            
            <v-col cols="12" sm="6">
              <v-card height="100%" variant="outlined" rounded="lg">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="primary" variant="tonal" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-map-marker"></v-icon>
                    </v-avatar>
                  </template>
                  <div>
                    <div class="text-overline mb-1">Local</div>
                    <div class="text-subtitle-1 font-weight-medium">{{ vistoriaSelecionada.local || 'Não informado' }}</div>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
            
            <v-col cols="12" sm="6">
              <v-card height="100%" variant="outlined" rounded="lg">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="primary" variant="tonal" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-account"></v-icon>
                    </v-avatar>
                  </template>
                  <div>
                    <div class="text-overline mb-1">Responsável</div>
                    <div class="text-subtitle-1 font-weight-medium">{{ vistoriaSelecionada.responsavel || 'Não informado' }}</div>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
            
            <v-col cols="12" sm="6">
              <v-card height="100%" variant="outlined" rounded="lg">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar :color="getStatusColor(vistoriaSelecionada.status)" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-tag" color="white"></v-icon>
                    </v-avatar>
                  </template>
                  <div>
                    <div class="text-overline mb-1">Status</div>
                    <div class="text-subtitle-1">
                      <v-chip
                        :color="getStatusColor(vistoriaSelecionada.status)"
                        size="small"
                        variant="elevated"
                        label
                        class="font-weight-medium"
                      >
                        <v-icon start size="16" v-if="vistoriaSelecionada.status === 'Concluída'">mdi-check-circle</v-icon>
                        <v-icon start size="16" v-else-if="vistoriaSelecionada.status === 'Em andamento'">mdi-progress-clock</v-icon>
                        <v-icon start size="16" v-else>mdi-clock-alert</v-icon>
                        {{ vistoriaSelecionada.status }}
                      </v-chip>
                    </div>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
          </v-row>
          
          <!-- Observações -->
          <v-row v-if="vistoriaSelecionada.observacoes" class="mb-4">
            <v-col cols="12">
              <v-card variant="outlined" rounded="lg" elevation="1">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="primary" variant="tonal" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-text-box"></v-icon>
                    </v-avatar>
                  </template>
                  <div>
                    <div class="text-overline mb-1">Observações</div>
                    <div class="text-body-1 mt-2 pa-2 bg-grey-lighten-5 rounded">{{ vistoriaSelecionada.observacoes }}</div>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
          </v-row>
          
          <!-- Informações adicionais -->
          <v-row>
            <v-col cols="12">
              <v-card variant="outlined" rounded="lg" elevation="1">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="primary" variant="tonal" rounded="lg" class="mr-3" size="42">
                      <v-icon size="20" icon="mdi-information"></v-icon>
                    </v-avatar>
                  </template>
                  <div class="w-100">
                    <div class="text-overline mb-3">Informações Adicionais</div>
                    <v-row>
                      <v-col cols="12" sm="4">
                        <v-card variant="flat" class="bg-grey-lighten-5 pa-2 rounded">
                          <span class="text-caption text-grey">ID da Vistoria:</span>
                          <div class="text-body-2 font-weight-medium">{{ vistoriaSelecionada.id }}</div>
                        </v-card>
                      </v-col>
                      <v-col cols="12" sm="4">
                        <v-card variant="flat" class="bg-grey-lighten-5 pa-2 rounded">
                          <span class="text-caption text-grey">Criado em:</span>
                          <div class="text-body-2 font-weight-medium">{{ formatDate(vistoriaSelecionada.createdAt) || 'N/A' }}</div>
                        </v-card>
                      </v-col>
                      <v-col cols="12" sm="4">
                        <v-card variant="flat" class="bg-grey-lighten-5 pa-2 rounded">
                          <span class="text-caption text-grey">Atualizado em:</span>
                          <div class="text-body-2 font-weight-medium">{{ formatDate(vistoriaSelecionada.updatedAt) || 'N/A' }}</div>
                        </v-card>
                      </v-col>
                    </v-row>
                  </div>
                </v-card-item>
              </v-card>
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-btn
            variant="text"
            color="grey"
            @click="dialogVistoria = false"
          >
            <v-icon start>mdi-close</v-icon>
            Fechar
          </v-btn>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="elevated"
            @click="exportarVistoriaPDF(vistoriaSelecionada)"
          >
            <v-icon start>mdi-file-pdf-box</v-icon>
            Exportar PDF
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    
    <!-- Removido botão flutuante desnecessário -->
  </v-container>
</template>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}

/* Estilos personalizados para a tabela de vistorias */
.vistoria-table {
  --v-table-header-height: 48px;
}

.vistoria-table :deep(th) {
  height: 48px !important;
  color: var(--v-primary-base) !important;
  text-transform: uppercase;
  font-size: 0.875rem;
  background-color: #f5f5f5;
  padding: 0 16px !important;
}

.vistoria-table :deep(td) {
  padding: 8px 16px !important;
  height: 60px !important;
}

.vistoria-table :deep(.v-data-table__wrapper) {
  border-radius: 8px;
}

.vistoria-table :deep(.v-data-footer) {
  border-top: thin solid rgba(0, 0, 0, 0.12);
  background-color: #f5f5f5;
  padding: 8px 16px;
  font-size: 0.875rem;
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}

.vistoria-table :deep(.v-data-footer__pagination) {
  margin: 0 16px;
}

.vistoria-table :deep(.v-data-footer__select) {
  margin: 0;
}

.vistoria-table :deep(.v-btn--icon.v-btn--density-default) {
  width: 32px;
  height: 32px;
}

.vistoria-table :deep(.v-data-table-footer__items-per-page) {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.vistoria-table :deep(.v-data-table-footer__info) {
  font-size: 0.85rem;
  font-weight: 500;
}

.filter-select {
  border-radius: 8px;
}

.filter-select :deep(.v-field__input) {
  min-height: 40px;
  padding-top: 0;
  padding-bottom: 0;
}

.filter-select :deep(.v-field__append-inner) {
  padding-top: 8px;
}

/* Transições para animações */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { jsPDF } from 'jspdf'
import 'jspdf-autotable'
import { getFirestore, collection, query, orderBy, getDocs } from 'firebase/firestore'
import { useVistoriasStore } from '../stores/vistorias'

// Usar o store Pinia
const vistoriasStore = useVistoriasStore()

// Refs locais
const dialogVistoria = ref(false)
const vistoriaSelecionada = ref(null)

// Computed properties para acessar o estado do store
const search = computed({
  get: () => vistoriasStore.search,
  set: (value) => vistoriasStore.search = value
})

const filterStatus = computed({
  get: () => vistoriasStore.filterStatus,
  set: (value) => vistoriasStore.filterStatus = value
})

const filterPeriodo = computed({
  get: () => vistoriasStore.filterPeriodo,
  set: (value) => vistoriasStore.filterPeriodo = value
})

const dataInicio = computed({
  get: () => vistoriasStore.dataInicio,
  set: (value) => vistoriasStore.dataInicio = value
})

const dataFim = computed({
  get: () => vistoriasStore.dataFim,
  set: (value) => vistoriasStore.dataFim = value
})

const loading = computed(() => vistoriasStore.loading)
const vistorias = computed(() => vistoriasStore.filteredVistorias)

// Cabeçalhos da tabela
const headers = [
  { title: 'Data', key: 'data', sortable: true },
  { title: 'Local', key: 'local', sortable: true },
  { title: 'Responsável', key: 'responsavel', sortable: true },
  { title: 'Status', key: 'status', sortable: true },
  { title: 'Ações', key: 'actions', sortable: false }
]

// Formata a data para exibição
const formatDate = (date) => {
  if (!date) return ''
  
  try {
    // Caso 1: Data já está no formato brasileiro (DD/MM/AAAA)
    if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      // Validar se a data é válida
      const partes = date.split('/')
      const dia = parseInt(partes[0], 10)
      const mes = parseInt(partes[1], 10) - 1 // Mês em JS é 0-indexed
      const ano = parseInt(partes[2], 10)
      
      // Criar data explicitamente no formato correto
      const dataObj = new Date(ano, mes, dia)
      
      // Verificar se a data é válida
      if (!isNaN(dataObj.getTime())) {
        // A data já está no formato desejado, retornar como está
        return date
      } else {
        console.warn('Data em formato brasileiro inválida:', date)
        return 'Data inválida'
      }
    }
    
    // Caso 2: String com barras mas não no formato padrão
    if (typeof date === 'string' && date.includes('/')) {
      const partes = date.split('/')
      if (partes.length === 3) {
        // Forçar interpretação como DD/MM/AAAA
        const dia = parseInt(partes[0], 10)
        const mes = parseInt(partes[1], 10) - 1 // Mês em JS é 0-indexed
        const ano = parseInt(partes[2], 10)
        
        // Validar valores
        if (dia < 1 || dia > 31 || mes < 0 || mes > 11 || ano < 1900) {
          console.warn('Valores de data inválidos:', dia, mes + 1, ano)
          return 'Data inválida'
        }
        
        const dataObj = new Date(ano, mes, dia)
        if (!isNaN(dataObj.getTime())) {
          const diaFormatado = String(dataObj.getDate()).padStart(2, '0')
          const mesFormatado = String(dataObj.getMonth() + 1).padStart(2, '0')
          return `${diaFormatado}/${mesFormatado}/${dataObj.getFullYear()}`
        }
      }
    }
    
    // Caso 3: Outros formatos (timestamp, ISO, etc)
    const dataObj = new Date(date)
    if (!isNaN(dataObj.getTime())) {
      const dia = String(dataObj.getDate()).padStart(2, '0')
      const mes = String(dataObj.getMonth() + 1).padStart(2, '0')
      const ano = dataObj.getFullYear()
      return `${dia}/${mes}/${ano}`
    }
    
    console.warn('Formato de data não reconhecido:', date)
    return 'Data inválida'
  } catch (e) {
    console.error('Erro ao formatar data:', e, date)
    return 'Data inválida'
  }
}

// Define a cor do status
const getStatusColor = (status) => {
  const colors = {
    'Concluída': 'success',
    'Em andamento': 'warning',
    'Pendente': 'error'
  }
  return colors[status] || 'grey'
}

// Aplica os filtros selecionados
const aplicarFiltros = () => {
  // Os filtros são aplicados automaticamente através do computed filteredVistorias
  // Não precisamos fazer nada aqui, pois o store já cuida disso
  console.log('Filtros aplicados:', {
    status: filterStatus.value,
    periodo: filterPeriodo.value,
    dataInicio: dataInicio.value,
    dataFim: dataFim.value,
    search: search.value
  })
}

// Visualiza uma vistoria específica
const visualizarVistoria = (vistoria) => {
  vistoriaSelecionada.value = vistoria
  dialogVistoria.value = true
}

// Exporta todas as vistorias filtradas para PDF
const exportarPDF = () => {
  const doc = new jsPDF()
  
  // Título
  doc.setFontSize(16)
  doc.text('Relatório de Vistorias', 14, 15)
  
  // Subtítulo com filtros aplicados
  doc.setFontSize(10)
  let subtitulo = `Filtros: Status: ${filterStatus.value}, Período: ${filterPeriodo.value}`
  if (filterPeriodo.value === 'Personalizado') {
    subtitulo += `, De: ${dataInicio.value || 'N/A'} Até: ${dataFim.value || 'N/A'}`
  }
  doc.text(subtitulo, 14, 22)
  
  // Tabela
  const rows = vistorias.value.map(v => [
    formatDate(v.data),
    v.local || 'N/A',
    v.responsavel || 'N/A',
    v.status || 'N/A'
  ])
  
  doc.autoTable({
    head: [['Data', 'Local', 'Responsável', 'Status']],
    body: rows,
    startY: 28
  })
  
  // Rodapé
  const totalVistorias = vistorias.value.length
  const dataAtual = new Date()
  const dia = String(dataAtual.getDate()).padStart(2, '0')
  const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
  const ano = dataAtual.getFullYear()
  const dataExport = `${dia}/${mes}/${ano}`
  doc.setFontSize(8)
  doc.text(`Total de vistorias: ${totalVistorias} | Exportado em: ${dataExport}`, 14, doc.internal.pageSize.height - 10)
  
  doc.save(`vistorias-${dia}-${mes}-${ano}.pdf`)
}

// Exporta uma vistoria específica para PDF (compatível com pdfUrl, pdf base64 e pdfChunks)
const exportarVistoriaPDF = async (vistoria) => {
  try {
    // 1. PDF via URL (Firebase Storage ou outro endpoint)
    if (vistoria.pdfUrl) {
      const response = await fetch(vistoria.pdfUrl)
      if (!response.ok) throw new Error('Falha ao baixar PDF pela url')
      const blob = await response.blob()
      baixarBlob(blob, gerarNomeArquivo(vistoria))
      return
    }

    // 2. PDF salvo diretamente como string base64
    if (vistoria.pdf) {
      const blob = base64ParaBlob(vistoria.pdf)
      baixarBlob(blob, gerarNomeArquivo(vistoria))
      return
    }

    // 3. PDF armazenado em chunks na subcoleção `pdfChunks`
    const db = getFirestore()
    const chunksRef = collection(db, 'vistorias', vistoria.id, 'pdfChunks')
    const q = query(chunksRef, orderBy('index'))
    const snapshot = await getDocs(q)

    if (!snapshot.empty) {
      let base64Concat = ''
      snapshot.forEach(docSnap => {
        const data = docSnap.data()
        if (data && data.data) base64Concat += data.data
      })

      if (base64Concat) {
        const blob = base64ParaBlob(base64Concat)
        baixarBlob(blob, gerarNomeArquivo(vistoria))
        return
      }
    }

    console.warn('Nenhum PDF encontrado via url, base64 ou chunks. Gerando PDF simples...')
  } catch (err) {
    console.error('Erro ao exportar PDF:', err)
  }

  // Fallback: gerar PDF simplificado com jsPDF
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text(`Vistoria - ${vistoria.local || 'Sem local'}`, 14, 15)

  doc.setFontSize(12)
  doc.text(`Data: ${formatDate(vistoria.data)}`, 14, 30)
  doc.text(`Local: ${vistoria.local || 'Não informado'}`, 14, 40)
  doc.text(`Responsável: ${vistoria.responsavel || 'Não informado'}`, 14, 50)
  doc.text(`Status: ${vistoria.status || 'Não informado'}`, 14, 60)

  if (vistoria.observacoes) {
    doc.text('Observações:', 14, 70)
    doc.setFontSize(10)
    const splitText = doc.splitTextToSize(vistoria.observacoes, 180)
    doc.text(splitText, 14, 80)
  }

  doc.setFontSize(8)
  const dataAtual = new Date()
  const dia = String(dataAtual.getDate()).padStart(2, '0')
  const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
  const ano = dataAtual.getFullYear()
  const dataExport = `${dia}/${mes}/${ano}`
  doc.text(`ID: ${vistoria.id} | Exportado em: ${dataExport}`, 14, doc.internal.pageSize.height - 10)

  doc.save(gerarNomeArquivo(vistoria))
}

// Helper: converte string base64 em Blob (PDF)
const base64ParaBlob = (b64) => {
  const byteCharacters = atob(b64)
  const byteNumbers = new Array(byteCharacters.length)
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i)
  }
  const byteArray = new Uint8Array(byteNumbers)
  return new Blob([byteArray], { type: 'application/pdf' })
}

// Helper: força o download de um Blob
const baixarBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Helper: gera o nome padrão do arquivo
const gerarNomeArquivo = (vistoria) => {
  const data = new Date()
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const ano = data.getFullYear()
  return `vistoria-${vistoria.id}-${dia}-${mes}-${ano}.pdf`
}

// Lifecycle hooks
onMounted(() => {
  vistoriasStore.loadVistorias()
})

onUnmounted(() => {
  vistoriasStore.cleanup()
})
</script>
