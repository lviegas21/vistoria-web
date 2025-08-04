<template>
  <v-container fluid>
    <v-row>
      <!-- Card de Total de Vistorias -->
      <v-col cols="12" md="4">
        <v-card>
          <v-card-text>
            <div class="text-h6 mb-2">Total de Vistorias</div>
            <div class="text-h4">{{ totalVistorias }}</div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Card de Vistorias do Mês -->
      <v-col cols="12" md="4">
        <v-card>
          <v-card-text>
            <div class="text-h6 mb-2">Vistorias este Mês</div>
            <div class="text-h4">{{ vistoriasMes }}</div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Card de Usuários Ativos -->
      <v-col cols="12" md="4">
        <v-card>
          <v-card-text>
            <div class="text-h6 mb-2">Usuários Ativos</div>
            <div class="text-h4">{{ usuariosAtivos }}</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Gráfico de Vistorias por Dia -->
    <v-row class="mt-4">
      <v-col cols="12">
        <v-card>
          <v-card-title>Vistorias por Dia</v-card-title>
          <v-card-text>
            <canvas ref="chartCanvas"></canvas>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Últimas Vistorias -->
    <v-row class="mt-4">
      <v-col cols="12">
        <v-card>
          <v-card-title>Últimas Vistorias</v-card-title>
          <v-card-text>
            <v-table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Local</th>
                  <th>Responsável</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="vistoria in ultimasVistorias" :key="vistoria.id">
                  <td>{{ formatDate(vistoria.data) }}</td>
                  <td>{{ vistoria.local }}</td>
                  <td>{{ vistoria.responsavel }}</td>
                  <td>
                    <v-chip
                      :color="getStatusColor(vistoria.status)"
                      size="small"
                    >
                      {{ vistoria.status }}
                    </v-chip>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { collection, query, orderBy, limit, getDocs, getFirestore } from 'firebase/firestore'
import Chart from 'chart.js/auto'

// Dados mockados (substitua por dados reais do Firestore)
const totalVistorias = ref(0)
const vistoriasMes = ref(0)
const usuariosAtivos = ref(0)
const ultimasVistorias = ref([])
const chartCanvas = ref(null)

// Formata a data para exibição
const formatDate = (date) => {
  if (!date) return ''
  
  try {
    // Caso 1: Data já está no formato brasileiro (DD/MM/AAAA)
    if (typeof date === 'string' && date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      // Validar se a data é válida
      const partes = date.split('/')
      const dia = parseInt(partes[0], 10)
      const mes = parseInt(partes[1], 10) - 1 // Mês em JS é 0-indexed
      const ano = parseInt(partes[2], 10)
      
      // Criar data explicitamente no formato correto
      const dataObj = new Date(ano, mes, dia)
      
      // Verificar se a data é válida
      if (!isNaN(dataObj.getTime())) {
        // A data já está no formato desejado, retornar como está
        return date
      }
    }
    
    // Caso 2: Data é um timestamp do Firestore
    if (date && typeof date.toDate === 'function') {
      return date.toDate().toLocaleDateString('pt-BR')
    }
    
    // Caso 3: Tentar converter normalmente
    const dataObj = new Date(date)
    if (!isNaN(dataObj.getTime())) {
      return dataObj.toLocaleDateString('pt-BR')
    }
    
    console.warn('Formato de data não reconhecido:', date)
    return date || ''
  } catch (error) {
    console.error('Erro ao formatar data:', error)
    return date || ''
  }
}

// Define a cor do status
const getStatusColor = (status) => {
  const colors = {
    'Concluída': 'success',
    'Em andamento': 'warning',
    'Pendente': 'error'
  }
  return colors[status] || 'grey'
}

// Carrega os dados do Firestore
const loadData = async () => {
  const db = getFirestore()
  
  try {
    // Carregar últimas vistorias
    const vistoriasRef = collection(db, 'vistorias')
    const q = query(vistoriasRef, orderBy('data', 'desc'), limit(5))
    const querySnapshot = await getDocs(q)
    
    ultimasVistorias.value = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    // Atualizar contadores
    totalVistorias.value = querySnapshot.size
    
    // Contar vistorias do mês atual
    vistoriasMes.value = querySnapshot.docs.filter(doc => {
      const data = doc.data().data
      const hoje = new Date()
      
      // Converter data no formato brasileiro (DD/MM/AAAA) para objeto Date
      let dataVistoria
      
      if (typeof data === 'string' && data.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        // Data no formato brasileiro DD/MM/AAAA
        const partes = data.split('/')
        const dia = parseInt(partes[0], 10)
        const mes = parseInt(partes[1], 10) - 1 // Mês em JS é 0-indexed
        const ano = parseInt(partes[2], 10)
        dataVistoria = new Date(ano, mes, dia)
      } else if (data instanceof Timestamp) {
        // Timestamp do Firestore
        dataVistoria = data.toDate()
      } else {
        // Tentar converter normalmente
        dataVistoria = new Date(data)
      }
      
      // Verificar se a data é válida
      if (isNaN(dataVistoria.getTime())) {
        console.warn('Data inválida:', data)
        return false
      }
      
      return dataVistoria.getMonth() === hoje.getMonth() &&
             dataVistoria.getFullYear() === hoje.getFullYear()
    }).length

    // Criar gráfico
    createChart()
  } catch (error) {
    console.error('Erro ao carregar dados:', error)
  }
}

// Cria o gráfico de vistorias
const createChart = () => {
  if (chartCanvas.value) {
    new Chart(chartCanvas.value, {
      type: 'line',
      data: {
        labels: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'],
        datasets: [{
          label: 'Vistorias',
          data: [12, 19, 3, 5, 2],
          borderColor: '#9C27B0',
          tension: 0.1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'top',
          },
          title: {
            display: true,
            text: 'Vistorias da Semana'
          }
        }
      }
    })
  }
}

onMounted(() => {
  loadData()
})
</script>
