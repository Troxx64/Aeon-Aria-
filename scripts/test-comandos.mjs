import {
  extrairEdicaoMemoria,
  extrairReferenciaId,
  mencionaIdSemNumero,
  resolverPosicaoLista,
  resolverReferenciaLista,
  testarComandosReconhecidos
} from '../src/services/comandos.js'

const resultados = testarComandosReconhecidos()
const falhas = resultados.filter((resultado) => !resultado.passou)

resultados.forEach((resultado) => {
  console.log(`${resultado.passou ? 'OK' : 'FALHOU'}: ${resultado.entrada} -> ${resultado.identificado}`)
})

if (falhas.length > 0) {
  process.exitCode = 1
}

const referencias = [
  ['concluir tarefa 1', '1'],
  ['concluir tarefa ID 1', '1'],
  ['apagar memória 1', '1'],
  ['apagar memória ID 1', '1']
]

referencias.forEach(([entrada, esperado]) => {
  const identificado = extrairReferenciaId(entrada)
  console.log(`${identificado === esperado ? 'OK' : 'FALHOU'}: referência ${entrada} -> ${identificado}`)
  if (identificado !== esperado) process.exitCode = 1
})

const edicao = extrairEdicaoMemoria('editar memória ID 1 para novo texto')
if (edicao?.referencia !== '1' || edicao?.novoTexto !== 'novo texto') {
  console.log('FALHOU: edição com ID opcional')
  process.exitCode = 1
} else {
  console.log('OK: edição com ID opcional')
}

if (!mencionaIdSemNumero('concluir tarefa ID')) {
  console.log('FALHOU: ID sem número')
  process.exitCode = 1
} else {
  console.log('OK: ID sem número')
}

const lista = [{ id: 987, texto: 'Primeiro item' }, { id: 1, texto: 'ID real' }]
if (resolverReferenciaLista(lista, '1')?.texto !== 'ID real') {
  console.log('FALHOU: ID real deve ter precedência')
  process.exitCode = 1
} else if (resolverReferenciaLista([{ id: 987 }, { id: 654 }], '1')?.id !== 987) {
  console.log('FALHOU: posição visível não resolvida')
  process.exitCode = 1
} else {
  console.log('OK: resolução por ID real e posição visível')
}

if (resolverPosicaoLista(lista, '1')?.texto !== 'Primeiro item') {
  console.log('FALHOU: comando item deve priorizar posição visual')
  process.exitCode = 1
} else {
  console.log('OK: comando item prioriza posição visual')
}
