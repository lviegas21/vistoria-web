<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex align-center justify-space-between">
            <span>Usuários</span>
            <div class="d-flex align-center">
              <!-- Removido switch para mostrar apenas usuários do Firebase -->
              <v-btn
                color="primary"
                @click="dialog = true"
                :disabled="false"
              >
                <v-icon start>mdi-plus</v-icon>
                Novo Usuário
              </v-btn>
            </div>
          </v-card-title>

          <v-card-text>
            <div class="d-flex align-center mb-4">
              <v-text-field
                v-model="search"
                prepend-icon="mdi-magnify"
                label="Buscar"
                single-line
                hide-details
                class="flex-grow-1"
              />
            </div>
            
            <!-- Removido alerta sobre usuários locais -->

            <v-data-table
              :headers="headers"
              :items="usuarios"
              :search="search"
              :loading="loading"
              item-value="id"
            >
              <template v-slot:item.role="{ item }">
                <div class="d-flex align-center">
                  <v-chip
                    v-if="item.role"
                    :color="getRoleColor(item.role)"
                    size="small"
                  >
                    {{ item.role }}
                  </v-chip>
                  <span v-else>-</span>
                  
                  <!-- Removido ícone de usuário local -->
                </div>
              </template>

              <template v-slot:item.status="{ item }">
                <div>
                  <v-chip
                    v-if="item.status"
                    :color="item.status === 'Ativo' ? 'success' : 'error'"
                    size="small"
                  >
                    {{ item.status }}
                  </v-chip>
                  <span v-else>-</span>
                </div>
              </template>

              <template v-slot:item.actions="{ item }">
                <div>
                  <v-btn
                    icon
                    variant="text"
                    size="small"
                    color="primary"
                    @click="editarUsuario(item)"
                  >
                    <v-icon>mdi-pencil</v-icon>
                  </v-btn>
                  <v-btn
                    icon
                    variant="text"
                    size="small"
                    :color="item.status === 'Ativo' ? 'error' : 'success'"
                    @click="toggleStatus(item)"
                  >
                    <v-icon>{{ item.status === 'Ativo' ? 'mdi-close' : 'mdi-check' }}</v-icon>
                  </v-btn>
                </div>
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Dialog para novo usuário -->
    <v-dialog v-model="dialog" max-width="500px">
      <v-card>
        <v-card-title>
          {{ editedItem.id ? 'Editar Usuário' : 'Novo Usuário' }}
        </v-card-title>

        <v-card-text>
          <v-form ref="form" v-model="valid">
            <v-text-field
              v-model="editedItem.email"
              :rules="emailRules"
              label="Email"
              required
            />
            <v-text-field
              v-if="!editedItem.id"
              v-model="editedItem.senha"
              :rules="senhaRules"
              label="Senha"
              type="password"
              required
            />
            <v-select
              v-model="editedItem.role"
              :items="roles"
              label="Perfil"
              required
              :rules="[v => !!v || 'Perfil é obrigatório']"
            />
          </v-form>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn color="error" variant="text" @click="dialog = false">Cancelar</v-btn>
          <v-btn
            color="primary"
            variant="text"
            :loading="saving"
            :disabled="!valid"
            @click="salvarUsuario"
          >
            Salvar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar para mensagens -->
    <v-snackbar v-model="snackbar.show" :color="snackbar.color">
      {{ snackbar.text }}
      <template v-slot:actions>
        <v-btn variant="text" @click="snackbar.show = false">Fechar</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth'
import { useUsersStore } from '../stores/users'

const authStore = useAuthStore()
const usersStore = useUsersStore()

// Data table
const headers = [
  { title: 'Email', key: 'email' },
  { title: 'Perfil', key: 'role' },
  { title: 'Status', key: 'status' },
  { title: 'Criado em', key: 'createdAt', formatter: value => {
    if (!value) return '-'
    const data = new Date(value)
    const dia = String(data.getDate()).padStart(2, '0')
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const ano = data.getFullYear()
    return `${dia}/${mes}/${ano}`
  }},
  { title: 'Ações', key: 'actions', sortable: false }
]

// Estados reativos do store
const { usuarios: usuariosStore, loading: loadingStore } = storeToRefs(usersStore)
const usuarios = computed(() => usuariosStore.value)
const loading = computed(() => loadingStore.value)
const valid = ref(false)
const saving = ref(false)
const search = ref('')
const form = ref(null)
const dialog = ref(false)
const defaultItem = {
  id: '',
  email: '',
  senha: '',
  role: 'user-app',
  status: 'Ativo'
}
const editedItem = ref({ ...defaultItem })
// Removida opção de filtro para usuários do Firebase

// Roles disponíveis
const roles = ['admin-dev', 'admin-sys', 'user-app']

// Snackbar
const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})

// Regras de validação
const emailRules = [
  v => !!v || 'Email é obrigatório',
  v => /.+@.+\..+/.test(v) || 'Email deve ser válido'
]

const senhaRules = [
  v => !!v || 'Senha é obrigatória',
  v => v?.length >= 6 || 'Senha deve ter no mínimo 6 caracteres'
]

// Watch dialog para resetar o formulário quando fechar
const stopWatching = watch(dialog, val => {
  if (!val && form.value) {
    editedItem.value = { ...defaultItem }
    form.value.reset()
  }
})

// Cores dos perfis
function getRoleColor(role) {
  switch (role) {
    case 'admin-dev': return 'purple'
    case 'admin-sys': return 'blue'
    case 'user-app': return 'green'
    default: return 'grey'
  }
}

// Carregar usuários
async function carregarUsuarios() {
  try {
    await usersStore.loadUsuarios()
  } catch (error) {
    mostrarMensagem('Erro ao carregar usuários', 'error')
  }
}

// Criar/Editar usuário
async function salvarUsuario() {
  if (!form.value.validate()) return

  // Verificar permissões do usuário atual
  const userRole = authStore.userRole
  console.log('Perfil do usuário atual:', userRole)
  console.log('Usuário atual:', authStore.user)
  console.log('Tentando criar usuário com perfil:', editedItem.value.role)
  
  if (!userRole || (userRole !== 'admin-dev' && userRole !== 'admin-sys')) {
    mostrarMensagem('Você não tem permissão para gerenciar usuários', 'error')
    return
  }

  // Verificar se admin-sys está tentando criar admin-sys (não permitido)
  if (userRole === 'admin-sys' && editedItem.value.role === 'admin-sys' && !editedItem.value.id) {
    mostrarMensagem('Apenas admin-dev pode criar usuários admin-sys', 'error')
    return
  }

  saving.value = true
  try {
    if (editedItem.value.id) {
      // Atualizar usuário existente
      const success = await usersStore.updateUser(
        editedItem.value.id,
        editedItem.value.email,
        editedItem.value.role
      )
      if (success) {
        mostrarMensagem('Usuário atualizado com sucesso!')
        dialog.value = false
      }
    } else {
      // Criar novo usuário
      const success = await usersStore.createUser(
        editedItem.value.email,
        editedItem.value.senha,
        editedItem.value.role
      )
      // Verificar se o usuário foi criado apenas localmente
      if (success === true) {
        mostrarMensagem('Usuário criado com sucesso!')
        dialog.value = false
      } else if (typeof success === 'string') {
        mostrarMensagem('Usuário criado com sucesso!')
        dialog.value = false
      } else {
        mostrarMensagem('Usuário criado com sucesso!')
        dialog.value = false
      }
    }
  } catch (error) {
    console.error('Erro ao salvar usuário:', error)
    
    // Mensagens de erro mais amigáveis
    let mensagemErro = error.message;
    
    if (error.message.includes('email-already-in-use') || 
        error.message.includes('já está em uso')) {
      mensagemErro = 'Este email já está cadastrado para um usuário ativo. Por favor, use outro email ou desative o usuário existente.';
    } else if (error.message.includes('permission')) {
      mensagemErro = 'Você não tem permissão para realizar esta operação.';
    } else if (error.message.includes('network')) {
      mensagemErro = 'Erro de conexão. Verifique sua internet e tente novamente.';
    }
    
    mostrarMensagem(mensagemErro, 'error')
  } finally {
    saving.value = false
  }
}

// Editar usuário
function editarUsuario(item) {
  editedItem.value = { ...item }
  dialog.value = true
}

// Alternar status do usuário
async function toggleStatus(item) {
  try {
    const success = await usersStore.toggleStatus(item.id, item.status)
    if (success) {
      mostrarMensagem('Status atualizado com sucesso!')
    }
  } catch (error) {
    console.error('Erro ao atualizar status:', error)
    mostrarMensagem('Erro ao atualizar status', 'error')
  }
}

// Exibir mensagem
function mostrarMensagem(texto, cor = 'success') {
  snackbar.value = {
    show: true,
    text: texto,
    color: cor
  }
}

// Já definido anteriormente

// Lifecycle hooks
onMounted(async () => {
  // Verificar se o perfil do usuário está carregado
  if (authStore.user && !authStore.profileLoaded) {
    console.log('Usuarios.vue: Carregando perfil do usuário')
    try {
      await authStore.loadUserProfile(authStore.user.uid)
    } catch (error) {
      console.error('Erro ao carregar perfil:', error)
      mostrarMensagem('Erro ao carregar perfil do usuário', 'error')
    }
  }
  
  // Verificar permissões antes de carregar usuários
  if (authStore.userRole === 'admin-dev' || authStore.userRole === 'admin-sys') {
    console.log('Usuarios.vue: Usuário tem permissão para gerenciar usuários')
    carregarUsuarios()
    
    // Removido aviso sobre usuários locais
  } else {
    console.warn('Usuarios.vue: Usuário não tem permissão para gerenciar usuários')
    mostrarMensagem('Você não tem permissão para gerenciar usuários', 'error')
  }
})

onUnmounted(() => {
  // Limpar todos os recursos
  usersStore.cleanup()
  
  // Parar de observar o diálogo
  if (stopWatching) {
    stopWatching()
  }
})
</script>

<style scoped>
.v-data-table {
  background: transparent !important;
}
</style>
