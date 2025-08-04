import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/firebase/app'
import { 
  collection, 
  doc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore'

export const useGestoresStore = defineStore('gestores', () => {
  // Estado
  const gestores = ref([])
  const carregando = ref(false)
  const erro = ref(null)

  // Getters
  const gestoresAtivos = computed(() => {
    return gestores.value.filter(gestor => gestor.ativo)
  })

  const gestoresOrdenados = computed(() => {
    return [...gestores.value].sort((a, b) => a.nome.localeCompare(b.nome))
  })

  // Salvar no localStorage como fallback
  function salvarLocalStorage() {
    try {
      localStorage.setItem('checkpoint_gestores', JSON.stringify(gestores.value))
    } catch (e) {
      console.error('Erro ao salvar gestores no localStorage:', e)
    }
  }

  // Carregar do localStorage como fallback
  function carregarLocalStorage() {
    try {
      const dados = localStorage.getItem('checkpoint_gestores')
      if (dados) {
        gestores.value = JSON.parse(dados)
        return true
      }
      return false
    } catch (e) {
      console.error('Erro ao carregar gestores do localStorage:', e)
      return false
    }
  }

  // Ações
  async function carregarGestores() {
    carregando.value = true
    erro.value = null
    
    try {
      const gestoresRef = collection(db, 'gestores')
      const gestoresQuery = query(gestoresRef, orderBy('nome'))
      const snapshot = await getDocs(gestoresQuery)
      
      gestores.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      
      // Salvar no localStorage como backup
      salvarLocalStorage()
      return true
    } catch (e) {
      console.error('Erro ao carregar gestores:', e)
      erro.value = 'Falha ao carregar gestores. Tentando usar dados locais...'
      
      // Tentar carregar do localStorage como último recurso
      return carregarLocalStorage()
    } finally {
      carregando.value = false
    }
  }

  async function adicionarGestor(gestor) {
    carregando.value = true
    erro.value = null
    
    try {
      const novoGestor = {
        nome: gestor.nome,
        ativo: gestor.ativo
      }
      
      const docRef = await addDoc(collection(db, 'gestores'), novoGestor)
      
      // Adicionar ao estado local
      gestores.value.push({
        id: docRef.id,
        ...novoGestor
      })
      
      // Atualizar localStorage
      salvarLocalStorage()
      
      return docRef.id
    } catch (e) {
      console.error('Erro ao adicionar gestor:', e)
      erro.value = 'Falha ao adicionar gestor'
      return null
    } finally {
      carregando.value = false
    }
  }

  async function atualizarGestor(gestor) {
    carregando.value = true
    erro.value = null
    
    try {
      const { id } = gestor
      
      // Apenas nome e status
      const dadosGestor = {
        nome: gestor.nome,
        ativo: gestor.ativo
      }
      
      await updateDoc(doc(db, 'gestores', id), dadosGestor)
      
      // Atualizar no estado local
      const index = gestores.value.findIndex(g => g.id === id)
      if (index !== -1) {
        gestores.value[index] = { 
          id,
          nome: gestor.nome,
          ativo: gestor.ativo
        }
      }
      
      // Atualizar localStorage
      salvarLocalStorage()
      
      return true
    } catch (e) {
      console.error('Erro ao atualizar gestor:', e)
      erro.value = 'Falha ao atualizar gestor'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function removerGestor(id) {
    carregando.value = true
    erro.value = null
    
    try {
      await deleteDoc(doc(db, 'gestores', id))
      
      // Remover do estado local
      gestores.value = gestores.value.filter(g => g.id !== id)
      
      // Atualizar localStorage
      salvarLocalStorage()
      
      return true
    } catch (e) {
      console.error('Erro ao remover gestor:', e)
      erro.value = 'Falha ao remover gestor'
      return false
    } finally {
      carregando.value = false
    }
  }

  return {
    gestores,
    gestoresAtivos,
    gestoresOrdenados,
    carregando,
    erro,
    carregarGestores,
    adicionarGestor,
    atualizarGestor,
    removerGestor
  }
})
