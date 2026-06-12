export function criarEvento(tipo, descricao, texto = '') {
  return {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    data: new Date().toISOString(),
    tipo,
    descricao,
    texto: texto || extrairTextoAtividade(descricao)
  }
}

export function obterUltimosEventos(eventos, limite = 5) {
  if (!Array.isArray(eventos)) return []

  return [...eventos]
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, limite)
}

const PALAVRAS_COMUNS = new Set([
  'a', 'ao', 'as', 'de', 'da', 'do', 'e', 'em', 'o', 'os', 'para', 'por',
  'pro', 'que', 'um', 'uma'
])

function palavrasRelevantes(texto) {
  return String(texto || '')
    .replace(/[Ææ]/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((palavra) => palavra.length > 1 && !PALAVRAS_COMUNS.has(palavra))
}

function extrairTextoAtividade(descricao) {
  return String(descricao || '').replace(/^[^:]+:\s*/, '').trim()
}

const TIPOS_ATIVIDADE_RELEVANTE = new Set([
  'pendencia',
  'pendencia_concluida',
  'memoria',
  'memoria_editada',
  'projeto',
  'continuacao_projeto'
])

export function obterUltimaAtividadeRelevante(eventos) {
  return obterUltimosEventos(eventos, eventos?.length || 0)
    .find((evento) => TIPOS_ATIVIDADE_RELEVANTE.has(evento.tipo)) || null
}

export function obterPendenciasRelacionadas(atividade, pendencias, limite = 3) {
  if (!atividade || !Array.isArray(pendencias)) return []

  const palavrasAtividade = new Set(
    palavrasRelevantes(atividade.texto || atividade.descricao)
  )

  return pendencias
    .filter((pendencia) => pendencia.status !== 'concluida')
    .map((pendencia, indice) => ({
      pendencia,
      indice,
      pontuacao: palavrasRelevantes(pendencia.texto)
        .filter((palavra) => palavrasAtividade.has(palavra))
        .length
    }))
    .filter((resultado) => resultado.pontuacao > 0)
    .sort((a, b) => b.pontuacao - a.pontuacao || b.indice - a.indice)
    .slice(0, limite)
    .map((resultado) => resultado.pendencia)
}

export function statusDaAtividade(atividade, memorias) {
  if (!atividade) return 'Não identificado'

  const memoriaRelacionada = Array.isArray(memorias)
    ? memorias.find((memoria) =>
      palavrasRelevantes(memoria.texto).join(' ') ===
      palavrasRelevantes(atividade.texto || atividade.descricao).join(' ')
    )
    : null

  if (atividade.tipo === 'pendencia_concluida' || memoriaRelacionada?.status === 'concluida') {
    return 'Concluída'
  }
  if (atividade.tipo === 'pendencia' || memoriaRelacionada?.categoria === 'tarefas') {
    return 'Pendente'
  }
  if (atividade.tipo === 'projeto' || atividade.tipo === 'continuacao_projeto') {
    return 'Em andamento'
  }
  return 'Registrada'
}

function pesoPrioridade(tarefa) {
  const prioridade = String(tarefa.prioridade || '').toLowerCase()
  const texto = palavrasRelevantes(tarefa.texto).join(' ')

  if (prioridade === 'alta' || prioridade === 'urgente') return 45
  if (prioridade === 'media' || prioridade === 'média') return 24
  if (prioridade === 'baixa') return 2
  if (/\burgente\b|\bprioridade\b|\bimportante\b/.test(texto)) return 40
  return 0
}

export function sugerirProximoPasso(tarefas, contexto = {}) {
  if (!Array.isArray(tarefas)) return null

  const abertas = tarefas.filter((tarefa) => tarefa.status !== 'concluida')
  const eventosRecentes = obterUltimosEventos(contexto.eventos || [], 5)
  const palavrasContexto = new Set(palavrasRelevantes([
    contexto.projeto,
    contexto.focoAtual,
    contexto.proximaAcao,
    ...eventosRecentes.map((evento) => evento.descricao)
  ].filter(Boolean).join(' ')))
  const palavrasProximaAcao = new Set(palavrasRelevantes(contexto.proximaAcao))

  return abertas
    .map((tarefa, indice) => {
      const palavrasTarefa = palavrasRelevantes(tarefa.texto)
      const correspondenciasContexto = palavrasTarefa.filter((palavra) =>
        palavrasContexto.has(palavra)
      ).length
      const correspondenciasProximaAcao = palavrasTarefa.filter((palavra) =>
        palavrasProximaAcao.has(palavra)
      ).length

      return {
        tarefa,
        pontuacao:
          pesoPrioridade(tarefa) +
          correspondenciasProximaAcao * 6 +
          correspondenciasContexto * 2 +
          indice / Math.max(abertas.length, 1)
      }
    })
    .sort((a, b) => b.pontuacao - a.pontuacao)[0]?.tarefa || null
}

export function formatarEvento(evento) {
  const data = new Date(evento.data)
  const dataFormatada = data.toLocaleDateString('pt-BR')
  const horaFormatada = data.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })

  return `${dataFormatada} ${horaFormatada} — ${evento.descricao}`
}
