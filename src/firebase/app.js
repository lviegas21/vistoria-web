import { initializeApp, getApps } from 'firebase/app'
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { firebaseConfig } from './config'

// Garantir instância única do Firebase
let firebaseApp
if (!getApps().length) {
  firebaseApp = initializeApp(firebaseConfig)
  
  // Configurar persistência para LOCAL
  // Isso garante que o usuário permaneça logado mesmo após fechar o navegador
  const auth = getAuth(firebaseApp)
  setPersistence(auth, browserLocalPersistence)
    .then(() => {
      console.log('Persistência configurada com sucesso: LOCAL')
    })
    .catch((error) => {
      console.error('Erro ao configurar persistência:', error)
    })
} else {
  firebaseApp = getApps()[0]
}

// Inicializar Firestore
const db = getFirestore(firebaseApp)

export { firebaseApp, db }
