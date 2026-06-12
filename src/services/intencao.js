const VERBOS_DE_ACAO = [
  'testar',
  'validar',
  'corrigir',
  'revisar',
  'finalizar',
  'implementar',
  'ajustar',
  'verificar',
  'concluir'
]

export function pareceTarefaCurta(texto) {
  const mensagem = String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

  if (/^(concluir|finalizar)\s+(tarefa|pendencia|item)\b/.test(mensagem)) return false

  return VERBOS_DE_ACAO.some((verbo) =>
    mensagem === verbo || mensagem.startsWith(`${verbo} `)
  )
}
