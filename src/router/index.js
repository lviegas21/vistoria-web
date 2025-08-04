import { createRouter, createWebHistory } from 'vue-router'
import { getAuth, onAuthStateChanged } from 'firebase/auth'
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/',
    redirect: '/vistorias'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/vistorias',
    name: 'Vistorias',
    component: () => import('../views/Vistorias.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/usuarios',
    name: 'Usuarios',
    component: () => import('../views/Usuarios.vue'),
    meta: { requiresAuth: true, requiresAdminDev: true }
  },
  {
    path: '/formularios',
    name: 'Formularios',
    component: () => import('../views/Formularios.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/gestores',
    name: 'Gestores',
    component: () => import('../views/Gestores.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard
let authInitialized = false
let currentUser = null

onAuthStateChanged(getAuth(window.FIREBASE_APP), (user) => {
  currentUser = user
  authInitialized = true
})

// Verificar autenticação antes de cada navegação
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
  
  // Verificar se o usuário está autenticado
  if (requiresAuth && !authStore.user) {
    console.log('Router: Usuário não autenticado, redirecionando para login')
    next('/login')
    return
  }
  
  // Se o usuário já está autenticado e tenta acessar a página de login, redirecionar para home
  if (to.path === '/login' && authStore.user) {
    console.log('Router: Usuário já autenticado, redirecionando para home')
    next('/')
    return
  }
  
  // Se o usuário está autenticado mas o perfil não foi carregado
  if (authStore.user && !authStore.profileLoaded) {
    console.log('Router: Perfil não carregado, carregando agora...')
    try {
      await authStore.loadUserProfile(authStore.user.uid)
    } catch (error) {
      console.error('Erro ao carregar perfil no router:', error)
    }
  }
  
  // Verificar se o usuário tem permissão de admin
  if (requiresAdmin) {
    console.log('Router: Verificando permissões de admin, role atual:', authStore.userRole)
    if (authStore.userRole !== 'admin-dev' && authStore.userRole !== 'admin-sys') {
      console.warn('Router: Acesso negado, role insuficiente:', authStore.userRole)
      next('/')
      return
    }
  }
  
  next()
})

export default router
