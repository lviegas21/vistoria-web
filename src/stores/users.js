import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getAuth, createUserWithEmailAndPassword, signInWithCustomToken, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, onSnapshot, setDoc, getDoc, serverTimestamp } from 'firebase/firestore'
import { initializeApp } from 'firebase/app'
import { firebaseConfig } from '../firebase/config'

export const useUsersStore = defineStore('users', () => {
  const auth = getAuth(window.FIREBASE_APP)
  const db = getFirestore(window.FIREBASE_APP)

  const usuarios = ref([])
  const loading = ref(false)
  const dialog = ref(false)
  let unsubscribe = null

  function setupRealtimeUsers() {
    loading.value = true
    if (unsubscribe) {
      unsubscribe()
    }

    try {
      unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
        usuarios.value = snapshot.docs.map(doc => {
          const data = doc.data()
          return {
            id: doc.id,
            role: data.role || '',
            status: data.status || 'Indefinido',
            ...data
          }
        })
        loading.value = false
      }, (error) => {
        console.error('Erro ao carregar usuários:', error)
        // Fallback para localStorage
        carregarUsuariosDoLocalStorage()
        loading.value = false
      })
    } catch (error) {
      console.error('Erro ao configurar listener:', error)
      // Fallback para localStorage
      carregarUsuariosDoLocalStorage()
      loading.value = false
    }
  }

  // Função para carregar apenas o usuário atual do localStorage
  function carregarUsuariosDoLocalStorage() {
    console.log('Carregando apenas o usuário atual do localStorage')
    // Verificar se há um usuário atual
    const currentUser = auth.currentUser
    if (currentUser && !usuarios.value.find(u => u.id === currentUser.uid)) {
      const uid = currentUser.uid
      const role = localStorage.getItem(`user_role_${uid}`) || 'admin-dev'
      const status = localStorage.getItem(`user_status_${uid}`) || 'Ativo'
      const email = currentUser.email
      
      usuarios.value.push({
        id: uid,
        email,
        role,
        status,
        createdAt: localStorage.getItem(`user_created_${uid}`) || new Date().toISOString()
      })
    }
  }

  async function loadUsuarios() {
    loading.value = true
    try {
      // Carregar apenas do Firebase
      if (!unsubscribe) {
        setupRealtimeUsers()
      }
      
      // Se não houver usuários após um tempo, tentar carregar apenas o usuário atual do localStorage
      setTimeout(() => {
        if (usuarios.value.length === 0) {
          console.warn('Nenhum usuário carregado do Firestore, tentando carregar apenas o usuário atual')
          carregarUsuariosDoLocalStorage()
        }
      }, 2000) // Esperar 2 segundos
    } catch (error) {
      console.error('Erro ao carregar usuários:', error)
      carregarUsuariosDoLocalStorage()
    }
  }

  // Função para criar usuário no Firebase Authentication sem deslogar o usuário atual
  const createUserWithoutSigningIn = async (email, password, userData) => {
    try {
      console.log('Iniciando criação de usuário no Firebase Authentication e Firestore');
      
      // Obter o usuário atual
      const currentUser = auth.currentUser;
      let authUserId = null;
      
      // Criar uma nova instância do Firebase para não interferir na sessão atual
      const secondaryApp = initializeApp(firebaseConfig, 'secondary');
      const secondaryAuth = getAuth(secondaryApp);
      
      try {
        console.log('Tentando criar usuário no Firebase Authentication');
        
        // Criar o usuário no Firebase Authentication usando a instância secundária
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        authUserId = userCredential.user.uid;
        
        console.log(`Usuário criado com sucesso no Firebase Authentication: ${authUserId}`);
        
        // Deslogar da instância secundária para liberar recursos
        await secondaryAuth.signOut();
        secondaryApp.delete().catch(console.error);
      } catch (authError) {
        console.error('Erro ao criar usuário no Firebase Authentication:', authError);
        // Se falhar na autenticação, ainda tentamos criar no Firestore com ID simulado
        authUserId = 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 15);
      }
      
      // Formatar a data no padrão brasileiro
      const dataAtual = new Date();
      const dia = String(dataAtual.getDate()).padStart(2, '0');
      const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
      const ano = dataAtual.getFullYear();
      const dataFormatada = `${dia}/${mes}/${ano}`;
      
      // Criar o documento do usuário no Firestore
      const userDocRef = doc(db, 'users', authUserId);
      await setDoc(userDocRef, {
        email: email,
        role: userData.role || 'user-app',
        status: 'Ativo',
        createdAt: dataFormatada,
        createdBy: currentUser ? currentUser.uid : 'system',
        isSimulated: authUserId.startsWith('user_') // Marcar como simulado apenas se não foi criado no Auth
      });
      
      console.log(`Usuário criado com sucesso no Firestore: ${authUserId}`);
      return authUserId;
    } catch (error) {
      console.error('Erro ao criar usuário no Firebase:', error);
      throw error;
    }
  };

  async function createUser(email, senha, role) {
    loading.value = true
    try {
      console.log(`Iniciando criação de usuário: ${email} com perfil ${role}`)
      
      // Verificar se o email já existe entre usuários ativos
      const usuariosAtivos = usuarios.value.filter(u => 
        u.email && u.email.toLowerCase() === email.toLowerCase() && 
        u.status === 'Ativo'
      );
      
      if (usuariosAtivos.length > 0) {
        console.log(`Email ${email} já está em uso por um usuário ativo:`, usuariosAtivos[0]);
        throw new Error('Email já está em uso por um usuário ativo');
      }
      
      // Verificar se há usuário inativo com este email
      const usuariosInativos = usuarios.value.filter(u => 
        u.email && u.email.toLowerCase() === email.toLowerCase() && 
        u.status === 'Inativo'
      );
      
      if (usuariosInativos.length > 0) {
        const usuarioInativo = usuariosInativos[0];
        console.log(`Encontrado usuário inativo com este email (${usuarioInativo.id}). Reativando...`);
        await toggleStatus(usuarioInativo.id, 'Inativo');
        return usuarioInativo.id;
      }
      
      // Verificar permissões baseadas no papel do usuário atual
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Você precisa estar autenticado para criar usuários');
      }
      
      // Obter o papel do usuário atual - primeiro do Firestore, depois do localStorage como fallback
      let currentUserRole;
      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          currentUserRole = userDoc.data().role;
        }
      } catch (error) {
        console.warn('Erro ao obter papel do usuário do Firestore:', error);
      }
      
      // Fallback para localStorage se não conseguir do Firestore
      if (!currentUserRole) {
        currentUserRole = localStorage.getItem(`user_role_${currentUser.uid}`);
      }
      
      console.log('Papel do usuário atual:', currentUserRole);
      
      // Implementar regras de permissão no front-end
      if (currentUserRole === 'admin-dev') {
        // admin-dev pode criar qualquer tipo de usuário
      } else if (currentUserRole === 'admin-sys' && role === 'admin-dev') {
        throw new Error('Apenas admin-dev pode criar outros admin-dev');
      } else if (currentUserRole !== 'admin-dev' && currentUserRole !== 'admin-sys') {
        throw new Error('Você não tem permissão para criar usuários');
      }
      
      console.log('Usuário atual UID:', currentUser.uid, 'Role:', currentUserRole);
      
      // Formatar a data no padrão brasileiro
      const dataAtual = new Date();
      const dia = String(dataAtual.getDate()).padStart(2, '0');
      const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
      const ano = dataAtual.getFullYear();
      const dataFormatada = `${dia}/${mes}/${ano}`;
      
      try {
        // Não precisamos recarregar a lista de usuários aqui, já verificamos duplicidade antes
        const newUserUid = await createUserWithoutSigningIn(email, senha, {
          role: role,
          createdAt: dataFormatada
        });
        
        console.log('Usuário criado com sucesso no Firebase, UID:', newUserUid);
        
        // Recarregar a lista de usuários para garantir que o novo usuário apareça
        await loadUsuarios();
        
        return newUserUid;
      } catch (error) {
        console.error('Falha ao criar usuário no Firebase:', error);
        throw new Error(`Falha ao criar usuário no Firebase: ${error.message}`);
      }
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function updateUser(id, email, role) {
    loading.value = true
    try {
      try {
        // Tentar atualizar no Firestore
        const userRef = doc(db, 'users', id)
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        await updateDoc(userRef, { 
          email, 
          role,
          updatedAt: dataFormatada
        })
      } catch (firestoreError) {
        console.warn('Erro ao atualizar no Firestore, usando localStorage:', firestoreError)
        // Atualizar no localStorage
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        localStorage.setItem(`user_email_${id}`, email)
        localStorage.setItem(`user_role_${id}`, role)
        localStorage.setItem(`user_updated_${id}`, dataFormatada)
      }
      
      // Atualizar na lista local
      const index = usuarios.value.findIndex(u => u.id === id)
      if (index !== -1) {
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        usuarios.value[index] = {
          ...usuarios.value[index],
          email,
          role,
          updatedAt: dataFormatada
        }
      }
      
      dialog.value = false
      return true
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  async function toggleStatus(id, currentStatus) {
    loading.value = true
    try {
      const novoStatus = currentStatus === 'Ativo' ? 'Inativo' : 'Ativo'
      
      try {
        // Tentar atualizar no Firestore
        const userRef = doc(db, 'users', id)
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        await updateDoc(userRef, { 
          status: novoStatus,
          updatedAt: dataFormatada
        })
      } catch (firestoreError) {
        console.warn('Erro ao atualizar status no Firestore, usando localStorage:', firestoreError)
        // Atualizar no localStorage
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        localStorage.setItem(`user_status_${id}`, novoStatus)
        localStorage.setItem(`user_updated_${id}`, dataFormatada)
      }
      
      // Atualizar na lista local
      const index = usuarios.value.findIndex(u => u.id === id)
      if (index !== -1) {
        const dataAtual = new Date()
        const dia = String(dataAtual.getDate()).padStart(2, '0')
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
        const ano = dataAtual.getFullYear()
        const dataFormatada = `${dia}/${mes}/${ano}`
        
        usuarios.value[index] = {
          ...usuarios.value[index],
          status: novoStatus,
          updatedAt: dataFormatada
        }
      }
      
      return true
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  function cleanup() {
    if (unsubscribe) {
      console.log('Limpando listener de usuários')
      unsubscribe()
      unsubscribe = null
    }
  }

  return {
    usuarios,
    loading,
    dialog,
    loadUsuarios,
    createUser,
    updateUser,
    toggleStatus,
    cleanup
  }
})
