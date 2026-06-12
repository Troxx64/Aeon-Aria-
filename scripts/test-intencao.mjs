import { pareceTarefaCurta } from '../src/services/intencao.js'

const casos = [
  ['testar login', true],
  ['validar memória contextual', true],
  ['corrigir duplicidade', true],
  ['revisar comandos ID', true],
  ['finalizar card de pendências', true],
  ['implementar busca', true],
  ['ajustar parser', true],
  ['verificar timeline', true],
  ['concluir documentação', true],
  ['concluir tarefa 1', false],
  ['concluir item 1', false],
  ['finalizar pendência ID 1', false],
  ['quem sou eu', false]
]

let falhou = false

casos.forEach(([entrada, esperado]) => {
  const resultado = pareceTarefaCurta(entrada)
  const passou = resultado === esperado
  console.log(`${passou ? 'OK' : 'FALHOU'}: ${entrada} -> ${resultado}`)
  if (!passou) falhou = true
})

if (falhou) process.exitCode = 1
