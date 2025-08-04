import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/firebase/app'
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore'

export const useFormulariosStore = defineStore('formularios', () => {
  // Estado
  const secoes = ref([])
  const perguntas = ref([])
  const carregando = ref(false)
  const erro = ref(null)

  // Getters
  const secoesOrdenadas = computed(() => {
    return [...secoes.value].sort((a, b) => a.ordem - b.ordem)
  })

  const perguntasPorSecao = computed(() => {
    const resultado = {}
    perguntas.value.forEach(pergunta => {
      if (!resultado[pergunta.secaoId]) {
        resultado[pergunta.secaoId] = []
      }
      resultado[pergunta.secaoId].push(pergunta)
    })
    
    // Ordenar perguntas por ordem dentro de cada seção
    Object.keys(resultado).forEach(secaoId => {
      resultado[secaoId].sort((a, b) => a.ordem - b.ordem)
    })
    
    return resultado
  })

  // Inicialização de coleções
  // Inicialização de coleções sem criar documentos de exemplo
  async function inicializarColecoes() {
    try {
      // Apenas tenta acessar as coleções para verificar/forçar criação implícita pelo Firestore
      await getDocs(collection(db, 'secoes'))
      await getDocs(collection(db, 'perguntas'))
      return true
    } catch (e) {
      console.error('Erro ao inicializar coleções:', e)
      return false
    }
  }
    /*
    try {
      // Verificar se as coleções existem e criar documentos iniciais se necessário
      const secoesRef = collection(db, 'secoes')
      const secoesSnapshot = await getDocs(secoesRef)
      
      if (secoesSnapshot.empty) {
        // Coleção vazia; manter assim (não criar exemplo)
          ativa: true,
          dataCriacao: serverTimestamp()
        })
      }
      
      const perguntasRef = collection(db, 'perguntas')
      const perguntasSnapshot = await getDocs(perguntasRef)
      
      if (perguntasSnapshot.empty) {
        // Obter o ID da seção recém-criada
        const secoesSnapshotAtualizada = await getDocs(secoesRef)
        const secaoId = secoesSnapshotAtualizada.docs[0].id
        
        console.log('Criando coleção de perguntas com documento inicial...')
        // Criar um documento inicial para estabelecer a coleção
        await addDoc(perguntasRef, {
          texto: 'Pergunta de exemplo',
          tipo: 'vistoria',
          instrucoes: 'Instruções de exemplo',
          secaoId: secaoId,
          ordem: 1,
          obrigatoria: true,
          ativa: true,
          opcoes: [
            { valor: 'C', texto: 'C - Conforme' },
            { valor: 'NC', texto: 'NC - Não Conforme' },
            { valor: 'NA', texto: 'NA - Não se Aplica' },
            { valor: 'CR', texto: 'CR - Corrigido' }
          ],
          dataCriacao: serverTimestamp()
        })
      }
      
      return true
*/

  // Ações
  async function carregarSecoes() {
    carregando.value = true
    erro.value = null
    
    try {
      // Verificar permissões primeiro
      const temPermissao = await verificarPermissoes()
      
      if (temPermissao) {
        // Tentar inicializar coleções primeiro
        await inicializarColecoes()
        
        const secoesRef = collection(db, 'secoes')
        const secoesQuery = query(secoesRef, orderBy('ordem'))
        const snapshot = await getDocs(secoesQuery)
        
        secoes.value = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id // garante que o id do documento prevaleça
        }))
        
        // Salvar no localStorage como backup
        salvarLocalStorage()
      } else {
        // Tentar carregar do localStorage como fallback
        const dadosCarregados = carregarLocalStorage()
        if (!dadosCarregados) {
          erro.value = 'Sem permissões para acessar dados e nenhum backup local disponível.'
        } else {
          console.log('Usando dados do localStorage devido a restrições de permissão')
        }
      }
    } catch (e) {
      console.error('Erro ao carregar seções:', e)
      erro.value = 'Falha ao carregar seções. Tentando usar dados locais...'
      
      // Tentar carregar do localStorage como último recurso
      carregarLocalStorage()
    } finally {
      carregando.value = false
    }
  }

  async function carregarPerguntas() {
    carregando.value = true
    erro.value = null
    
    try {
      // Verificar permissões primeiro
      const temPermissao = await verificarPermissoes()
      
      if (temPermissao) {
        // Garantir que as coleções estejam inicializadas
        await inicializarColecoes()
        
        const perguntasRef = collection(db, 'perguntas')
        const snapshot = await getDocs(perguntasRef)
        
        perguntas.value = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id // garante que o id verdadeiro não seja sobrescrito
        }))
        
        // Salvar no localStorage como backup
        salvarLocalStorage()
      } else {
        // Tentar carregar do localStorage como fallback
        const dadosCarregados = carregarLocalStorage()
        if (!dadosCarregados) {
          erro.value = 'Sem permissões para acessar dados e nenhum backup local disponível.'
        } else {
          console.log('Usando dados do localStorage devido a restrições de permissão')
        }
      }
    } catch (e) {
      console.error('Erro ao carregar perguntas:', e)
      erro.value = 'Falha ao carregar perguntas. Tentando usar dados locais...'
      
      // Tentar carregar do localStorage como último recurso
      carregarLocalStorage()
    } finally {
      carregando.value = false
    }
  }

  async function adicionarSecao(secao) {
    carregando.value = true
    erro.value = null
    
    try {
      // Determinar a próxima ordem
      let novaOrdem = 1
      if (secoes.value.length > 0) {
        const maxOrdem = Math.max(...secoes.value.map(s => s.ordem || 0))
        novaOrdem = maxOrdem + 1
      }
      
      // Garantir que não salvemos campo id dentro do documento
      const { id: _ignored, ...camposSecao } = secao
      const novaSecao = {
        ...camposSecao,
        ordem: novaOrdem,
        ativa: secao.ativa !== undefined ? secao.ativa : true,
        gestorId: secao.gestorId || null,
        dataCriacao: serverTimestamp()
      }
      
      const docRef = await addDoc(collection(db, 'secoes'), novaSecao)
      
      // Adicionar ao estado local
      secoes.value.push({
        id: docRef.id,
        ...novaSecao
      })
      
      return docRef.id
    } catch (e) {
      console.error('Erro ao adicionar seção:', e)
      erro.value = 'Falha ao adicionar seção. Verifique sua conexão e permissões.'
      return null
    } finally {
      carregando.value = false
    }
  }

  async function atualizarSecao(id, dados) {
    carregando.value = true
    erro.value = null
    
    try {
      const secaoRef = doc(db, 'secoes', id)
      // Remover eventual campo id em dados
      const { id: _ignored2, ...dadosLimpos } = dados
      await updateDoc(secaoRef, {
        ...dadosLimpos,
        dataAtualizacao: serverTimestamp()
      })
      
      // Atualizar no estado local
      const index = secoes.value.findIndex(s => s.id === id)
      if (index !== -1) {
        secoes.value[index] = {
          ...secoes.value[index],
          ...dados
        }
      }
      
      return true
    } catch (e) {
      console.error('Erro ao atualizar seção:', e)
      erro.value = 'Falha ao atualizar seção. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function removerSecao(id) {
    console.log('Chamada removerSecao com:', id, typeof id)
    // Garantir que seja uma string simples, evitando Proxies/Refs
    if (typeof id !== 'string') {
      id = id && typeof id === 'object' ? id.id || '' : String(id || '')
    }
    if (!id) {
      console.warn('ID recebido é inválido:', id)

      throw new Error('ID de seção inválido')
    }
    carregando.value = true
    erro.value = null
    
    try {
      // Verificar se existem perguntas associadas a esta seção
      const perguntasAssociadas = perguntas.value.filter(p => p.secaoId === id)
      
      // Remover perguntas associadas em cascata
      if (perguntasAssociadas.length > 0) {
        const deletions = perguntasAssociadas.map(p => deleteDoc(doc(db, 'perguntas', p.id)))
        await Promise.all(deletions)
        // Atualizar estado local das perguntas
        perguntas.value = perguntas.value.filter(p => p.secaoId !== id)
      }

      // Agora remover a própria seção
      await deleteDoc(doc(db, 'secoes', id))
      
      // Remover do estado local de seções
      secoes.value = secoes.value.filter(s => s.id !== id)
      
      return true
    } catch (e) {
      console.error('Erro ao remover seção:', e)
      erro.value = e.message || 'Falha ao remover seção. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function adicionarPergunta(pergunta) {
    carregando.value = true
    erro.value = null
    
    try {
      // Verificar se a seção existe
      const secaoRef = doc(db, 'secoes', pergunta.secaoId)
      const secaoDoc = await getDoc(secaoRef)
      
      if (!secaoDoc.exists()) {
        throw new Error('A seção selecionada não existe.')
      }
      
      // Determinar a próxima ordem dentro da seção
      const perguntasNaSecao = perguntas.value.filter(p => p.secaoId === pergunta.secaoId)
      let novaOrdem = 1
      
      if (perguntasNaSecao.length > 0) {
        const maxOrdem = Math.max(...perguntasNaSecao.map(p => p.ordem || 0))
        novaOrdem = maxOrdem + 1
      }
      
      // Remover campo id caso venha nulo para não sobrescrever
      const { id: _ignoredPerg, ...dadosPergunta } = pergunta
      const novaPergunta = {
        ...dadosPergunta,
        ordem: novaOrdem,
        ativa: true,
        dataCriacao: serverTimestamp()
      }
      
      const docRef = await addDoc(collection(db, 'perguntas'), novaPergunta)
      
      // Adicionar ao estado local (id depois para garantir)
      perguntas.value.push({
        ...novaPergunta,
        id: docRef.id
      })
      
      return docRef.id
    } catch (e) {
      console.error('Erro ao adicionar pergunta:', e)
      erro.value = e.message || 'Falha ao adicionar pergunta. Verifique sua conexão e permissões.'
      return null
    } finally {
      carregando.value = false
    }
  }

  async function atualizarPergunta(id, dados) {
    carregando.value = true
    erro.value = null
    
    try {
      const perguntaRef = doc(db, 'perguntas', id)
      // Remover eventual campo id
      const { id: _ignoredP2, ...dadosLimpos } = dados
      await updateDoc(perguntaRef, {
        ...dadosLimpos,
        dataAtualizacao: serverTimestamp()
      })
      
      // Atualizar no estado local
      const index = perguntas.value.findIndex(p => p.id === id)
      if (index !== -1) {
        perguntas.value[index] = {
          ...perguntas.value[index],
          ...dados
        }
      }
      
      return true
    } catch (e) {
      console.error('Erro ao atualizar pergunta:', e)
      erro.value = 'Falha ao atualizar pergunta. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function removerPergunta(id) {
    if (typeof id !== 'string') {
      id = id && typeof id === 'object' ? id.id || '' : String(id || '')
    }
    if (!id) {
      console.warn('ID de pergunta inválido:', id)
      throw new Error('ID de pergunta inválido')
    }
    carregando.value = true
    erro.value = null
    
    try {
      await deleteDoc(doc(db, 'perguntas', id))
      
      // Remover do estado local
      perguntas.value = perguntas.value.filter(p => p.id !== id)
      
      return true
    } catch (e) {
      console.error('Erro ao remover pergunta:', e)
      erro.value = 'Falha ao remover pergunta. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function reordenarSecoes(novaOrdem) {
    carregando.value = true
    erro.value = null
    
    try {
      // Atualizar cada seção com sua nova ordem
      const atualizacoes = novaOrdem.map(async (item, index) => {
        const secaoRef = doc(db, 'secoes', item.id)
        return updateDoc(secaoRef, { ordem: index + 1 })
      })
      
      await Promise.all(atualizacoes)
      
      // Atualizar estado local
      secoes.value = secoes.value.map(secao => {
        const novoItem = novaOrdem.find(item => item.id === secao.id)
        if (novoItem) {
          return {
            ...secao,
            ordem: novaOrdem.findIndex(item => item.id === secao.id) + 1
          }
        }
        return secao
      })
      
      return true
    } catch (e) {
      console.error('Erro ao reordenar seções:', e)
      erro.value = 'Falha ao reordenar seções. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  async function reordenarPerguntas(secaoId, novaOrdem) {
    carregando.value = true
    erro.value = null
    
    try {
      // Atualizar cada pergunta com sua nova ordem
      const atualizacoes = novaOrdem.map(async (item, index) => {
        const perguntaRef = doc(db, 'perguntas', item.id)
        return updateDoc(perguntaRef, { ordem: index + 1 })
      })
      
      await Promise.all(atualizacoes)
      
      // Atualizar estado local
      perguntas.value = perguntas.value.map(pergunta => {
        if (pergunta.secaoId === secaoId) {
          const novoItem = novaOrdem.find(item => item.id === pergunta.id)
          if (novoItem) {
            return {
              ...pergunta,
              ordem: novaOrdem.findIndex(item => item.id === pergunta.id) + 1
            }
          }
        }
        return pergunta
      })
      
      return true
    } catch (e) {
      console.error('Erro ao reordenar perguntas:', e)
      erro.value = 'Falha ao reordenar perguntas. Verifique sua conexão e permissões.'
      return false
    } finally {
      carregando.value = false
    }
  }

  // Métodos de fallback usando localStorage
  function salvarLocalStorage() {
    try {
      localStorage.setItem('formularios_secoes', JSON.stringify(secoes.value))
      localStorage.setItem('formularios_perguntas', JSON.stringify(perguntas.value))
      console.log('Dados salvos no localStorage como fallback')
    } catch (e) {
      console.error('Erro ao salvar no localStorage:', e)
    }
  }

  function carregarLocalStorage() {
    try {
      const secoesLocal = localStorage.getItem('formularios_secoes')
      const perguntasLocal = localStorage.getItem('formularios_perguntas')
      
      if (secoesLocal) {
        secoes.value = JSON.parse(secoesLocal)
        console.log('Seções carregadas do localStorage')
      }
      
      if (perguntasLocal) {
        perguntas.value = JSON.parse(perguntasLocal)
        console.log('Perguntas carregadas do localStorage')
      }
      
      return (secoesLocal && perguntasLocal)
    } catch (e) {
      console.error('Erro ao carregar do localStorage:', e)
      return false
    }
  }

  // Método para verificar permissões
  async function verificarPermissoes() {
    try {
      // Tentar acessar as coleções para verificar permissões
      const secoesRef = collection(db, 'secoes')
      await getDocs(secoesRef)
      return true
    } catch (e) {
      console.warn('Permissões insuficientes para acessar Firestore:', e)
      return false
    }
  }

  return {
    secoes,
    perguntas,
    carregando,
    erro,
    secoesOrdenadas,
    perguntasPorSecao,
    carregarSecoes,
    carregarPerguntas,
    adicionarSecao,
    atualizarSecao,
    removerSecao,
    adicionarPergunta,
    atualizarPergunta,
    removerPergunta,
    reordenarSecoes,
    reordenarPerguntas,
    salvarLocalStorage,
    carregarLocalStorage,
    verificarPermissoes,
    inicializarColecoes
  }
})
