export function normalizarComando(texto) {
  return String(texto || '')
    .replace(/[Ææ]/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[?!.,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export const COMANDOS_RECONHECIDOS = [
  { id: 'concluir_pendencia', exemplos: ['concluir tarefa', 'concluir pendência', 'concluir item'], padrao: /^(concluir|finalizar) (tarefa|pendencia|item)(?:\s|$)/ },
  { id: 'apagar_memoria', exemplos: ['apagar memória', 'remover memória'], padrao: /^(apagar|deletar|excluir|remover) memoria(?:\s|$)/ },
  { id: 'editar_memoria', exemplos: ['editar memória'], padrao: /^editar memoria(?:\s|$)/ },
  { id: 'quem_sou_eu', exemplos: ['quem sou eu'], padrao: /^(quem sou eu|meu perfil|mostrar perfil)$/ },
  { id: 'onde_parei', exemplos: ['onde parei'], padrao: /(onde eu parei|onde parei|onde paramos|continuar de onde parei)/ },
  { id: 'linha_do_tempo', exemplos: ['linha do tempo'], padrao: /linha do tempo/ },
  { id: 'proximo_passo', exemplos: ['próximo passo'], padrao: /(proximo passo|o que devo fazer agora|o que fazer agora)/ },
  { id: 'continuar_projeto', exemplos: ['continuar projeto'], padrao: /(continuar projeto|voltar pro projeto|retomar projeto)/ },
  { id: 'resumo_projeto', exemplos: ['resumo do projeto'], padrao: /(resumo do projeto|resumir projeto)/ },
  { id: 'pendencias', exemplos: ['pendências'], padrao: /(pendencias|o que ficou pendente)/ },
  { id: 'prioridades', exemplos: ['prioridades'], padrao: /prioridades/ },
  { id: 'memorias_relacionadas', exemplos: ['memórias relacionadas'], padrao: /(memorias relacionadas|mostrar conexoes)/ }
]

export function identificarComando(texto) {
  const mensagem = normalizarComando(texto)
  return COMANDOS_RECONHECIDOS.find((comando) => comando.padrao.test(mensagem)) || null
}

export function extrairReferenciaId(texto) {
  return normalizarComando(texto).match(/\b(?:id\s*)?(\d+)\b/)?.[1] || null
}

export function mencionaIdSemNumero(texto) {
  return /\bid\b(?!\s*\d)/.test(normalizarComando(texto))
}

export function extrairEdicaoMemoria(texto) {
  const correspondencia = String(texto || '').match(
    /^editar\s+mem[oó]ria\s+(?:id\s*)?(\d+)\s+para\s+(.+)$/i
  )

  if (!correspondencia) return null
  return {
    referencia: correspondencia[1],
    novoTexto: correspondencia[2].trim()
  }
}

export function resolverReferenciaLista(lista, referencia) {
  if (!Array.isArray(lista)) return null

  const porId = lista.find((item) => String(item.id) === String(referencia))
  if (porId) return porId

  const posicao = Number(referencia)
  if (Number.isInteger(posicao) && posicao >= 1 && posicao <= lista.length) {
    return lista[posicao - 1]
  }

  return null
}

export function resolverPosicaoLista(lista, referencia) {
  if (!Array.isArray(lista)) return null

  const posicao = Number(referencia)
  if (!Number.isInteger(posicao) || posicao < 1 || posicao > lista.length) {
    return null
  }

  return lista[posicao - 1]
}

export function testarComandosReconhecidos() {
  const casos = [
    ['concluir tarefa 123', 'concluir_pendencia'],
    ['concluir tarefa ID 1', 'concluir_pendencia'],
    ['concluir pendência revisão', 'concluir_pendencia'],
    ['concluir item 1', 'concluir_pendencia'],
    ['apagar memória 123', 'apagar_memoria'],
    ['apagar memória ID 1', 'apagar_memoria'],
    ['remover memória 123', 'apagar_memoria'],
    ['editar memória 123 para novo texto', 'editar_memoria'],
    ['editar memória ID 1 para novo texto', 'editar_memoria'],
    ['quem sou eu', 'quem_sou_eu'],
    ['onde parei', 'onde_parei'],
    ['linha do tempo', 'linha_do_tempo'],
    ['próximo passo', 'proximo_passo'],
    ['continuar projeto', 'continuar_projeto'],
    ['resumo do projeto', 'resumo_projeto'],
    ['pendências', 'pendencias'],
    ['prioridades', 'prioridades'],
    ['memórias relacionadas', 'memorias_relacionadas'],
    ['lembrar: comprar pão', null],
    ['tenho que testar o app', null],
    ['buscar memória sobre moto', null]
  ]

  return casos.map(([entrada, esperado]) => {
    const identificado = identificarComando(entrada)?.id || null
    return {
      entrada,
      esperado,
      identificado,
      passou: identificado === esperado
    }
  })
}
