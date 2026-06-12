export function resumoProjeto(
  projeto,
  objetivo,
  statusProjeto,
  focoAtual,
  proximaAcao,
  ultimaIdeia,
  pendencias
) {
  return (
    `PROJETO\n\n` +
    `Nome:\n${projeto || 'Não informado'}\n\n` +
    `Objetivo:\n${objetivo || 'Não informado'}\n\n` +
    `Status:\n${statusProjeto || 'Não definido'}\n\n` +
    `Foco Atual:\n${focoAtual || 'Não definido'}\n\n` +
    `Próxima Ação:\n${proximaAcao || 'Não definida'}\n\n` +
    `Última Ideia:\n${ultimaIdeia || 'Nenhuma'}\n\n` +
    `Pendências:\n${pendencias || 'Nenhuma'}`
  )
}

export function pendenciasProjeto(lista) {
  if (!lista || lista.length === 0) {
    return 'PENDÊNCIAS ATIVAS\n\nNenhuma pendência encontrada.\n\nTotal: 0 pendências.'
  }

  const pendenciasOrdenadas = ordenarPendenciasParaExibicao(lista)

  return (
    'PENDÊNCIAS ATIVAS\n\n' +
    pendenciasOrdenadas
      .map((item, index) => `${index + 1}. ${item.texto}`)
      .join('\n') +
    `\n\nTotal: ${pendenciasOrdenadas.length} pendência${pendenciasOrdenadas.length === 1 ? '' : 's'}.\n\n` +
    `Sugestão:\nComece por ${pendenciasOrdenadas[0].texto}.`
  )
}

export function ordenarPendenciasParaExibicao(lista) {
  if (!Array.isArray(lista)) return []
  return [...lista]
}
