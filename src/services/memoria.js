export function formatarData(dataISO) {
  if (!dataISO) return ''

  const data = new Date(dataISO)

  return (
    data.toLocaleDateString('pt-BR') +
    ' ' +
    data.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  )
}

export function formatarMemorias(lista) {
  if (!lista || lista.length === 0) {
    return 'Nenhuma memória encontrada.'
  }

  return lista
    .map((memoria, index) => {
      const status =
        memoria.status === 'concluida'
          ? ' ✅'
          : ''

      return (
        `${index + 1}. [ID: ${memoria.id}] ` +
        `[${memoria.categoria}] ` +
        `${memoria.texto}` +
        `${status}` +
        `\n${formatarData(memoria.criadoEm)}`
      )
    })
    .join('\n\n')
}

export function memoriasAtivas(memorias) {
  return memorias.filter(
    (m) => m.status !== 'concluida'
  )
}

export function memoriasConcluidas(memorias) {
  return memorias.filter(
    (m) => m.status === 'concluida'
  )
}

export function buscarMemorias(
  memorias,
  termo
) {
  const busca = termo.toLowerCase()

  return memorias.filter((m) =>
    m.texto.toLowerCase().includes(busca)
  )
}

const PALAVRAS_COMUNS = new Set([
  'a', 'ao', 'aos', 'as', 'algo', 'ainda', 'buscar', 'comprar', 'criar',
  'de', 'da', 'das', 'do', 'dos', 'e', 'em', 'essa', 'esse', 'estou', 'eu',
  'fazer', 'falei', 'foi', 'foram', 'ideia', 'ideias', 'implementar',
  'lembro', 'me', 'minha', 'minhas', 'meu', 'meus',
  'melhorar', 'na', 'nas', 'no', 'nos', 'o', 'os',
  'para', 'pela', 'pelas', 'pelo', 'pelos', 'pendencia', 'pendencias',
  'pendente', 'pendentes', 'pesquisar', 'por', 'pro', 'procurar', 'procure',
  'pros', 'qual', 'quais', 'que', 'quero', 'sabe', 'sobre', 'tem', 'tenho',
  'tive', 'um', 'uma', 'voce'
])

const PALAVRAS_DUPLICIDADE = new Set([
  'a', 'as', 'card', 'de', 'da', 'das', 'do', 'dos', 'hoje', 'o', 'os',
  'preciso', 'que', 'tenho', 'urgente', 'testar', 'validar'
])

function normalizarTexto(texto) {
  return String(texto || '')
    .replace(/[Ææ]/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizarParaDuplicidade(texto) {
  return normalizarTexto(texto)
    .split(' ')
    .filter((palavra) => palavra.length > 1 && !PALAVRAS_DUPLICIDADE.has(palavra))
    .join(' ')
}

function similaridadeSemantica(textoA, textoB) {
  const palavrasA = [...new Set(normalizarParaDuplicidade(textoA).split(' ').filter(Boolean))]
  const palavrasB = [...new Set(normalizarParaDuplicidade(textoB).split(' ').filter(Boolean))]

  if (palavrasA.length === 0 || palavrasB.length === 0) return 0
  if (palavrasA.join(' ') === palavrasB.join(' ')) return 1

  const intersecao = palavrasA.filter((palavra) => palavrasB.includes(palavra)).length
  const coberturaMenor = intersecao / Math.min(palavrasA.length, palavrasB.length)
  const uniao = new Set([...palavrasA, ...palavrasB]).size
  const jaccard = intersecao / uniao

  return Math.max(coberturaMenor * 0.8, jaccard)
}

export function encontrarMemoriaSemelhante(texto, memorias, limite = 0.8) {
  if (!Array.isArray(memorias)) return null

  return memorias
    .filter((memoria) => memoria.status !== 'concluida')
    .map((memoria) => ({
      memoria,
      similaridade: similaridadeSemantica(
        texto,
        memoria.texto || memoria.conteudo || memoria.titulo
      )
    }))
    .filter((resultado) => resultado.similaridade >= limite)
    .sort((a, b) => b.similaridade - a.similaridade)[0]?.memoria || null
}

function extrairPalavrasChave(texto) {
  return [...new Set(
    normalizarTexto(texto)
      .split(' ')
      .filter((palavra) => palavra.length > 1 && !PALAVRAS_COMUNS.has(palavra))
  )]
}

function textoDasTags(tags) {
  if (Array.isArray(tags)) return tags.join(' ')
  return tags || ''
}

function campoContemPalavra(campo, palavra) {
  if (palavra.length <= 2) return campo.split(' ').includes(palavra)
  return campo.includes(palavra)
}

function palavrasChaveDaMemoria(memoria) {
  return extrairPalavrasChave([
    memoria.titulo,
    memoria.texto,
    memoria.conteudo
  ].filter(Boolean).join(' '))
}

const PALAVRAS_GENERICAS = new Set([
  'projeto', 'trabalho', 'objetivo', 'quero', 'gosto', 'fazer', 'criar',
  'testar', 'preciso', 'tenho', 'atual', 'principal'
])

const ENTIDADES_IMPORTANTES = new Set([
  'moto', 'biz', 'corrente', 'teclado', 'aria', 'aeon', 'automacao',
  'industrial', 'memoria', 'memorias', 'contexto'
])

function palavrasParaRelacionamento(memoria) {
  const texto = normalizarTexto([
    memoria.titulo,
    memoria.texto,
    memoria.conteudo
  ].filter(Boolean).join(' '))
  const palavrasGenericasPresentes = texto
    .split(' ')
    .filter((palavra) => PALAVRAS_GENERICAS.has(palavra))

  return [...new Set([
    ...palavrasChaveDaMemoria(memoria),
    ...palavrasGenericasPresentes
  ])]
}

const TOPICOS_CONHECIDOS = {
  moto: {
    nome: 'Moto',
    termos: ['moto', 'motocicleta', 'biz', 'corrente', 'graxa']
  },
  teclado: {
    nome: 'Teclado',
    termos: ['teclado', 'keycap', 'switch mecanico']
  },
  automacaoIndustrial: {
    nome: 'Automação Industrial',
    termos: ['automacao industrial']
  },
  aeon: {
    nome: 'Projeto ÆON',
    termos: ['aeon', 'aria']
  },
  memoriaContextual: {
    nome: 'Memória Contextual',
    termos: ['memoria contextual', 'memorias relacionadas', 'busca contextual']
  },
  saude: {
    nome: 'Saúde',
    termos: ['remedio', 'medicamento', 'consulta', 'exame']
  }
}

function tagsInferidas(memoria) {
  const texto = normalizarTexto([
    memoria.titulo,
    memoria.texto,
    memoria.conteudo
  ].filter(Boolean).join(' '))

  return Object.entries(TOPICOS_CONHECIDOS)
    .filter(([, topico]) => topico.termos.some((termo) => texto.includes(termo)))
    .map(([topico]) => topico)
}

function tagsExplicitasDaMemoria(memoria) {
  return extrairPalavrasChave(textoDasTags(memoria.tags))
}

function palavrasSemelhantes(palavraA, palavraB) {
  if (palavraA === palavraB) return true
  if (palavraA.length < 5 || palavraB.length < 5) return false
  if (PALAVRAS_GENERICAS.has(palavraA) || PALAVRAS_GENERICAS.has(palavraB)) return false
  return palavraA.slice(0, 5) === palavraB.slice(0, 5)
}

function contarCorrespondencias(listaA, listaB, comparar) {
  return listaA.filter((itemA) =>
    listaB.some((itemB) => comparar(itemA, itemB))
  ).length
}

function memoriasSaoRelacionadas(memoriaA, memoriaB) {
  const palavrasA = palavrasParaRelacionamento(memoriaA)
  const palavrasB = palavrasParaRelacionamento(memoriaB)
  const tagsA = tagsExplicitasDaMemoria(memoriaA)
  const tagsB = tagsExplicitasDaMemoria(memoriaB)
  const topicosA = tagsInferidas(memoriaA)
  const topicosB = tagsInferidas(memoriaB)

  const palavrasEspecificasIguais = contarCorrespondencias(
    palavrasA,
    palavrasB,
    (palavraA, palavraB) =>
      palavraA === palavraB && !PALAVRAS_GENERICAS.has(palavraA)
  )
  const entidadesIguais = contarCorrespondencias(
    palavrasA,
    palavrasB,
    (palavraA, palavraB) =>
      palavraA === palavraB && ENTIDADES_IMPORTANTES.has(palavraA)
  )
  const palavrasGenericasIguais = contarCorrespondencias(
    palavrasA,
    palavrasB,
    (palavraA, palavraB) =>
      palavraA === palavraB && PALAVRAS_GENERICAS.has(palavraA)
  )
  const palavrasProximas = contarCorrespondencias(
    palavrasA,
    palavrasB,
    palavrasSemelhantes
  ) - palavrasEspecificasIguais
  const tagsIguais = contarCorrespondencias(
    tagsA,
    tagsB,
    (tagA, tagB) => tagA === tagB
  )
  const topicosIguais = contarCorrespondencias(
    topicosA,
    topicosB,
    (topicoA, topicoB) => topicoA === topicoB
  )
  const mesmaCategoria =
    memoriaA.categoria &&
    memoriaA.categoria === memoriaB.categoria &&
    !['geral', 'perfil'].includes(memoriaA.categoria)

  const pontuacao =
    palavrasEspecificasIguais * 3 +
    entidadesIguais * 5 +
    Math.max(0, palavrasProximas) * 2 +
    palavrasGenericasIguais * 0.5 +
    tagsIguais * 9 +
    topicosIguais * 8 +
    (mesmaCategoria ? 2 : 0)

  const possuiSinalForte =
    tagsIguais > 0 ||
    topicosIguais > 0 ||
    entidadesIguais > 0 ||
    palavrasEspecificasIguais >= 2

  return possuiSinalForte && pontuacao >= 8
}

export function relacionarMemorias(memorias) {
  if (!Array.isArray(memorias)) return []

  const relacionadas = memorias.map((memoria) => ({
    ...memoria,
    relatedIds: []
  }))

  for (let indiceA = 0; indiceA < relacionadas.length; indiceA += 1) {
    for (let indiceB = indiceA + 1; indiceB < relacionadas.length; indiceB += 1) {
      const memoriaA = relacionadas[indiceA]
      const memoriaB = relacionadas[indiceB]

      if (memoriasSaoRelacionadas(memoriaA, memoriaB)) {
        memoriaA.relatedIds.push(memoriaB.id)
        memoriaB.relatedIds.push(memoriaA.id)
      }
    }
  }

  return relacionadas
}

function nomeDoAssunto(memorias) {
  const frequencias = new Map()
  const topicosFrequentes = new Map()

  memorias.forEach((memoria) => {
    palavrasChaveDaMemoria(memoria).forEach((palavra) => {
      if (PALAVRAS_GENERICAS.has(palavra)) return

      const peso = ENTIDADES_IMPORTANTES.has(palavra) ? 3 : 1
      frequencias.set(palavra, (frequencias.get(palavra) || 0) + peso)
    })
    tagsExplicitasDaMemoria(memoria).forEach((tag) => {
      frequencias.set(tag, (frequencias.get(tag) || 0) + 4)
    })
    tagsInferidas(memoria).forEach((topico) => {
      topicosFrequentes.set(topico, (topicosFrequentes.get(topico) || 0) + 1)
    })
  })

  const topicoPrincipal = [...topicosFrequentes.entries()]
    .filter(([, quantidade]) => quantidade >= 2)
    .sort((a, b) => b[1] - a[1])[0]?.[0]

  if (topicoPrincipal) return TOPICOS_CONHECIDOS[topicoPrincipal].nome

  const assunto = [...frequencias.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0]

  if (!assunto) return 'Conexão'
  if (assunto === 'aeon') return 'Projeto ÆON'
  return assunto.charAt(0).toUpperCase() + assunto.slice(1)
}

export function agruparMemoriasRelacionadas(memorias) {
  const relacionadas = relacionarMemorias(memorias)
  const porId = new Map(relacionadas.map((memoria) => [memoria.id, memoria]))
  const visitadas = new Set()
  const grupos = []

  relacionadas.forEach((memoriaInicial) => {
    if (visitadas.has(memoriaInicial.id) || memoriaInicial.relatedIds.length === 0) return

    const grupo = []
    const fila = [memoriaInicial]

    while (fila.length > 0) {
      const memoria = fila.shift()
      if (!memoria || visitadas.has(memoria.id)) continue

      visitadas.add(memoria.id)
      grupo.push(memoria)
      memoria.relatedIds.forEach((id) => fila.push(porId.get(id)))
    }

    if (grupo.length > 1) {
      grupos.push({
        assunto: nomeDoAssunto(grupo),
        memorias: grupo
      })
    }
  })

  return grupos.sort((a, b) => b.memorias.length - a.memorias.length)
}

export function buscarMemoriasPorContexto(texto, memorias) {
  const palavrasChave = extrairPalavrasChave(texto)
  if (palavrasChave.length === 0 || !Array.isArray(memorias)) return []

  const textoBusca = normalizarTexto(texto)
  const buscaPendencias = /\bpendente(?:s)?\b|\bpendencia(?:s)?\b/.test(textoBusca)

  return memorias
    .filter((memoria) => !buscaPendencias || memoria.status !== 'concluida')
    .map((memoria, indice) => {
      const campos = [
        { texto: memoria.titulo, peso: 5 },
        { texto: textoDasTags(memoria.tags), peso: 4 },
        { texto: memoria.texto, peso: 3 },
        { texto: memoria.conteudo, peso: 3 },
        { texto: memoria.categoria, peso: 2 }
      ].map((campo) => ({
        ...campo,
        texto: normalizarTexto(campo.texto)
      }))

      const pontuacao = palavrasChave.reduce((total, palavra) => {
        const pontosDaPalavra = campos.reduce(
          (maiorPeso, campo) => campoContemPalavra(campo.texto, palavra)
            ? Math.max(maiorPeso, campo.peso)
            : maiorPeso,
          0
        )

        return total + pontosDaPalavra
      }, 0)

      const palavrasEncontradas = palavrasChave.filter((palavra) =>
        campos.some((campo) => campoContemPalavra(campo.texto, palavra))
      ).length

      return {
        memoria,
        indice,
        pontuacao: pontuacao + (palavrasEncontradas === palavrasChave.length ? 2 : 0),
        palavrasEncontradas
      }
    })
    .filter((resultado) => resultado.pontuacao > 0)
    .sort((a, b) =>
      b.palavrasEncontradas - a.palavrasEncontradas ||
      b.pontuacao - a.pontuacao ||
      b.indice - a.indice
    )
    .map((resultado) => resultado.memoria)
}

export function filtrarCategoria(
  memorias,
  categoria
) {
  return memorias.filter(
    (m) =>
      m.categoria === categoria &&
      m.status !== 'concluida'
  )
}
