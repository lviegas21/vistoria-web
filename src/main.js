import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { firebaseApp } from './firebase/app'
import router from './router'
import App from './App.vue'
import { useAuthStore } from './stores/auth'

// Vuetify
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import '@mdi/font/css/materialdesignicons.css'

// Exportar para uso global
window.FIREBASE_APP = firebaseApp

// Create Vuetify instance
const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#9C27B0',  // Cor lilás principal
          secondary: '#7B1FA2',
          accent: '#E1BEE7',
        }
      }
    }
  }
})

// Create app
const app = createApp(App)

// Use plugins
const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(vuetify)

// Inicializar o listener de autenticação
const authStore = useAuthStore(pinia)
authStore.initAuthListener()

// Mount app
app.mount('#app')
