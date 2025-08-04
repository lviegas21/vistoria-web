import { defineStore } from 'pinia'
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  signOut,
  createUserWithEmailAndPassword,
  onAuthStateChanged
} from 'firebase/auth'
import { doc, setDoc, getDoc, getFirestore, collection } from 'firebase/firestore'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    userRole: localStorage.getItem('userRole') || null,
    loading: false,
    error: null,
    profileLoaded: localStorage.getItem('profileLoaded') === 'true'
  }),

  actions: {
    async login(email, password) {
      this.loading = true
      this.error = null
      this.profileLoaded = false
      
      try {
        const auth = getAuth(window.FIREBASE_APP)
        const { user } = await signInWithEmailAndPassword(auth, email, password)
        this.user = user
        
        // Persistir usuário no localStorage
        localStorage.setItem('user', JSON.stringify({
          uid: user.uid,
          email: user.email,
          emailVerified: user.emailVerified,
          displayName: user.displayName,
          photoURL: user.photoURL
        }))
        
        // Carregar perfil do usuário
        await this.loadUserProfile(user.uid)
        
        return user
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    
    // Inicializar listener de autenticação
    initAuthListener() {
      const auth = getAuth(window.FIREBASE_APP)
      
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          // Usuário está logado
          this.user = user
          
          // Persistir usuário no localStorage
          localStorage.setItem('user', JSON.stringify({
            uid: user.uid,
            email: user.email,
            emailVerified: user.emailVerified,
            displayName: user.displayName,
            photoURL: user.photoURL
          }))
          
          // Carregar perfil se ainda não estiver carregado
          if (!this.profileLoaded) {
            await this.loadUserProfile(user.uid)
          }
        } else {
          // Usuário está deslogado
          this.user = null
          this.userRole = null
          this.profileLoaded = false
          
          // Limpar localStorage
          localStorage.removeItem('user')
          localStorage.removeItem('userRole')
          localStorage.removeItem('profileLoaded')
        }
      })
    },
    
    async loadUserProfile(uid) {
      if (!uid && this.user) {
        uid = this.user.uid
      }
      
      if (!uid) {
        console.error('UID não fornecido para loadUserProfile')
        return false
      }
      
      console.log('Carregando perfil para UID:', uid)
      
      try {
        const db = getFirestore(window.FIREBASE_APP)
        const userDoc = await getDoc(doc(db, 'users', uid))
        
        if (userDoc.exists()) {
          const userData = userDoc.data()
          this.userRole = userData.role || null
          console.log('Perfil carregado do Firestore:', this.userRole)
          this.profileLoaded = true
          
          // Persistir no localStorage
          localStorage.setItem('userRole', this.userRole)
          localStorage.setItem('profileLoaded', 'true')
          
          return true
        } else {
          // Se o documento não existir, tentar criar
          return await this.createUserProfile(uid)
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error)
        return await this.createUserProfile(uid)
      }
    },
    
    async createUserProfile(uid) {
      if (!uid && this.user) {
        uid = this.user.uid
      }
      
      if (!uid) {
        console.error('UID não fornecido para createUserProfile')
        return false
      }
      
      // Verificar se é o primeiro usuário
      const isFirstUser = localStorage.getItem('firstUserCreated') !== 'true'
      const role = isFirstUser ? 'admin-dev' : 'user-app'
      
      if (isFirstUser) {
        localStorage.setItem('firstUserCreated', 'true')
      }
      
      // Salvar no localStorage
      localStorage.setItem(`user_role_${uid}`, role)
      localStorage.setItem(`user_status_${uid}`, 'Ativo')
      localStorage.setItem(`user_email_${uid}`, this.user?.email || '')
      localStorage.setItem(`user_created_${uid}`, new Date().toISOString())
      
      // Persistir no localStorage global
      localStorage.setItem('userRole', role)
      localStorage.setItem('profileLoaded', 'true')
      
      this.userRole = role
      
      console.log(`Perfil criado como ${role} para UID:`, uid)
      
      // Tentar várias abordagens para salvar no Firestore
      let firestoreSuccess = false;
      
      try {
        // Abordagem 1: Usar setDoc diretamente
        const db = getFirestore(window.FIREBASE_APP)
        await setDoc(doc(db, 'users', uid), {
          email: this.user?.email || '',
          role: role,
          status: 'Ativo',
          createdAt: new Date().toISOString()
        })
        console.log('Perfil salvo no Firestore com sucesso (Abordagem 1)')
        firestoreSuccess = true;
      } catch (error1) {
        console.warn('Erro na Abordagem 1:', error1)
        
        try {
          // Abordagem 2: Usar collection e addDoc
          const db = getFirestore(window.FIREBASE_APP)
          const usersRef = collection(db, 'users');
          const docRef = doc(usersRef, uid);
          await setDoc(docRef, {
            email: this.user?.email || '',
            role: role,
            status: 'Ativo',
            createdAt: new Date().toISOString()
          });
          console.log('Perfil salvo no Firestore com sucesso (Abordagem 2)')
          firestoreSuccess = true;
        } catch (error2) {
          console.warn('Erro na Abordagem 2:', error2)
        }
      }
      
      if (!firestoreSuccess) {
        console.warn('Não foi possível salvar perfil no Firestore, usando localStorage como fallback')
      }
      
      this.profileLoaded = true
      return true
    },

    async logout() {
      const auth = getAuth(window.FIREBASE_APP)
      await signOut(auth)
      this.user = null
      this.userRole = null
      this.profileLoaded = false
      
      // Limpar localStorage
      localStorage.removeItem('user')
      localStorage.removeItem('userRole')
      localStorage.removeItem('profileLoaded')
    },

    async createUser(email, password, role) {
      if (this.userRole !== 'admin-dev' && role === 'admin-sys') {
        throw new Error('Apenas admin-dev pode criar usuários admin-sys')
      }

      if (!['admin-sys', 'user-app'].includes(role)) {
        throw new Error('Role inválida')
      }

      const auth = getAuth(window.FIREBASE_APP)
      const { user } = await createUserWithEmailAndPassword(auth, email, password)
      
      const db = getFirestore(window.FIREBASE_APP)
      await setDoc(doc(db, 'users', user.uid), {
        email,
        role,
        createdAt: new Date().toISOString()
      })

      return user
    }
  }
})
