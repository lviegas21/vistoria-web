import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getFirestore, collection, query, orderBy, onSnapshot, doc, getDoc, setDoc, updateDoc, where, Timestamp } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

export const useVistoriasStore = defineStore('vistorias', () => {
  // Estado
  const db = getFirestore()
  const auth = getAuth()
  const vistorias = ref([])
  const loading = ref(false)
  const unsubscribe = ref(null)
  const filterStatus = ref('Todos')
  const filterPeriodo = ref('Último mês')
  const dataInicio = ref('')
  const dataFim = ref('')
  const search = ref('')

  // Getters
  const filteredVistorias = computed(() => {
    let result = [...vistorias.value]
    
    // Aplicar filtro de status
    if (filterStatus.value !== 'Todos') {
      result = result.filter(v => v.status === filterStatus.value)
    }
    
    // Aplicar filtro de período
    if (filterPeriodo.value !== 'Todos') {
      const hoje = new Date()
      let dataLimite = new Date()
      
      switch (filterPeriodo.value) {
        case 'Hoje':
          dataLimite.setHours(0, 0, 0, 0)
          break
        case 'Última semana':
          dataLimite.setDate(hoje.getDate() - 7)
          break
        case 'Último mês':
          dataLimite.setMonth(hoje.getMonth() - 1)
          break
        case 'Personalizado':
          if (dataInicio.value) {
            dataLimite = new Date(dataInicio.value)
          }
          break
      }
      
      // Função auxiliar para converter datas no formato brasileiro para objeto Date
      const parseDate = (dateStr) => {
        if (!dateStr) return null
        
        // Caso 1: Data já está no formato brasileiro (DD/MM/AAAA)
        if (typeof dateStr === 'string' && dateStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          const partes = dateStr.split('/')
          const dia = parseInt(partes[0], 10)
          const mes = parseInt(partes[1], 10) - 1 // Mês em JS é 0-indexed
          const ano = parseInt(partes[2], 10)
          
          const dataObj = new Date(ano, mes, dia)
          if (!isNaN(dataObj.getTime())) {
            return dataObj
          }
        }
        
        // Caso 2: Timestamp do Firestore
        if (dateStr && typeof dateStr.toDate === 'function') {
          return dateStr.toDate()
        }
        
        // Caso 3: Tentar converter normalmente
        const dataObj = new Date(dateStr)
        if (!isNaN(dataObj.getTime())) {
          return dataObj
        }
        
        console.warn('Formato de data não reconhecido:', dateStr)
        return null
      }
      
      result = result.filter(v => {
        const dataVistoria = parseDate(v.data)
        if (!dataVistoria) return false
        
        if (filterPeriodo.value === 'Personalizado' && dataFim.value) {
          const fim = parseDate(dataFim.value)
          if (fim) {
            fim.setHours(23, 59, 59, 999) // Final do dia
            return dataVistoria >= dataLimite && dataVistoria <= fim
          }
        }
        return dataVistoria >= dataLimite
      })
    }
    
    // Aplicar busca textual
    if (search.value) {
      const searchLower = search.value.toLowerCase()
      result = result.filter(v => 
        v.local?.toLowerCase().includes(searchLower) ||
        v.responsavel?.toLowerCase().includes(searchLower) ||
        v.status?.toLowerCase().includes(searchLower)
      )
    }
    
    return result
  })

  // Actions
  async function loadVistorias() {
    if (unsubscribe.value) {
      unsubscribe.value()
      unsubscribe.value = null
    }
    
    loading.value = true
    console.log('Carregando vistorias do Firestore...')
    
    try {
      // Verificar se temos dados no localStorage primeiro
      loadFromLocalStorage()
      
      // Configurar query do Firestore
      const vistoriasRef = collection(db, 'vistorias')
      const q = query(vistoriasRef, orderBy('data', 'desc'))
      
      // Usar onSnapshot para atualizações em tempo real
      unsubscribe.value = onSnapshot(q, (querySnapshot) => {
        const vistoriasData = querySnapshot.docs.map(doc => {
          const data = doc.data()
          
          // Tratamento de datas
          if (data.data) {
            // Caso 1: Se for um Timestamp do Firestore, converter para formato brasileiro
            if (data.data instanceof Timestamp) {
              const date = data.data.toDate()
              const dia = String(date.getDate()).padStart(2, '0')
              const mes = String(date.getMonth() + 1).padStart(2, '0')
              const ano = date.getFullYear()
              data.data = `${dia}/${mes}/${ano}`
            }
            // Caso 2: Se for uma string, verificar se já está no formato brasileiro
            else if (typeof data.data === 'string') {
              // Se não estiver no formato DD/MM/AAAA, não modificar
              // Isso preserva as datas que já estão no formato correto
              console.log('Data recebida como string:', data.data)
            }
          }
          
          return {
            id: doc.id,
            ...data
          }
        })
        
        console.log(`Recebidas ${vistoriasData.length} vistorias do Firestore`)
        
        // Atualizar estado e localStorage
        vistorias.value = vistoriasData
        saveToLocalStorage(vistoriasData)
      }, (error) => {
        console.error('Erro ao observar vistorias:', error)
        loadFromLocalStorage() // Garantir que temos dados do localStorage em caso de erro
      })
    } catch (error) {
      console.error('Erro ao configurar listener de vistorias:', error)
      loadFromLocalStorage() // Carregar do localStorage em caso de erro
    } finally {
      loading.value = false
    }
  }
  
  function loadFromLocalStorage() {
    try {
      const storedVistorias = []
      
      // Buscar todas as vistorias do localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key.startsWith('vistoria_')) {
          try {
            const vistoriaData = JSON.parse(localStorage.getItem(key))
            storedVistorias.push(vistoriaData)
          } catch (e) {
            console.warn(`Erro ao parsear vistoria do localStorage: ${key}`, e)
          }
        }
      }
      
      if (storedVistorias.length > 0) {
        console.log(`Carregadas ${storedVistorias.length} vistorias do localStorage`)
        
        // Ordenar por data decrescente
        storedVistorias.sort((a, b) => new Date(b.data) - new Date(a.data))
        
        // Atualizar estado apenas se não tivermos dados do Firestore
        if (vistorias.value.length === 0) {
          vistorias.value = storedVistorias
        }
      }
    } catch (error) {
      console.error('Erro ao carregar vistorias do localStorage:', error)
    }
  }
  
  function saveToLocalStorage(vistoriasData) {
    try {
      // Limpar vistorias antigas do localStorage
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i)
        if (key.startsWith('vistoria_')) {
          localStorage.removeItem(key)
        }
      }
      
      // Salvar novas vistorias
      vistoriasData.forEach(vistoria => {
        localStorage.setItem(`vistoria_${vistoria.id}`, JSON.stringify(vistoria))
      })
      
      console.log(`Salvas ${vistoriasData.length} vistorias no localStorage`)
    } catch (error) {
      console.error('Erro ao salvar vistorias no localStorage:', error)
    }
  }
  
  async function updateVistoria(id, data) {
    try {
      const vistoriaRef = doc(db, 'vistorias', id)
      await updateDoc(vistoriaRef, data)
      console.log('Vistoria atualizada com sucesso:', id)
      return true
    } catch (error) {
      console.error('Erro ao atualizar vistoria:', error)
      
      // Atualizar no localStorage como fallback
      try {
        const vistoriaKey = `vistoria_${id}`
        const vistoriaData = JSON.parse(localStorage.getItem(vistoriaKey) || '{}')
        const updatedData = { ...vistoriaData, ...data }
        localStorage.setItem(vistoriaKey, JSON.stringify(updatedData))
        
        // Atualizar no estado local também
        const index = vistorias.value.findIndex(v => v.id === id)
        if (index !== -1) {
          vistorias.value[index] = { ...vistorias.value[index], ...data }
        }
        
        console.log('Vistoria atualizada no localStorage:', id)
        return true
      } catch (localError) {
        console.error('Erro ao atualizar vistoria no localStorage:', localError)
        return false
      }
    }
  }
  
  function setFilters(status, periodo, inicio, fim, searchText) {
    filterStatus.value = status || 'Todos'
    filterPeriodo.value = periodo || 'Último mês'
    dataInicio.value = inicio || ''
    dataFim.value = fim || ''
    search.value = searchText || ''
  }
  
  function resetFilters() {
    filterStatus.value = 'Todos'
    filterPeriodo.value = 'Último mês'
    dataInicio.value = ''
    dataFim.value = ''
    search.value = ''
  }
  
  // Limpar listener ao desmontar
  function cleanup() {
    if (unsubscribe.value) {
      unsubscribe.value()
      unsubscribe.value = null
      console.log('Listener de vistorias removido')
    }
  }

  return {
    vistorias,
    loading,
    filterStatus,
    filterPeriodo,
    dataInicio,
    dataFim,
    search,
    filteredVistorias,
    loadVistorias,
    updateVistoria,
    setFilters,
    resetFilters,
    cleanup
  }
})
