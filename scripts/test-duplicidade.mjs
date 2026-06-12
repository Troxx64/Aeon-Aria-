import {
  encontrarMemoriaSemelhante,
  normalizarParaDuplicidade
} from '../src/services/memoria.js'

const memorias = [
  { id: 1, texto: 'onde eu parei', categoria: 'tarefas', status: 'ativa' },
  { id: 2, texto: 'comprar graxa para corrente da moto', categoria: 'tarefas', status: 'ativa' }
]

const semelhante = encontrarMemoriaSemelhante(
  'tenho que testar o card onde parei urgente',
  memorias
)
const diferente = encontrarMemoriaSemelhante(
  'validar automação industrial',
  memorias
)
const prioridadeExistente = {
  id: 3,
  texto: 'tenho que validar memória contextual',
  categoria: 'tarefas',
  status: 'ativa'
}
const prioridadeDuplicada = 'preciso validar a memória contextual hoje'
const prioridadeSemelhante = encontrarMemoriaSemelhante(
  prioridadeDuplicada,
  [...memorias, prioridadeExistente]
)
const prioridadeNormalizada = normalizarParaDuplicidade(prioridadeDuplicada)
let prioridadesDaInterface = []

function simularCriacaoPelaInterface(texto) {
  const existente = encontrarMemoriaSemelhante(texto, prioridadesDaInterface)
  if (existente) return existente

  prioridadesDaInterface = [
    ...prioridadesDaInterface,
    {
      id: prioridadesDaInterface.length + 1,
      texto,
      categoria: 'tarefas',
      status: 'ativa'
    }
  ]

  return null
}

simularCriacaoPelaInterface(prioridadeExistente.texto)
const duplicidadeNaInterface = simularCriacaoPelaInterface(prioridadeDuplicada)

console.log('Normalizado:', normalizarParaDuplicidade('tenho que testar o card onde parei urgente'))
console.log(`${semelhante?.id === 1 ? 'OK' : 'FALHOU'}: duplicidade semântica identificada`)
console.log(`${diferente === null ? 'OK' : 'FALHOU'}: assunto diferente não bloqueado`)
console.log(`${prioridadeNormalizada === 'memoria contextual' ? 'OK' : 'FALHOU'}: prioridade normalizada -> ${prioridadeNormalizada}`)
console.log(`${prioridadeSemelhante?.id === 3 ? 'OK' : 'FALHOU'}: prioridade duplicada identificada`)
console.log(`${prioridadesDaInterface.length === 1 && duplicidadeNaInterface ? 'OK' : 'FALHOU'}: fluxo sequencial mantém uma prioridade`)

if (
  semelhante?.id !== 1 ||
  diferente !== null ||
  prioridadeNormalizada !== 'memoria contextual' ||
  prioridadeSemelhante?.id !== 3 ||
  prioridadesDaInterface.length !== 1 ||
  !duplicidadeNaInterface
) {
  process.exitCode = 1
}
