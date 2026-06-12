import {
  obterPendenciasRelacionadas,
  obterUltimaAtividadeRelevante,
  statusDaAtividade
} from '../src/services/timeline.js'

const eventos = [
  {
    id: 1,
    data: '2026-06-12T08:00:00.000Z',
    tipo: 'pendencia',
    descricao: 'Pendência criada: testar card de pendências',
    texto: 'testar card de pendências'
  },
  {
    id: 2,
    data: '2026-06-12T09:00:00.000Z',
    tipo: 'memoria_editada',
    descricao: 'Memória editada: validar memória contextual',
    texto: 'validar memória contextual'
  }
]

const pendencias = [
  { id: 10, texto: 'revisar memória contextual', categoria: 'tarefas', status: 'ativa' },
  { id: 11, texto: 'comprar graxa para moto', categoria: 'tarefas', status: 'ativa' }
]

const ultima = obterUltimaAtividadeRelevante(eventos)
const relacionadas = obterPendenciasRelacionadas(ultima, pendencias)
const statusPendente = statusDaAtividade(eventos[0], [
  { texto: 'testar card de pendências', categoria: 'tarefas', status: 'ativa' }
])
const statusConcluido = statusDaAtividade(
  { tipo: 'pendencia_concluida', texto: 'testar card de pendências' },
  []
)

console.log(`${ultima?.id === 2 ? 'OK' : 'FALHOU'}: última atividade relevante`)
console.log(`${relacionadas[0]?.id === 10 ? 'OK' : 'FALHOU'}: pendência relacionada`)
console.log(`${statusPendente === 'Pendente' ? 'OK' : 'FALHOU'}: status pendente`)
console.log(`${statusConcluido === 'Concluída' ? 'OK' : 'FALHOU'}: status concluído`)

if (
  ultima?.id !== 2 ||
  relacionadas[0]?.id !== 10 ||
  statusPendente !== 'Pendente' ||
  statusConcluido !== 'Concluída'
) {
  process.exitCode = 1
}
