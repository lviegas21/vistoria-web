<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="6" lg="4">
        <v-card class="elevation-8" rounded="lg">
          <div class="d-flex flex-column align-center py-8 bg-primary rounded-t-lg">
            <v-avatar size="80" color="white" class="mb-4">
              <v-icon size="48" color="primary">mdi-clipboard-check-outline</v-icon>
            </v-avatar>
            <h1 class="text-h4 font-weight-bold text-white mb-1">Checkpoint Admin</h1>
            <span class="text-subtitle-2 text-white text-opacity-75">Sistema de Gestão de Vistorias</span>
          </div>
          
          <v-card-text class="pa-6">
            <h2 class="text-h6 font-weight-medium mb-6 text-center">Faça login para continuar</h2>
            
            <v-form @submit.prevent="handleLogin" ref="form">
              <v-text-field
                v-model="email"
                label="Email"
                name="email"
                prepend-inner-icon="mdi-email-outline"
                type="email"
                variant="outlined"
                color="primary"
                class="mb-2"
                :rules="[rules.required, rules.email]"
                required
                autofocus
              />
              <v-text-field
                v-model="password"
                label="Senha"
                name="password"
                prepend-inner-icon="mdi-lock-outline"
                type="password"
                variant="outlined"
                color="primary"
                :rules="[rules.required]"
                required
                @keyup.enter="handleLogin"
              />
              
              <v-alert
                v-if="authStore.error"
                type="error"
                variant="tonal"
                class="mt-4 mb-4"
                icon="mdi-alert-circle"
                density="compact"
                closable
              >
                {{ authStore.error }}
              </v-alert>
              
              <v-btn
                color="primary"
                size="large"
                block
                class="mt-6"
                :loading="authStore.loading"
                @click="handleLogin"
                elevation="1"
              >
                <v-icon start>mdi-login</v-icon>
                Entrar
              </v-btn>
            </v-form>
          </v-card-text>
          
          <v-card-actions class="pa-6 pt-0 d-flex justify-center">
            <v-btn variant="text" color="primary" size="small" prepend-icon="mdi-help-circle-outline">
              Precisa de ajuda?
            </v-btn>
          </v-card-actions>
        </v-card>
        
        <div class="text-center mt-6 text-caption text-grey">
          &copy; {{ new Date().getFullYear() }} Checkpoint Admin | Todos os direitos reservados
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const form = ref(null)

const email = ref('')
const password = ref('')

// Regras de validação
const rules = {
  required: v => !!v || 'Campo obrigatório',
  email: v => /.+@.+\..+/.test(v) || 'Email inválido'
}

const handleLogin = async () => {
  // Validar formulário antes de enviar
  const { valid } = await form.value?.validate() || { valid: true }
  
  if (valid) {
    try {
      await authStore.login(email.value, password.value)
      router.push('/')
    } catch (error) {
      console.error('Erro no login:', error)
    }
  }
}
</script>


