<script setup>
import { useAuthStore } from './stores/auth'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAuth, onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, getFirestore } from 'firebase/firestore'

const authStore = useAuthStore()
const router = useRouter()

// Verifica se o usuário está autenticado
const isLoggedIn = computed(() => {
  return !!authStore.user
})

const menuItems = computed(() => [
  { title: 'Vistorias', icon: 'mdi-clipboard-check-outline', to: '/vistorias' },
  { title: 'Usuários', icon: 'mdi-account-group-outline', to: '/usuarios' },
  { title: 'Formulários', icon: 'mdi-form-select', to: '/formularios' },
  { title: 'Gestores', icon: 'mdi-account-tie', to: '/gestores' }
])

const drawer = ref(true) // Controla se a sidebar está visível ou não
const rail = ref(false) // Controla se a sidebar está no modo compacto (apenas ícones)
const debugInfo = ref(null)
const showDebug = ref(false)

// Função para alternar o modo da sidebar entre expandido e compacto
const toggleSidebarMode = () => {
  rail.value = !rail.value
}

// Informações de debug para ajudar a diagnosticar problemas
const userStatus = computed(() => {
  return {
    authenticated: !!authStore.user,
    uid: authStore.user?.uid || 'não autenticado',
    email: authStore.user?.email || 'não disponível',
    role: authStore.userRole || 'não definido',
    profileLoaded: authStore.profileLoaded,
    localStorageRole: authStore.user ? localStorage.getItem(`user_role_${authStore.user.uid}`) : null
  }
})

async function checkFirestoreDocument() {
  if (!authStore.user) return 'Usuário não autenticado'
  
  try {
    const db = getFirestore(window.FIREBASE_APP)
    const userDoc = await getDoc(doc(db, 'users', authStore.user.uid))
    
    if (userDoc.exists()) {
      return {
        exists: true,
        data: userDoc.data()
      }
    } else {
      return {
        exists: false,
        message: 'Documento não existe no Firestore'
      }
    }
  } catch (error) {
    return {
      exists: false,
      error: error.message
    }
  }
}

async function toggleDebug() {
  showDebug.value = !showDebug.value
  if (showDebug.value) {
    debugInfo.value = {
      user: userStatus.value,
      firestoreDoc: await checkFirestoreDocument()
    }
  }
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}

// Carregar perfil do usuário quando o app inicializa
onMounted(() => {
  console.log('App.vue montado, verificando autenticação')
  const auth = getAuth(window.FIREBASE_APP)
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      console.log('Usuário autenticado no App.vue:', user.email)
      if (!authStore.profileLoaded) {
        console.log('Carregando perfil do usuário no App.vue')
        await authStore.loadUserProfile(user.uid)
      }
    } else {
      console.log('Usuário não autenticado no App.vue')
    }
  })
})

async function forceCreateProfile() {
  if (!authStore.user) {
    alert('Usuário não autenticado')
    return
  }
  
  try {
    await authStore.createUserProfile(authStore.user.uid)
    alert('Perfil criado/atualizado com sucesso')
    debugInfo.value = {
      user: userStatus.value,
      firestoreDoc: await checkFirestoreDocument()
    }
  } catch (error) {
    alert(`Erro ao criar perfil: ${error.message}`)
  }
}
</script>

<template>
  <v-app>
    <!-- Layout completo apenas para usuários autenticados -->
    <template v-if="isLoggedIn">
      <!-- App Bar moderno com elevação e gradiente -->  
      <v-app-bar
        elevation="4"
        :elevation-on-scroll="true"
        color="primary"
        dark
        density="comfortable"
      >
      <v-app-bar-nav-icon @click="toggleSidebarMode()" variant="text"></v-app-bar-nav-icon>
      
      <v-toolbar-title class="text-h5 font-weight-bold">
        <v-icon icon="mdi-clipboard-check-outline" class="mr-2"></v-icon>
        Checkpoint Admin
      </v-toolbar-title>
      
      <v-spacer></v-spacer>
      
      <!-- Notificações -->  
      <v-menu>
        <template v-slot:activator="{ props }">
          <v-btn icon v-bind="props" class="mx-1">
            <v-badge
              color="error"
              content="2"
              dot
            >
              <v-icon>mdi-bell-outline</v-icon>
            </v-badge>
          </v-btn>
        </template>
        <v-card min-width="300" class="pa-2">
          <v-card-title class="text-subtitle-1">Notificações</v-card-title>
          <v-card-text class="pa-0">
            <v-list density="compact" class="pa-0">
              <v-list-item
                prepend-icon="mdi-alert-circle-outline"
                title="Nova vistoria adicionada"
                subtitle="Há 5 minutos"
              ></v-list-item>
              <v-divider></v-divider>
              <v-list-item
                prepend-icon="mdi-account-plus-outline"
                title="Novo usuário registrado"
                subtitle="Há 1 hora"
              ></v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-menu>
      
      <!-- Debug -->  
      <v-btn icon class="mx-1" @click="toggleDebug">
        <v-icon>mdi-bug-outline</v-icon>
      </v-btn>
      
      <!-- Perfil e Logout -->  
      <v-menu>
        <template v-slot:activator="{ props }">
          <v-btn icon v-bind="props" class="ml-1">
            <v-avatar size="36" color="purple-lighten-4">
              <span class="text-caption font-weight-bold">{{ authStore.user?.email?.charAt(0).toUpperCase() || 'U' }}</span>
            </v-avatar>
          </v-btn>
        </template>
        <v-card min-width="200">
          <v-list>
            <v-list-item>
              <template v-slot:prepend>
                <v-avatar size="40" color="primary">
                  <span class="text-h6 font-weight-bold white--text">{{ authStore.user?.email?.charAt(0).toUpperCase() || 'U' }}</span>
                </v-avatar>
              </template>
              <v-list-item-title>{{ authStore.user?.email || 'Usuário' }}</v-list-item-title>
              <v-list-item-subtitle>{{ authStore.userRole || 'Carregando...' }}</v-list-item-subtitle>
            </v-list-item>
            <v-divider></v-divider>
            <v-list-item prepend-icon="mdi-account-outline" title="Perfil"></v-list-item>
            <v-list-item prepend-icon="mdi-cog-outline" title="Configurações"></v-list-item>
            <v-divider></v-divider>
            <v-list-item prepend-icon="mdi-logout" title="Sair" @click="handleLogout"></v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-app-bar>

    <!-- Navigation Drawer moderno com efeitos de hover -->  
    <v-navigation-drawer
      v-model="drawer"
      :rail="rail"
      permanent
      elevation="3"
      color="background"
      border="none"
    >
      <v-list-item
        :prepend-avatar="authStore.user?.photoURL || null"
        class="py-3"
        :title="rail ? '' : (authStore.user?.email || 'Usuário')"
        :subtitle="rail ? '' : (authStore.userRole || 'Carregando...')"
      >
        <template v-slot:append>
          <v-btn
            variant="text"
            :icon="rail ? 'mdi-chevron-right' : 'mdi-chevron-left'"
            @click.stop="toggleSidebarMode()"
          ></v-btn>
        </template>
        <template v-slot:prepend>
          <v-avatar v-if="!authStore.user?.photoURL" color="primary" class="text-white">
            <span>{{ authStore.user?.email?.charAt(0).toUpperCase() || 'U' }}</span>
          </v-avatar>
        </template>
      </v-list-item>

      <v-divider></v-divider>

      <v-list nav>
        <v-list-item 
          v-for="item in menuItems" 
          :key="item.title"
          :to="item.to" 
          :title="rail ? '' : item.title"
          rounded="xl"
          class="mb-1"
          @click="$event.stopPropagation()"
        >
          <template v-slot:prepend>
            <v-icon :icon="item.icon"></v-icon>
          </template>
        </v-list-item>
      </v-list>
      
      <!-- Seção inferior -->  
      <template v-slot:append>
        <div class="pa-2">
          <v-btn
            block
            color="primary"
            variant="tonal"
            class="mb-2"
          >
            <template v-slot:prepend>
              <v-icon icon="mdi-help-circle-outline"></v-icon>
            </template>
            <span v-if="!rail">Ajuda</span>
          </v-btn>
        </div>
      </template>
    </v-navigation-drawer>

    <v-main class="bg-grey-lighten-4">
      <v-container fluid class="pa-4">
        <!-- Breadcrumbs -->  
        <v-breadcrumbs :items="['Vistorias', 'Atual']" class="pa-0 mb-4">
          <template v-slot:divider>
            <v-icon icon="mdi-chevron-right"></v-icon>
          </template>
        </v-breadcrumbs>
        
        <!-- Dialog de Debug -->  
        <v-dialog v-model="showDebug" max-width="800px" transition="dialog-bottom-transition">
          <v-card>
            <v-toolbar color="primary" dark>
              <v-toolbar-title class="text-h6">
                <v-icon start>mdi-bug-outline</v-icon>
                Informações de Debug
              </v-toolbar-title>
              <v-spacer></v-spacer>
              <v-btn icon @click="showDebug = false">
                <v-icon>mdi-close</v-icon>
              </v-btn>
            </v-toolbar>
            <v-card-text>
              <v-alert v-if="!userStatus.authenticated" type="error" dense>
                Usuário não autenticado
              </v-alert>
              
              <v-alert v-if="userStatus.authenticated && !userStatus.role" type="warning" dense>
                Perfil não carregado corretamente
              </v-alert>
              
              <v-list>
                <v-list-item>
                  <v-list-item-title>UID:</v-list-item-title>
                  <v-list-item-subtitle>{{ userStatus.uid }}</v-list-item-subtitle>
                </v-list-item>
                
                <v-list-item>
                  <v-list-item-title>Email:</v-list-item-title>
                  <v-list-item-subtitle>{{ userStatus.email }}</v-list-item-subtitle>
                </v-list-item>
                
                <v-list-item>
                  <v-list-item-title>Role:</v-list-item-title>
                  <v-list-item-subtitle>{{ userStatus.role }}</v-list-item-subtitle>
                </v-list-item>
                
                <v-list-item>
                  <v-list-item-title>Profile Loaded:</v-list-item-title>
                  <v-list-item-subtitle>{{ userStatus.profileLoaded ? 'Sim' : 'Não' }}</v-list-item-subtitle>
                </v-list-item>
                
                <v-list-item>
                  <v-list-item-title>LocalStorage Role:</v-list-item-title>
                  <v-list-item-subtitle>{{ userStatus.localStorageRole || 'Não definido' }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
              
              <v-divider class="my-4"></v-divider>
              
              <h3>Documento no Firestore:</h3>
              <pre v-if="debugInfo?.firestoreDoc">{{ JSON.stringify(debugInfo.firestoreDoc, null, 2) }}</pre>
              
              <v-btn color="primary" class="mt-4" @click="forceCreateProfile">
                Forçar Criação/Atualização do Perfil
              </v-btn>
            </v-card-text>
            <v-card-actions>
              <v-spacer></v-spacer>
              <v-btn color="primary" variant="outlined" @click="showDebug = false">
                <v-icon start>mdi-close</v-icon>
                Fechar
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
        
        <!-- Conteúdo principal -->  
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </v-container>
      
      <!-- Footer -->  
      <v-footer app color="white" border class="d-flex justify-space-between pa-4">
        <div>
          <span class="text-caption text-medium-emphasis">Checkpoint Admin &copy; {{ new Date().getFullYear() }}</span>
        </div>
        <div>
          <span class="text-caption text-medium-emphasis">v1.0.0</span>
        </div>
      </v-footer>
    </v-main>
    </template>
    
    <!-- Layout simples para páginas de autenticação (sem navbar/sidebar) -->
    <template v-else>
      <v-main class="login-background">
        <router-view />
      </v-main>
    </template>
  </v-app>
</template>

<style>
.login-background {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%);
}
</style>
