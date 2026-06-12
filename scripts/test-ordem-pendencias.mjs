import { resolverPosicaoLista } from '../src/services/comandos.js'
import { ordenarPendenciasParaExibicao } from '../src/services/projeto.js'

const pendenciasInternas = [
  { id: 101, texto: 'validar memória contextual' },
  { id: 102, texto: 'implementar comandos em lote' },
  { id: 103, texto: 'corrigir duplicidade' },
  { id: 104, texto: 'tenho que revisar duplicidade semântica' }
]

const pendenciasExibidas = ordenarPendenciasParaExibicao(pendenciasInternas)
const primeiroItem = resolverPosicaoLista(pendenciasExibidas, '1')

console.log('Item exibido como 1:', pendenciasExibidas[0].texto)
console.log('Item resolvido pelo comando:', primeiroItem?.texto)

if (primeiroItem?.id !== pendenciasExibidas[0].id) {
  console.log('FALHOU: posição exibida e posição resolvida são diferentes')
  process.exitCode = 1
} else {
  console.log('OK: concluir item 1 corresponde ao item exibido como 1')
}
