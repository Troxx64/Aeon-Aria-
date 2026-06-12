import { useEffect, useRef, useState } from 'react'
import './App.css'

import {
  formatarMemorias,
  memoriasAtivas as filtrarAtivas,
  memoriasConcluidas as filtrarConcluidas,
  agruparMemoriasRelacionadas,
  buscarMemoriasPorContexto,
  encontrarMemoriaSemelhante,
  filtrarCategoria,
  relacionarMemorias
} from './services/memoria'

import { carregarPerfil, salvarPerfilStorage } from './services/perfil'
import { ordenarPendenciasParaExibicao, pendenciasProjeto } from './services/projeto'
import { pareceTarefaCurta } from './services/intencao'
import {
  extrairEdicaoMemoria,
  extrairReferenciaId,
  identificarComando,
  mencionaIdSemNumero,
  resolverPosicaoLista,
  resolverReferenciaLista
} from './services/comandos'
import {
  criarEvento,
  formatarEvento,
  obterPendenciasRelacionadas,
  obterUltimaAtividadeRelevante,
  obterUltimosEventos,
  statusDaAtividade,
  sugerirProximoPasso
} from './services/timeline'

function App() {
  const perfilInicial = carregarPerfil()

  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const [contextoPendente, setContextoPendente] = useState(null)
  const [confirmacaoPendente, setConfirmacaoPendente] = useState(null)
  const [ultimaAcao, setUltimaAcao] = useState(null)
  const [ultimaSessao, setUltimaSessao] = useState(localStorage.getItem('ultimaSessao') || '')
  const [timeline, setTimeline] = useState(
    JSON.parse(localStorage.getItem('timeline')) || []
  )
  const [buscaMemorias, setBuscaMemorias] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [memoriaEmEdicao, setMemoriaEmEdicao] = useState(null)
  const [textoEdicao, setTextoEdicao] = useState('')

  const chatRef = useRef(null)
  const inputRef = useRef(null)
  const backupInputRef = useRef(null)

  const [nome, setNome] = useState(perfilInicial.nome)
  const [corFavorita, setCorFavorita] = useState(perfilInicial.corFavorita)
  const [projeto, setProjeto] = useState(perfilInicial.projeto)
  const [objetivo, setObjetivo] = useState(perfilInicial.objetivo)
  const [profissao, setProfissao] = useState(perfilInicial.profissao)
  const [focoAtual, setFocoAtual] = useState(perfilInicial.focoAtual)
  const [proximaAcao, setProximaAcao] = useState(perfilInicial.proximaAcao)
  const [statusProjeto, setStatusProjeto] = useState(perfilInicial.statusProjeto)

  const [memorias, setMemorias] = useState(
    relacionarMemorias(JSON.parse(localStorage.getItem('memorias')) || [])
  )
  const memoriasRef = useRef(memorias)

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
    if (inputRef.current) inputRef.current.focus()
  }, [mensagens, pensando])

  function horaAtual() {
    return new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  function registrarSessao() {
    const agora = new Date().toISOString()
    localStorage.setItem('ultimaSessao', agora)
    setUltimaSessao(agora)
  }

  function formatarUltimaSessao(data) {
    if (!data) return 'Primeira sessão registrada agora.'

    const ultima = new Date(data)
    const agora = new Date()
    const diferencaMs = agora - ultima
    const minutos = Math.floor(diferencaMs / 60000)
    const horas = Math.floor(minutos / 60)
    const dias = Math.floor(horas / 24)

    if (minutos < 1) return 'Agora mesmo.'
    if (minutos < 60) return `Há ${minutos} minuto${minutos > 1 ? 's' : ''}.`
    if (horas < 24) return `Há ${horas} hora${horas > 1 ? 's' : ''}.`
    return `Há ${dias} dia${dias > 1 ? 's' : ''}.`
  }

  function limparTexto(valor) {
    return valor
      .toLowerCase()
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  }

  function adicionarMensagem(tipo, conteudo) {
    setMensagens((atuais) => [
      ...atuais,
      { tipo, texto: conteudo, hora: horaAtual() }
    ])
  }

  function atualizarMemorias(novasMemorias) {
    const memoriasRelacionadas = relacionarMemorias(novasMemorias)
    memoriasRef.current = memoriasRelacionadas
    setMemorias(memoriasRelacionadas)
    localStorage.setItem('memorias', JSON.stringify(memoriasRelacionadas))
  }

  function registrarEvento(tipo, descricao, texto = '') {
    const novoEvento = criarEvento(tipo, descricao, texto)

    setTimeline((eventosAtuais) => {
      const novosEventos = [...eventosAtuais, novoEvento].slice(-200)
      localStorage.setItem('timeline', JSON.stringify(novosEventos))
      return novosEventos
    })
  }

  function salvarPerfil(chave, valor) {
    const valorLimpo = salvarPerfilStorage(chave, valor)
    if (!valorLimpo) return

    if (chave === 'nome') setNome(valorLimpo)
    if (chave === 'corFavorita') setCorFavorita(valorLimpo)
    if (chave === 'projeto') setProjeto(valorLimpo)
    if (chave === 'objetivo') setObjetivo(valorLimpo)
    if (chave === 'profissao') setProfissao(valorLimpo)
    if (chave === 'focoAtual') setFocoAtual(valorLimpo)
    if (chave === 'proximaAcao') setProximaAcao(valorLimpo)
    if (chave === 'statusProjeto') setStatusProjeto(valorLimpo)
  }

  function extrairValor(frases, textoOriginal) {
    let resultado = textoOriginal.trim()
    for (const frase of frases) {
      resultado = resultado.replace(new RegExp(frase, 'i'), '')
    }
    return resultado.trim()
  }

  function removerPrefixoRespostaCurta(textoOriginal) {
    return textoOriginal
      .replace(/^é /i, '')
      .replace(/^e /i, '')
      .replace(/^eh /i, '')
      .replace(/^seria /i, '')
      .replace(/^acho que é /i, '')
      .replace(/^acho que e /i, '')
      .trim()
  }

  function escolherCategoria(memoria) {
  const t = limparTexto(memoria)

  if (
    t.includes('quero trabalhar com') ||
    t.includes('objetivo profissional') ||
    t.includes('profissao') ||
    t.includes('profissão') ||
    t.includes('area profissional') ||
    t.includes('área profissional') ||
    t.includes('automacao industrial') ||
    t.includes('automação industrial') ||
    t.includes('manutencao') ||
    t.includes('eletrotecnica') ||
    t.includes('eletrotécnica') ||
    t.includes('emprego') ||
    t.includes('trabalho')
  ) return 'trabalho'

  if (
    t.includes('aeon') ||
    t.includes('aria') ||
    t.includes('orion') ||
    t.includes('projeto') ||
    t.includes('app') ||
    t.includes('startup') ||
    t.includes('mvp')
  ) return 'projetos'

  if (
    t.includes('ideia') ||
    t.includes('pensei') ||
    t.includes('seria legal') ||
    t.includes('poderia') ||
    t.includes('modo') ||
    t.includes('feature') ||
    t.includes('funcionalidade')
  ) return 'ideias'

  if (
    t.includes('video') ||
    t.includes('teclado') ||
    t.includes('garantia') ||
    t.includes('comprar') ||
    t.includes('fazer') ||
    t.includes('amanha') ||
    t.includes('hoje') ||
    t.includes('preciso') ||
    t.includes('tenho que') ||
    t.includes('vou fazer') ||
    t.includes('mandar') ||
    t.includes('resolver') ||
    t.includes('testar') ||
    t.includes('validar') ||
    t.includes('corrigir') ||
    t.includes('revisar') ||
    t.includes('finalizar') ||
    t.includes('implementar') ||
    t.includes('ajustar') ||
    t.includes('verificar') ||
    t.includes('concluir')
  ) return 'tarefas'

  if (
    t.includes('gosto') ||
    t.includes('curto') ||
    t.includes('amo') ||
    t.includes('adoro') ||
    t.includes('moto') ||
    t.includes('jogo') ||
    t.includes('tecnologia')
  ) return 'interesses'

  return 'geral'
}

  function encontrarDuplicidade(textoMemoria) {
    return encontrarMemoriaSemelhante(textoMemoria, memoriasRef.current)
  }

  function salvarMemoria(memoriaTexto, categoriaManual = null) {
    const memoriaLimpa = memoriaTexto.trim()
    if (!memoriaLimpa) return 'Não consegui salvar uma memória vazia.'

    const memoriaSemelhante = encontrarDuplicidade(memoriaLimpa)
    if (memoriaSemelhante) {
      return `Isso parece relacionado a uma pendência já existente:\n${memoriaSemelhante.texto}`
    }

    const novaMemoria = {
      id: Date.now(),
      texto: memoriaLimpa,
      categoria: categoriaManual || escolherCategoria(memoriaLimpa),
      status: 'ativa',
      relatedIds: [],
      criadoEm: new Date().toISOString()
    }

    atualizarMemorias([...memoriasRef.current, novaMemoria])

    const tipoEvento =
      novaMemoria.categoria === 'ideias'
        ? 'ideia'
        : novaMemoria.categoria === 'tarefas'
          ? 'pendencia'
          : novaMemoria.categoria === 'projetos'
            ? 'projeto'
            : 'memoria'
    const descricaoEvento =
      tipoEvento === 'ideia'
        ? `Ideia criada: ${novaMemoria.texto}`
        : tipoEvento === 'pendencia'
          ? `Pendência criada: ${novaMemoria.texto}`
          : tipoEvento === 'projeto'
            ? `Projeto atualizado: ${novaMemoria.texto}`
            : `Memória criada: ${novaMemoria.texto}`

    registrarEvento(tipoEvento, descricaoEvento, novaMemoria.texto)

    setUltimaAcao({
      tipo: 'criada',
      memoria: novaMemoria
    })

    return `Contexto atualizado.\n\nMemória salva em ${novaMemoria.categoria}:\n${novaMemoria.texto}`
  }

  function atualizarPerfilTexto(perfilTexto) {
    const textoLimpo = perfilTexto.trim()
    if (!textoLimpo) return 'Não consegui atualizar o perfil com um texto vazio.'

    const perfilAnterior = memorias.find((memoria) => memoria.categoria === 'perfil')
    const perfilAtualizado = perfilAnterior
      ? {
          ...perfilAnterior,
          texto: textoLimpo,
          status: 'ativa',
          editadaEm: new Date().toISOString()
        }
      : {
          id: Date.now(),
          texto: textoLimpo,
          categoria: 'perfil',
          status: 'ativa',
          criadoEm: new Date().toISOString()
        }

    atualizarMemorias([
      ...memorias.filter((memoria) => memoria.categoria !== 'perfil'),
      perfilAtualizado
    ])

    setUltimaAcao(
      perfilAnterior
        ? { tipo: 'editada', memoriaAnterior: perfilAnterior }
        : { tipo: 'criada', memoria: perfilAtualizado }
    )

    return `Perfil atualizado.\n\n${perfilAtualizado.texto}`
  }

  function mostrarPerfilTexto() {
    const perfilSalvo = memorias.find((memoria) => memoria.categoria === 'perfil')
    return perfilSalvo ? perfilSalvo.texto : 'Nenhum perfil completo foi salvo.'
  }

  function memoriasAtivas() {
    return filtrarAtivas(memorias)
  }

  function memoriasConcluidas() {
    return filtrarConcluidas(memorias)
  }

  function filtrarMemoriasPorCategoria(categoria) {
    return filtrarCategoria(memorias, categoria)
  }

  function buscaContextual(termo) {
    const resultados = buscarMemoriasPorContexto(termo, memorias).slice(0, 5)

    if (resultados.length === 0) {
      return 'Não achei nada salvo sobre isso ainda.'
    }

    return (
      `Pelo que tenho salvo, encontrei ${resultados.length} memória${resultados.length === 1 ? '' : 's'} relacionada${resultados.length === 1 ? '' : 's'}:\n\n` +
      resultados
        .map((memoria, index) => {
          const status = memoria.status === 'concluida' ? ' (concluída)' : ''
          return `${index + 1}. ${memoria.texto || memoria.conteudo || memoria.titulo}${status}`
        })
        .join('\n')
    )
  }

  function pareceBuscaContextual(mensagem) {
    if (mensagem.includes('o que voce sabe sobre mim')) return false

    return (
      mensagem.includes('sobre ') ||
      mensagem.includes('a respeito de ') ||
      mensagem.match(/^quais? ideias? eu (?:tive|tenho) (?:pro|para|sobre) /) ||
      mensagem.match(/^tem algo pendente (?:de|do|da|sobre) /)
    )
  }

  function respostaMemoriasRelacionadas() {
    const grupos = agruparMemoriasRelacionadas(memorias)

    if (grupos.length === 0) {
      return 'Ainda não encontrei conexões claras entre as memórias salvas.'
    }

    return (
      `Encontrei ${grupos.length} agrupamento${grupos.length === 1 ? '' : 's'} de memórias relacionadas:\n\n` +
      grupos
        .map((grupo) =>
          `Assunto: ${grupo.assunto}\n` +
          grupo.memorias
            .map((memoria) => `- ${memoria.texto || memoria.conteudo || memoria.titulo}`)
            .join('\n')
        )
        .join('\n\n')
    )
  }

  function extrairMemoria(textoOriginal) {
    return textoOriginal
      .replace(/lembrar:/i, '')
      .replace(/ideia:/i, '')
      .replace(/lembre-se de que /i, '')
      .replace(/lembre-se que /i, '')
      .replace(/lembre-se de /i, '')
      .replace(/lembre que /i, '')
      .replace(/lembra que /i, '')
      .replace(/guarde que /i, '')
      .replace(/anote que /i, '')
      .replace(/registre que /i, '')
      .replace(/não esqueça que /i, '')
      .replace(/nao esqueca que /i, '')
      .trim()
  }

  function memoriasRecentes() {
    return memoriasAtivas().slice(-4).reverse()
  }

  function ultimaMemoriaDaCategoria(categoria) {
    const lista = filtrarMemoriasPorCategoria(categoria)
    if (lista.length === 0) return null
    return lista[lista.length - 1]
  }

  function proximaTarefa() {
    return sugerirProximoPasso(
      filtrarMemoriasPorCategoria('tarefas'),
      { projeto, focoAtual, proximaAcao, eventos: timeline }
    )
  }

  function ultimaIdeia() {
    return ultimaMemoriaDaCategoria('ideias')
  }

  function ondeParei() {
    return respostaContinuarDeOndeParei()
  }

  function respostaContinuarDeOndeParei() {
    const ultimaAtividade = obterUltimaAtividadeRelevante(timeline)
    const pendenciasAbertas = filtrarMemoriasPorCategoria('tarefas')
    const relacionadas = obterPendenciasRelacionadas(
      ultimaAtividade,
      pendenciasAbertas,
      3
    )
    const pendenciasParaExibir = relacionadas.length > 0
      ? relacionadas
      : pendenciasAbertas.slice(-3).reverse()
    const textoAtividade =
      ultimaAtividade?.texto ||
      ultimaAtividade?.descricao ||
      proximaAcao ||
      focoAtual ||
      'Nenhuma atividade relevante registrada.'
    const status = statusDaAtividade(ultimaAtividade, memorias)

    return (
      `Última atividade registrada:\n${textoAtividade}\n\n` +
      `Status:\n${status}\n\n` +
      `Pendências relacionadas ainda abertas:\n${pendenciasParaExibir.length > 0
        ? pendenciasParaExibir.map((pendencia) => `- ${pendencia.texto}`).join('\n')
        : '- Nenhuma pendência relacionada encontrada.'}`
    )
  }

  function respostaLinhaDoTempo() {
    const eventosRecentes = obterUltimosEventos(timeline, 10)

    if (eventosRecentes.length === 0) {
      return 'A linha do tempo ainda não possui eventos registrados.'
    }

    return (
      `LINHA DO TEMPO DE CONTEXTO\n\n` +
      eventosRecentes
        .map((evento) => `- ${formatarEvento(evento)}`)
        .join('\n')
    )
  }

  function prioridades() {
    const tarefas = filtrarMemoriasPorCategoria('tarefas').slice(-5).reverse()
    if (tarefas.length === 0) return 'Ainda não encontrei tarefas salvas.'
    return `PRIORIDADES ATUAIS\n\n${formatarMemorias(tarefas)}`
  }

  function listarIdeiasAtivas() {
    const ideias = filtrarMemoriasPorCategoria('ideias')

    if (ideias.length === 0) return 'Nenhuma ideia ativa encontrada.'

    return (
      `IDEIAS ATIVAS\n\n` +
      ideias
        .map((ideia, index) => `${index + 1}. ${ideia.texto}`)
        .join('\n\n') +
      `\n\nTotal: ${ideias.length} ideia${ideias.length === 1 ? '' : 's'}.`
    )
  }

  function iniciarDia() {
    const tarefa = proximaTarefa()
    const ideia = ultimaIdeia()
    const tarefasAtivas = filtrarMemoriasPorCategoria('tarefas')

    return (
      `INÍCIO DO DIA\n\n` +
      `Projeto principal:\n${projeto || 'Não informado'}\n\n` +
      `Foco atual:\n${focoAtual || 'Não definido'}\n\n` +
      `Tarefas ativas:\n${tarefasAtivas.length}\n\n` +
      `Próxima tarefa:\n${tarefa ? tarefa.texto : 'Nenhuma tarefa ativa encontrada.'}\n\n` +
      `Última ideia:\n${ideia ? ideia.texto : 'Nenhuma ideia cadastrada.'}\n\n` +
      `Sugestão:\n${tarefa ? `Comece por ${tarefa.texto}.` : (proximaAcao || 'Defina uma próxima tarefa para começar o dia.')}`
    )
  }

  function continuarProjeto() {
    const resposta = respostaContinuarDeOndeParei()
    const textoContinuidade = proximaAcao || focoAtual || projeto || 'Retomar projeto'

    registrarEvento(
      'continuacao_projeto',
      `Projeto retomado: ${textoContinuidade}`,
      textoContinuidade
    )

    return resposta
  }

  function respostaProximoPasso() {
    const tarefaPrincipal = proximaTarefa()
    const eventosRecentes = obterUltimosEventos(timeline, 3)

    if (!tarefaPrincipal) {
      return `Não encontrei pendências abertas. ${proximaAcao
        ? `Sua próxima ação definida é: ${proximaAcao}.`
        : 'Defina uma próxima tarefa para continuar.'}`
    }

    return (
      `PRÓXIMO PASSO RECOMENDADO\n\n` +
      `${tarefaPrincipal.texto}\n\n` +
      `Motivo:\nEsta tarefa combina melhor com suas prioridades e com o contexto recente` +
      `${focoAtual ? `, especialmente o foco "${focoAtual}"` : ''}.\n\n` +
      `Contexto recente:\n${eventosRecentes.length > 0
        ? eventosRecentes.map((evento) => `- ${evento.descricao}`).join('\n')
        : '- Nenhum evento recente registrado.'}`
    )
  }

  function resumirProjetoAtual() {
    return (
      `RESUMO DO PROJETO\n\n` +
      `Projeto:\n${projeto || 'Não informado'}\n\n` +
      `Status:\n${statusProjeto || 'Não definido'}\n\n` +
      `Objetivo principal:\n${objetivo || 'Não informado'}\n\n` +
      `Quantidade de memórias:\n${memorias.length}\n\n` +
      `Resumo curto do contexto:\n${projeto || 'O projeto atual'} está ${statusProjeto || 'sem status definido'}${focoAtual ? `, com foco em ${focoAtual}` : ''}.`
    )
  }

  function respostaPrioridadeAtual() {
    const tarefa = proximaTarefa()

    if (!tarefa) return 'Nenhuma tarefa ativa encontrada para definir como prioridade.'

    return (
      `PRIORIDADE ATUAL\n\n` +
      `Tarefa mais importante:\n${tarefa.texto}\n\n` +
      `Motivo:\nÉ a próxima tarefa aberta relacionada ao seu contexto atual${focoAtual ? ` e ao foco "${focoAtual}"` : ''}.\n\n` +
      `Ação sugerida:\n${proximaAcao || `Comece por: ${tarefa.texto}`}`
    )
  }

  function respostaProximaTarefa() {
    const tarefa = proximaTarefa()
    return `Próxima tarefa ativa:\n${tarefa ? tarefa.texto : 'Nenhuma tarefa ativa encontrada.'}`
  }

  function respostaFazendoAgora() {
    return (
      `O QUE VOCÊ ESTÁ FAZENDO AGORA\n\n` +
      `Projeto atual:\n${projeto || 'Não informado'}\n\n` +
      `Foco atual:\n${focoAtual || 'Não definido'}\n\n` +
      `Status atual:\n${statusProjeto || 'Não definido'}`
    )
  }

  function resolverReferencia(lista, referencia) {
    return resolverReferenciaLista(lista, referencia)
  }

  function concluirMemoriaPorId(id, somentePosicao = false) {
    const tarefas = filtrarMemoriasPorCategoria('tarefas')
    const tarefasNaOrdemExibida = ordenarPendenciasParaExibicao(tarefas)
    const tarefa = somentePosicao
      ? resolverPosicaoLista(tarefasNaOrdemExibida, id)
      : resolverReferencia(tarefasNaOrdemExibida, id)

    if (!tarefa) return 'Não encontrei nenhum item com esse ID.'

    const novasMemorias = memorias.map((memoria) =>
      memoria.id === tarefa.id
        ? { ...memoria, status: 'concluida', concluidaEm: new Date().toISOString() }
        : memoria
    )

    setUltimaAcao({ tipo: 'concluida', memoriaAnterior: tarefa })
    atualizarMemorias(novasMemorias)
    registrarEvento('pendencia_concluida', `Pendência concluída: ${tarefa.texto}`, tarefa.texto)

    return `Tarefa concluída:\n${tarefa.texto}`
  }

  function concluirMemoriaPorTermo(termo) {
    const termoLimpo = limparTexto(termo)

    const tarefa = filtrarMemoriasPorCategoria('tarefas').find((memoria) =>
      limparTexto(memoria.texto || '').includes(termoLimpo)
    )

    if (!tarefa) return `Não encontrei tarefa sobre "${termo}".`

    const novasMemorias = memorias.map((memoria) =>
      memoria.id === tarefa.id
        ? { ...memoria, status: 'concluida', concluidaEm: new Date().toISOString() }
        : memoria
    )

    setUltimaAcao({ tipo: 'concluida', memoriaAnterior: tarefa })
    atualizarMemorias(novasMemorias)
    registrarEvento('pendencia_concluida', `Pendência concluída: ${tarefa.texto}`, tarefa.texto)

    return `Tarefa concluída:\n${tarefa.texto}`
  }

  function apagarMemoriaPorId(id) {
    const memoriaEscolhida = resolverReferencia(memorias, id)

    if (!memoriaEscolhida) return 'Não encontrei nenhum item com esse ID.'

    setUltimaAcao({ tipo: 'apagada', memoria: memoriaEscolhida })
    atualizarMemorias(memorias.filter((memoria) => memoria.id !== memoriaEscolhida.id))
    registrarEvento('memoria_removida', `Memória removida: ${memoriaEscolhida.texto}`)

    return `Memória apagada:\n${memoriaEscolhida.texto}`
  }

  function executarLimpezaMemorias() {
    setUltimaAcao({ tipo: 'limpeza', memoriasAnteriores: memorias })
    atualizarMemorias([])
    localStorage.removeItem('memorias')
    registrarEvento('memorias_removidas', `${memorias.length} memórias removidas na limpeza.`)
    return 'Todas as memórias foram apagadas.'
  }

  function desfazerUltimaAcao() {
    if (!ultimaAcao) return 'Nada para desfazer.'

    if (ultimaAcao.tipo === 'apagada') {
      atualizarMemorias([...memorias, ultimaAcao.memoria])
      setUltimaAcao(null)
      return `Memória restaurada:\n${ultimaAcao.memoria.texto}`
    }

    if (ultimaAcao.tipo === 'limpeza') {
      atualizarMemorias(ultimaAcao.memoriasAnteriores || [])
      setUltimaAcao(null)
      return 'Limpeza desfeita. Suas memórias foram restauradas.'
    }

    if (ultimaAcao.tipo === 'criada') {
      atualizarMemorias(memorias.filter((memoria) => memoria.id !== ultimaAcao.memoria.id))
      setUltimaAcao(null)
      return `Criação desfeita:\n${ultimaAcao.memoria.texto}`
    }

    if (ultimaAcao.tipo === 'concluida') {
      atualizarMemorias(
        memorias.map((memoria) =>
          memoria.id === ultimaAcao.memoriaAnterior.id
            ? ultimaAcao.memoriaAnterior
            : memoria
        )
      )
      setUltimaAcao(null)
      return `Conclusão desfeita:\n${ultimaAcao.memoriaAnterior.texto}`
    }

    if (ultimaAcao.tipo === 'editada') {
      atualizarMemorias(
        memorias.map((memoria) =>
          memoria.id === ultimaAcao.memoriaAnterior.id
            ? ultimaAcao.memoriaAnterior
            : memoria
        )
      )
      setUltimaAcao(null)
      return `Edição desfeita:\n${ultimaAcao.memoriaAnterior.texto}`
    }

    return 'Nada para desfazer.'
  }

  function editarMemoriaPorId(id, novoTexto) {
    const memoriaAntiga = resolverReferencia(memorias, id)

    if (!memoriaAntiga) return 'Não encontrei nenhum item com esse ID.'

    const memoriaAtualizada = {
      ...memoriaAntiga,
      texto: novoTexto.trim(),
      categoria: escolherCategoria(novoTexto),
      editadaEm: new Date().toISOString()
    }

    setUltimaAcao({ tipo: 'editada', memoriaAnterior: memoriaAntiga })

    atualizarMemorias(
      memorias.map((memoria) =>
        memoria.id === memoriaAntiga.id ? memoriaAtualizada : memoria
      )
    )
    registrarEvento('memoria_editada', `Memória editada: ${memoriaAtualizada.texto}`, memoriaAtualizada.texto)

    return `Memória editada:\n${memoriaAtualizada.texto}`
  }

  function abrirEdicaoMemoria(memoria) {
    setMemoriaEmEdicao(memoria)
    setTextoEdicao(memoria.texto)
  }

  function fecharEdicaoMemoria() {
    setMemoriaEmEdicao(null)
    setTextoEdicao('')
  }

  function salvarEdicaoMemoria() {
    if (!memoriaEmEdicao || !textoEdicao.trim()) return
    editarMemoriaPorId(memoriaEmEdicao.id, textoEdicao)
    fecharEdicaoMemoria()
  }

  function concluirMemoriaVisual(id) {
    concluirMemoriaPorId(id)
  }

  function apagarMemoriaVisual(memoria) {
    const confirmou = window.confirm(`Apagar a memória "${memoria.texto}"?`)
    if (confirmou) apagarMemoriaPorId(memoria.id)
  }

  function resumoPerfil() {
    return (
      `👤 PERFIL CONTEXTUAL\n\n` +
      `Nome: ${nome || 'Não informado'}\n` +
      `Projeto principal: ${projeto || 'Não informado'}\n` +
      `Status do projeto: ${statusProjeto || 'Não definido'}\n` +
      `Foco atual: ${focoAtual || 'Não definido'}\n` +
      `Próxima ação: ${proximaAcao || 'Não definida'}\n` +
      `Objetivo: ${objetivo || 'Não informado'}\n` +
      `Profissão/área: ${profissao || 'Não informada'}\n` +
      `Cor favorita: ${corFavorita || 'Não informada'}\n\n` +
      `Interesses:\n${formatarMemorias(filtrarMemoriasPorCategoria('interesses'))}\n\n` +
      `Projetos:\n${formatarMemorias(filtrarMemoriasPorCategoria('projetos'))}\n\n` +
      `Ideias:\n${formatarMemorias(filtrarMemoriasPorCategoria('ideias'))}\n\n` +
      `Tarefas ativas:\n${formatarMemorias(filtrarMemoriasPorCategoria('tarefas'))}\n\n` +
      `Tarefas concluídas:\n${formatarMemorias(memoriasConcluidas())}\n\n` +
      `Total de memórias: ${memorias.length}`
    )
  }

  function resumoDoDia() {
    return (
      `🌌 RESUMO DO DIA\n\n` +
      `Bem-vindo de volta, ${nome || 'Yuri'}.\n\n` +
      `Projeto: ${projeto || 'Não informado'}\n` +
      `Status: ${statusProjeto || 'Não definido'}\n` +
      `Foco atual: ${focoAtual || 'Não definido'}\n` +
      `Próxima ação: ${proximaAcao || 'Não definida'}\n` +
      `Objetivo: ${objetivo || 'Não informado'}\n\n` +
      `Memórias ativas: ${memoriasAtivas().length}\n` +
      `Concluídas: ${memoriasConcluidas().length}\n\n` +
      `Últimas memórias:\n${formatarMemorias(memoriasRecentes())}\n\n` +
      prioridades()
    )
  }

  function categorias() {
    return (
      `CATEGORIAS\n\n` +
      `Tarefas: ${filtrarMemoriasPorCategoria('tarefas').length}\n` +
      `Trabalho: ${filtrarMemoriasPorCategoria('trabalho').length}\n` +
      `Projetos: ${filtrarMemoriasPorCategoria('projetos').length}\n` +
      `Ideias: ${filtrarMemoriasPorCategoria('ideias').length}\n` +
      `Interesses: ${filtrarMemoriasPorCategoria('interesses').length}\n` +
      `Geral: ${filtrarMemoriasPorCategoria('geral').length}`
    )
  }

  function ajuda() {
    return (
      `COMANDOS DISPONÍVEIS\n\n` +
      `• Iniciar dia\n` +
      `• Resumo do dia\n` +
      `• Continuar projeto\n` +
      `• Onde parei\n` +
      `• Linha do tempo\n` +
      `• Próximo passo\n` +
      `• Onde paramos\n` +
      `• O que devo fazer agora\n` +
      `• Resumir projeto\n` +
      `• Pendências\n` +
      `• Prioridades\n` +
      `• Categorias\n` +
      `• Status do projeto é desenvolvendo MVP\n` +
      `• Foco atual é memória contextual\n` +
      `• Próxima ação é testar respostas curtas\n` +
      `• Qual meu foco atual\n` +
      `• Qual minha próxima ação\n` +
      `• Meu nome é Yuri\n` +
      `• Meu projeto é AEON\n` +
      `• Meu objetivo é criar a AEON\n` +
      `• Tenho que gravar vídeo do teclado\n` +
      `• Ideia: criar modo voz\n` +
      `• Concluir tarefa ID\n` +
      `• Editar memória ID para novo texto\n` +
      `• Apagar memória ID\n` +
      `• Desfazer\n` +
      `• Buscar memória sobre teclado\n` +
      `• Memórias relacionadas\n` +
      `• Mostrar conexões\n` +
      `• Baixar backup\n` +
      `• Importar backup\n` +
      `• O que você sabe sobre mim?`
    )
  }

  function limparMemorias() {
    if (pensando) return

    setConfirmacaoPendente({ tipo: 'limparMemorias' })
    adicionarMensagem('usuario', 'Limpar memórias')
    adicionarMensagem(
      'aria',
      `⚠️ Confirmar limpeza?\n\nVocê quer apagar TODAS as memórias?\n\nResponda: sim ou não.`
    )
  }

  function limparChat() {
    setMensagens([])
  }

  function exportarBackup() {
    const dados = {
      nome,
      corFavorita,
      projeto,
      objetivo,
      profissao,
      focoAtual,
      proximaAcao,
      statusProjeto,
      memorias,
      timeline,
      exportadoEm: new Date().toISOString()
    }

    const arquivo = new Blob([JSON.stringify(dados, null, 2)], {
      type: 'application/json'
    })

    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')

    link.href = url
    link.download = 'backup-aeon-aria.json'
    link.click()

    URL.revokeObjectURL(url)
  }

  function importarBackup(evento) {
    const arquivo = evento.target.files[0]
    if (!arquivo) return

    const leitor = new FileReader()

    leitor.onload = (e) => {
      try {
        const dados = JSON.parse(e.target.result)

        salvarPerfil('nome', dados.nome || '')
        salvarPerfil('corFavorita', dados.corFavorita || '')
        salvarPerfil('projeto', dados.projeto || '')
        salvarPerfil('objetivo', dados.objetivo || '')
        salvarPerfil('profissao', dados.profissao || '')
        salvarPerfil('focoAtual', dados.focoAtual || '')
        salvarPerfil('proximaAcao', dados.proximaAcao || '')
        salvarPerfil('statusProjeto', dados.statusProjeto || '')

        atualizarMemorias(dados.memorias || [])
        const eventosImportados = Array.isArray(dados.timeline) ? dados.timeline : []
        setTimeline(eventosImportados)
        localStorage.setItem('timeline', JSON.stringify(eventosImportados))
        adicionarMensagem('aria', 'Backup importado com sucesso.')
      } catch {
        adicionarMensagem('aria', 'Erro ao importar backup. O arquivo parece inválido.')
      }
    }

    leitor.readAsText(arquivo)
    evento.target.value = ''
  }

  function responderContextoPendente(textoOriginal) {
    if (!contextoPendente) return null

    if (contextoPendente === 'perfilTexto') {
      const perfilTexto = textoOriginal.trim()
      if (!perfilTexto) return null

      setContextoPendente(null)
      return atualizarPerfilTexto(perfilTexto)
    }

    const valor = removerPrefixoRespostaCurta(textoOriginal)
    if (!valor) return null

    if (contextoPendente === 'corFavorita') {
      salvarPerfil('corFavorita', valor)
      setContextoPendente(null)
      return `Entendi. Sua cor favorita é ${valor}.`
    }

    if (contextoPendente === 'nome') {
      salvarPerfil('nome', valor)
      setContextoPendente(null)
      return `Prazer, ${valor}! Vou lembrar seu nome.`
    }

    if (contextoPendente === 'projeto') {
      salvarPerfil('projeto', valor)
      salvarMemoria(`Estou criando o projeto ${valor}`, 'projetos')
      setContextoPendente(null)
      return `Entendi. Seu projeto principal é ${valor}.`
    }

    if (contextoPendente === 'objetivo') {
      salvarPerfil('objetivo', valor)
      setContextoPendente(null)
      return `Entendi. Seu objetivo é ${valor}.`
    }

    if (contextoPendente === 'profissao') {
      salvarPerfil('profissao', valor)
      setContextoPendente(null)
      return `Entendi. Sua profissão/área é ${valor}.`
    }

    return null
  }

  function responderConfirmacaoPendente(mensagem) {
    if (!confirmacaoPendente) return null

    const confirmou =
      mensagem === 'sim' ||
      mensagem === 'confirmar' ||
      mensagem === 'confirma' ||
      mensagem === 'pode apagar' ||
      mensagem === 'pode deletar' ||
      mensagem === 'pode limpar'

    const cancelou =
      mensagem === 'nao' ||
      mensagem === 'não' ||
      mensagem === 'cancelar' ||
      mensagem === 'cancela'

    if (confirmou) {
      const acao = confirmacaoPendente
      setConfirmacaoPendente(null)

      if (acao.tipo === 'apagarMemoria') {
        return apagarMemoriaPorId(acao.id)
      }

      if (acao.tipo === 'limparMemorias') {
        return executarLimpezaMemorias()
      }
    }

    if (cancelou) {
      setConfirmacaoPendente(null)
      return 'Beleza. A ação foi cancelada.'
    }

    return 'Confirma a ação? Responda sim ou não.'
  }

  function gerarResposta(textoOriginal) {
    const mensagem = limparTexto(textoOriginal)
    const comandoReconhecido = identificarComando(textoOriginal)
    const fallback =
      'Não entendi totalmente.\n\nQuer que eu salve isso como memória?\nSe sim, escreva: lembrar: sua informação.'

    console.info(
      `[ARIA comandos] ${comandoReconhecido
        ? `identificado: ${comandoReconhecido.id}`
        : 'nenhum comando identificado; usando parser conversacional'}`
    )

    const respostaConfirmacao = responderConfirmacaoPendente(mensagem)
    if (respostaConfirmacao) return respostaConfirmacao

    const respostaContextual = responderContextoPendente(textoOriginal)
    if (respostaContextual) return respostaContextual

    let resposta = fallback

    if (mensagem === 'ajuda' || mensagem === 'comandos') resposta = ajuda()

    else if (mensagem.startsWith('atualizar perfil')) {
      const perfilTexto = textoOriginal
        .replace(/^atualizar perfil\s*:?\s*/i, '')
        .trim()

      if (perfilTexto) resposta = atualizarPerfilTexto(perfilTexto)
      else {
        setContextoPendente('perfilTexto')
        resposta = 'Envie o texto completo que deseja salvar como perfil.'
      }
    }

    else if (comandoReconhecido?.id === 'quem_sou_eu') resposta = mostrarPerfilTexto()

    else if (mensagem.includes('iniciar dia') || mensagem.includes('comecar dia') || mensagem.includes('começar dia')) resposta = iniciarDia()

    else if (comandoReconhecido?.id === 'linha_do_tempo') resposta = respostaLinhaDoTempo()

    else if (comandoReconhecido?.id === 'onde_parei') resposta = ondeParei()

    else if (comandoReconhecido?.id === 'continuar_projeto') resposta = continuarProjeto()

    else if (comandoReconhecido?.id === 'resumo_projeto') resposta = resumirProjetoAtual()

    else if (
      mensagem.includes('qual minha proxima tarefa') ||
      mensagem.includes('qual e minha proxima tarefa')
    ) resposta = respostaProximaTarefa()

    else if (
      mensagem.includes('qual minha prioridade') ||
      mensagem.includes('qual e minha prioridade')
    ) resposta = respostaPrioridadeAtual()

    else if (mensagem.includes('o que estou fazendo agora')) resposta = respostaFazendoAgora()

    else if (comandoReconhecido?.id === 'pendencias') {
      resposta = pendenciasProjeto(filtrarMemoriasPorCategoria('tarefas'))
    }

    else if (mensagem.includes('resumo do dia') || mensagem.includes('resumo de hoje')) resposta = resumoDoDia()

    else if (comandoReconhecido?.id === 'prioridades') resposta = prioridades()

    else if (mensagem.includes('categorias')) resposta = categorias()

    else if (comandoReconhecido?.id === 'memorias_relacionadas') resposta = respostaMemoriasRelacionadas()

    else if (comandoReconhecido?.id === 'proximo_passo') resposta = respostaProximoPasso()

    else if (mensagem.includes('qual o status do projeto') || mensagem.includes('qual status do projeto')) {
      resposta = `Status do projeto:\n${statusProjeto || 'Não definido'}`
    }

    else if (mensagem.includes('qual meu foco atual') || mensagem.includes('qual e meu foco atual')) {
      resposta = `Seu foco atual é:\n${focoAtual || 'Não definido'}`
    }

    else if (mensagem.includes('qual minha proxima acao') || mensagem.includes('qual e minha proxima acao')) {
      resposta = `Sua próxima ação é:\n${proximaAcao || 'Não definida'}`
    }

    else if (mensagem.includes('status do projeto')) {
      const valor = extrairValor(
        ['status do projeto é ', 'status do projeto e '],
        textoOriginal
      )

      salvarPerfil('statusProjeto', valor)
      registrarEvento('projeto', `Status do projeto atualizado: ${valor}`)
      resposta = `Status do projeto atualizado:\n${valor}`
    }

    else if (mensagem.includes('foco atual')) {
      const valor = extrairValor(
        ['foco atual é ', 'foco atual e '],
        textoOriginal
      )

      salvarPerfil('focoAtual', valor)
      registrarEvento('projeto', `Foco atual atualizado: ${valor}`)
      resposta = `Foco atual definido:\n${valor}`
    }

    else if (mensagem.includes('proxima acao')) {
      const valor = extrairValor(
        ['próxima ação é ', 'próxima ação e ', 'proxima acao é ', 'proxima acao e '],
        textoOriginal
      )

      salvarPerfil('proximaAcao', valor)
      registrarEvento('projeto', `Próxima ação atualizada: ${valor}`)
      resposta = `Próxima ação definida:\n${valor}`
    }

    else if (mensagem.includes('exportar backup') || mensagem.includes('baixar backup')) {
      exportarBackup()
      resposta = 'Backup das memórias exportado.'
    }

    else if (mensagem.includes('importar backup')) {
      backupInputRef.current.click()
      resposta = 'Selecione o arquivo de backup para importar.'
    }

    else if (mensagem === 'desfazer' || mensagem.includes('desfazer ultima') || mensagem.includes('desfazer última')) {
      resposta = desfazerUltimaAcao()
    }

    else if (comandoReconhecido?.id === 'editar_memoria') {
      const edicao = extrairEdicaoMemoria(textoOriginal)
      resposta = edicao
        ? editarMemoriaPorId(edicao.referencia, edicao.novoTexto)
        : mencionaIdSemNumero(textoOriginal)
          ? 'Me diga o número do ID. Exemplo: editar memória 1 para novo texto'
          : 'Use: editar memória 1 para novo texto.'
    }

    else if (comandoReconhecido?.id === 'apagar_memoria') {
      const id = extrairReferenciaId(textoOriginal)
      if (!id) {
        resposta = mencionaIdSemNumero(textoOriginal)
          ? 'Me diga o número do ID. Exemplo: apagar memória 1'
          : 'Use: apagar memória 1.'
        return resposta
      }
      const memoria = resolverReferencia(memorias, id)

      if (!memoria) {
        resposta = 'Não encontrei nenhum item com esse ID.'
      } else {
        setConfirmacaoPendente({
          tipo: 'apagarMemoria',
          id
        })

        resposta =
          `⚠️ Confirmar exclusão?\n\n` +
          `Você quer apagar esta memória?\n\n` +
          `${memoria.texto}\n\n` +
          `Responda: sim ou não.`
      }
    }

    else if (comandoReconhecido?.id === 'concluir_pendencia') {
      const id = extrairReferenciaId(textoOriginal)
      const referenciaPorPosicao = !/\bid\s*\d+/i.test(textoOriginal)
      const termo = textoOriginal
        .replace(/^(concluir|finalizar)\s+(tarefa|pendência|pendencia|item)\s*(?:id\s*)?/i, '')
        .trim()

      resposta = mencionaIdSemNumero(textoOriginal)
        ? 'Me diga o número do ID. Exemplo: concluir tarefa 1'
        : id
        ? concluirMemoriaPorId(id, referenciaPorPosicao)
        : termo
          ? concluirMemoriaPorTermo(termo)
          : 'Use: concluir tarefa 1 ou concluir pendência descrição.'
    }

    else if (mensagem.includes('conclui ') || mensagem.includes('concluí ') || mensagem.includes('finalizei ')) {
      resposta = concluirMemoriaPorTermo(
        extrairValor(['concluí ', 'conclui ', 'finalizei '], textoOriginal)
      )
    }

    else if (mensagem.includes('meu nome e ') || mensagem.includes('me chamo ') || mensagem.includes('sou o ') || mensagem.includes('sou a ')) {
      const valor = extrairValor(['meu nome é ', 'meu nome e ', 'me chamo ', 'sou o ', 'sou a '], textoOriginal)
      salvarPerfil('nome', valor)
      resposta = `Prazer, ${valor}! Vou me lembrar disso.`
    }

    else if (mensagem.includes('minha cor favorita e ') || mensagem.includes('gosto da cor ')) {
      const valor = extrairValor(['minha cor favorita é ', 'minha cor favorita e ', 'gosto da cor '], textoOriginal)
      salvarPerfil('corFavorita', valor)
      resposta = `Vou me lembrar que sua cor favorita é ${valor}.`
    }

    else if (mensagem.includes('meu projeto e ') || mensagem.includes('estou criando o projeto ') || mensagem.includes('estou fazendo o projeto ')) {
      const valor = extrairValor(['meu projeto é ', 'meu projeto e ', 'estou criando o projeto ', 'estou fazendo o projeto '], textoOriginal)
      salvarPerfil('projeto', valor)
      resposta = salvarMemoria(`Estou criando o projeto ${valor}`, 'projetos')
    }

    else if (mensagem.includes('meu objetivo e ') || mensagem.includes('meu objetivo principal e ')) {
      const valor = extrairValor(['meu objetivo principal é ', 'meu objetivo principal e ', 'meu objetivo é ', 'meu objetivo e '], textoOriginal)
      salvarPerfil('objetivo', valor)
      resposta = `Vou me lembrar do seu objetivo:\n${valor}`
    }

    else if (mensagem.includes('quero trabalhar com ')) {
      const valor = extrairValor(['quero trabalhar com '], textoOriginal)
      salvarPerfil('objetivo', `Trabalhar com ${valor}`)
      resposta = salvarMemoria(`Objetivo profissional: trabalhar com ${valor}`, 'trabalho')
    }

    else if (mensagem.startsWith('ideia:') || mensagem.includes('tive uma ideia') || mensagem.includes('minha ideia e') || mensagem.includes('seria legal')) {
      resposta = salvarMemoria(extrairMemoria(textoOriginal), 'ideias')
    }

    else if (
      mensagem.includes('quero aprender ') ||
      mensagem.includes('quero criar ') ||
      mensagem.includes('quero fazer ') ||
      mensagem.includes('tenho que ') ||
      mensagem.includes('preciso ') ||
      mensagem.includes('vou fazer ') ||
      mensagem.includes('nao posso esquecer') ||
      mensagem.includes('não posso esquecer')
    ) {
      resposta = salvarMemoria(textoOriginal, 'tarefas')
    }

    else if (pareceTarefaCurta(textoOriginal)) {
      const resultado = salvarMemoria(textoOriginal, 'tarefas')
      resposta = resultado.startsWith('Contexto atualizado.')
        ? `Tarefa criada: ${textoOriginal.trim()}`
        : resultado
    }

    else if (mensagem.includes('minha profissao e ') || mensagem.includes('eu trabalho com ') || mensagem.includes('sou tecnico') || mensagem.includes('sou programador') || mensagem.includes('sou estudante')) {
      const valor = extrairValor(['minha profissão é ', 'minha profissao e ', 'eu trabalho com ', 'sou '], textoOriginal)
      salvarPerfil('profissao', valor)
      resposta = `Vou me lembrar da sua profissão/área:\n${valor}`
    }

    else if (mensagem.startsWith('gosto de ') || mensagem.startsWith('eu gosto de ') || mensagem.startsWith('curto ') || mensagem.startsWith('adoro ') || mensagem.startsWith('amo ')) {
      resposta = salvarMemoria(textoOriginal, 'interesses')
    }

    else if (mensagem.startsWith('lembrar:') || mensagem.startsWith('lembre') || mensagem.startsWith('lembra') || mensagem.startsWith('guarde') || mensagem.startsWith('anote') || mensagem.startsWith('registre') || mensagem.startsWith('nao esqueca')) {
      resposta = salvarMemoria(extrairMemoria(textoOriginal))
    }

    else if (mensagem.includes('qual meu nome') || mensagem.includes('qual e meu nome')) {
      if (nome) resposta = `Seu nome é ${nome}.`
      else {
        setContextoPendente('nome')
        resposta = 'Você ainda não me disse seu nome.\n\nQual é seu nome?'
      }
    }

    else if (mensagem.includes('qual minha cor favorita') || mensagem.includes('qual e minha cor favorita')) {
      if (corFavorita) resposta = `Sua cor favorita é ${corFavorita}.`
      else {
        setContextoPendente('corFavorita')
        resposta = 'Você ainda não me contou sua cor favorita.\n\nQual é?'
      }
    }

    else if (mensagem.includes('qual meu projeto') || mensagem.includes('qual e meu projeto')) {
      if (projeto) resposta = `Seu projeto principal é ${projeto}.`
      else {
        setContextoPendente('projeto')
        resposta = 'Você ainda não me contou qual é seu projeto.\n\nQual projeto você quer que eu acompanhe?'
      }
    }

    else if (mensagem.includes('qual meu objetivo') || mensagem.includes('qual e meu objetivo')) {
      if (objetivo) resposta = `Seu objetivo é ${objetivo}.`
      else {
        setContextoPendente('objetivo')
        resposta = 'Você ainda não me contou seu objetivo.\n\nQual objetivo quer salvar?'
      }
    }

    else if (mensagem.includes('qual minha profissao') || mensagem.includes('com o que eu trabalho')) {
      if (profissao) resposta = `Sua profissão/área é ${profissao}.`
      else {
        setContextoPendente('profissao')
        resposta = 'Você ainda não me contou sua profissão ou área.\n\nQual é?'
      }
    }

    else if (
      pareceBuscaContextual(mensagem) ||
      mensagem.startsWith('buscar ') ||
      mensagem.startsWith('procurar ') ||
      mensagem.startsWith('pesquisar ')
    ) {
      resposta = buscaContextual(textoOriginal)
    }

    else if (mensagem.includes('tarefas concluidas') || mensagem.includes('concluidas')) {
      resposta = `Tarefas concluídas:\n\n${formatarMemorias(memoriasConcluidas())}`
    }

    else if (mensagem.includes('minhas tarefas') || mensagem.includes('tarefas')) {
      resposta = `Suas tarefas/memórias práticas:\n\n${formatarMemorias(filtrarMemoriasPorCategoria('tarefas'))}`
    }

    else if (
      mensagem === 'minhas ideias' ||
      mensagem === 'ideias' ||
      mensagem === 'mostrar ideias'
    ) {
      resposta = listarIdeiasAtivas()
    }

    else if (mensagem.includes('meus projetos')) {
      resposta = `Sobre projetos:\n\n${formatarMemorias(filtrarMemoriasPorCategoria('projetos'))}`
    }

    else if (mensagem.includes('meus interesses') || mensagem.includes('do que eu gosto')) {
      resposta = `Sobre seus interesses:\n\n${formatarMemorias(filtrarMemoriasPorCategoria('interesses'))}`
    }

    else if (mensagem.includes('o que voce sabe sobre mim') || mensagem.includes('o que sabe sobre mim')) {
      resposta = resumoPerfil()
    }

    else if (mensagem.includes('minhas memorias') || mensagem === 'memorias') {
      resposta = `Eu lembro sobre você:\n\n${formatarMemorias(memorias)}`
    }

    if (comandoReconhecido && resposta === fallback) {
      console.warn(`[ARIA comandos] comando sem executor: ${comandoReconhecido.id}`)
      return 'Reconheci o comando, mas não consegui executá-lo. Verifique os dados informados.'
    }

    return resposta
  }

  function enviarMensagemCustomizada(mensagem) {
    if (pensando) return

    registrarSessao()
    const resposta = gerarResposta(mensagem)
    adicionarMensagem('usuario', mensagem)
    setPensando(true)

    setTimeout(() => {
      adicionarMensagem('aria', resposta)
      setPensando(false)
    }, 500)
  }

  function enviarMensagem() {
    if (texto.trim() === '' || pensando) return

    registrarSessao()
    const textoEnviado = texto.trim()
    const resposta = gerarResposta(textoEnviado)

    adicionarMensagem('usuario', textoEnviado)
    setTexto('')
    setPensando(true)

    setTimeout(() => {
      adicionarMensagem('aria', resposta)
      setPensando(false)
    }, 500)
  }

  const tarefaAtual = proximaTarefa()
  const ideiaAtual = ultimaIdeia()
  const categoriasGerenciador = [
    ['todas', 'Todas'],
    ['tarefas', 'Tarefas'],
    ['projetos', 'Projetos'],
    ['ideias', 'Ideias'],
    ['trabalho', 'Trabalho'],
    ['interesses', 'Interesses']
  ]
  const memoriasFiltradas = memorias.filter((memoria) => {
    const correspondeCategoria =
      filtroCategoria === 'todas' || memoria.categoria === filtroCategoria
    const correspondeBusca = limparTexto(memoria.texto || '').includes(
      limparTexto(buscaMemorias)
    )

    return correspondeCategoria && correspondeBusca
  })

  return (
    <div className="app">
      <input
        type="file"
        accept="application/json"
        ref={backupInputRef}
        style={{ display: 'none' }}
        onChange={importarBackup}
      />

      <div className="painel">
        <header className="topo">
          <div className="status">
            <span className="online"></span>
            ARIA ONLINE
          </div>

          <p className="eyebrow">PROTOCOLO ARIA // MEMÓRIA LOCAL</p>
          <h1>ÆON</h1>
          <p className="subtitulo">Seu assistente contextual pessoal.</p>
        </header>

        <section className="cards">
          <div className="card"><span>Nome</span><strong>{nome || 'Não informado'}</strong></div>
          <div className="card"><span>Projeto</span><strong>{projeto || 'Não informado'}</strong></div>
          <div className="card"><span>Status</span><strong>{statusProjeto || 'Não definido'}</strong></div>
          <div className="card"><span>Foco</span><strong>{focoAtual || 'Não definido'}</strong></div>
          <div className="card"><span>Memórias</span><strong>{memoriasAtivas().length}</strong></div>
          <div className="card"><span>Concluídas</span><strong>{memoriasConcluidas().length}</strong></div>
        </section>

        <main className="layout">
          <aside className="lateral">
            <div className="bloco">
              <h2>🌌 Onde você parou</h2>
              <p><strong>Última sessão:</strong> {formatarUltimaSessao(ultimaSessao)}</p>
              <p><strong>Projeto em foco:</strong> {projeto || 'ÆON'}</p>
              <p><strong>Status:</strong> {statusProjeto || 'Não definido'}</p>
              <p><strong>Foco atual:</strong> {focoAtual || 'Não definido'}</p>
              <p><strong>Próxima ação:</strong> {proximaAcao || 'Não definida'}</p>

              <div className="mini-memoria">
                <strong>📋 Próxima tarefa</strong><br />
                {tarefaAtual ? tarefaAtual.texto : 'Nenhuma tarefa ativa no momento.'}
              </div>

              <div className="mini-memoria">
                <strong>💡 Última ideia</strong><br />
                {ideiaAtual ? ideiaAtual.texto : 'Nenhuma ideia salva ainda.'}
              </div>
            </div>

            <div className="bloco">
              <h2>Visão atual</h2>
              <p><strong>Usuário:</strong> {nome || 'Não informado'}</p>
              <p><strong>Projeto:</strong> {projeto || 'Não informado'}</p>
              <p><strong>Status:</strong> {statusProjeto || 'Não definido'}</p>
              <p><strong>Foco atual:</strong> {focoAtual || 'Não definido'}</p>
              <p><strong>Próxima ação:</strong> {proximaAcao || 'Não definida'}</p>
              <p><strong>Objetivo:</strong> {objetivo || 'Não informado'}</p>
              <p><strong>Próxima tarefa:</strong> {tarefaAtual ? tarefaAtual.texto : 'Nenhuma tarefa ativa.'}</p>
              <p><strong>Última ideia:</strong> {ideiaAtual ? ideiaAtual.texto : 'Nenhuma ideia salva.'}</p>
            </div>

            <div className="bloco">
              <h2>Prioridades</h2>
              {filtrarMemoriasPorCategoria('tarefas').slice(-3).reverse().length === 0 ? (
                <p>Nenhuma prioridade salva.</p>
              ) : (
                filtrarMemoriasPorCategoria('tarefas').slice(-3).reverse().map((memoria) => (
                  <div key={memoria.id} className="mini-memoria">
                    📋 [ID: {memoria.id}] {memoria.texto}
                  </div>
                ))
              )}
            </div>

            <div className="bloco">
              <h2>Ideias</h2>
              {filtrarMemoriasPorCategoria('ideias').slice(-3).reverse().length === 0 ? (
                <p>Nenhuma ideia salva.</p>
              ) : (
                filtrarMemoriasPorCategoria('ideias').slice(-3).reverse().map((memoria) => (
                  <div key={memoria.id} className="mini-memoria">
                    💡 [ID: {memoria.id}] {memoria.texto}
                  </div>
                ))
              )}
            </div>

            <div className="acoes-laterais">
              <button onClick={exportarBackup}>Baixar Backup</button>
              <button onClick={() => backupInputRef.current.click()}>Importar Backup</button>
            </div>
          </aside>

          <section className="area-chat">
            <div className="atalhos">
              <button onClick={() => enviarMensagemCustomizada('iniciar dia')}>Iniciar Dia</button>
              <button onClick={() => enviarMensagemCustomizada('continuar projeto')}>Continuar Projeto</button>
              <button onClick={() => enviarMensagemCustomizada('resumir projeto')}>Resumir Projeto</button>
              <button onClick={() => enviarMensagemCustomizada('pendências')}>Pendências</button>
              <button onClick={() => enviarMensagemCustomizada('prioridades')}>Prioridades</button>
              <button onClick={() => enviarMensagemCustomizada('categorias')}>Categorias</button>
            </div>

            <div className="chat" ref={chatRef}>
              {mensagens.length === 0 && (
                <div className="vazio">
                  🌌 Bem-vindo de volta, <strong>{nome || 'Yuri'}</strong>.<br />
                  Projeto principal: <strong>{projeto || 'não informado'}</strong>.<br />
                  Última sessão: <strong>{formatarUltimaSessao(ultimaSessao)}</strong>.<br />
                  Digite <strong>iniciar dia</strong>, <strong>continuar projeto</strong> ou <strong>resumir projeto</strong>.
                </div>
              )}

              {mensagens.map((msg, index) => (
                <div key={index} className={`mensagem ${msg.tipo}`}>
                  <span>{msg.tipo === 'usuario' ? 'Você' : 'ARIA'} • {msg.hora}</span>
                  <p style={{ whiteSpace: 'pre-line' }}>{msg.texto}</p>
                </div>
              ))}

              {pensando && (
                <div className="mensagem aria pensando">
                  <span>ARIA • {horaAtual()}</span>
                  <p>ARIA está pensando<span className="pontos">...</span></p>
                </div>
              )}
            </div>

            <div className="entrada">
              <input
                ref={inputRef}
                type="text"
                placeholder="Digite sua mensagem..."
                value={texto}
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') enviarMensagem()
                }}
              />

              <button onClick={enviarMensagem} disabled={pensando}>
                {pensando ? 'Aguarde...' : 'Enviar'}
              </button>

              <button onClick={limparMemorias}>Limpar Memórias</button>
              <button onClick={limparChat}>Limpar Chat</button>
            </div>
          </section>
        </main>

        <section className="gerenciador-memorias">
          <div className="gerenciador-cabecalho">
            <div>
              <p className="eyebrow">MEMÓRIA LOCAL</p>
              <h2>Gerenciar memórias</h2>
              <p>Visualize, encontre e atualize o contexto salvo pela ARIA.</p>
            </div>
            <strong>{memoriasFiltradas.length} de {memorias.length}</strong>
          </div>

          <div className="gerenciador-controles">
            <input
              type="search"
              placeholder="Buscar memórias..."
              value={buscaMemorias}
              onChange={(e) => setBuscaMemorias(e.target.value)}
            />

            <div className="filtros-memorias">
              {categoriasGerenciador.map(([valor, rotulo]) => (
                <button
                  key={valor}
                  className={filtroCategoria === valor ? 'ativo' : ''}
                  onClick={() => setFiltroCategoria(valor)}
                >
                  {rotulo}
                </button>
              ))}
            </div>
          </div>

          <div className="lista-memorias">
            {memoriasFiltradas.length === 0 ? (
              <p className="gerenciador-vazio">Nenhuma memória encontrada.</p>
            ) : (
              memoriasFiltradas.map((memoria) => (
                <article
                  key={memoria.id}
                  className={`item-memoria ${memoria.status === 'concluida' ? 'concluida' : ''}`}
                >
                  <div className="item-memoria-conteudo">
                    <div className="item-memoria-meta">
                      <span>{memoria.categoria}</span>
                      <span>{memoria.status === 'concluida' ? 'Concluída' : 'Ativa'}</span>
                      <span>ID: {memoria.id}</span>
                    </div>
                    <p>{memoria.texto}</p>
                  </div>

                  <div className="item-memoria-acoes">
                    <button onClick={() => abrirEdicaoMemoria(memoria)}>Editar</button>
                    <button
                      onClick={() => concluirMemoriaVisual(memoria.id)}
                      disabled={memoria.categoria !== 'tarefas' || memoria.status === 'concluida'}
                    >
                      Concluir
                    </button>
                    <button onClick={() => apagarMemoriaVisual(memoria)}>Apagar</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      {memoriaEmEdicao && (
        <div className="modal-fundo" onClick={fecharEdicaoMemoria}>
          <div className="modal-memoria" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">EDITAR MEMÓRIA</p>
            <h2>ID: {memoriaEmEdicao.id}</h2>
            <textarea
              value={textoEdicao}
              onChange={(e) => setTextoEdicao(e.target.value)}
              autoFocus
            />
            <div className="modal-acoes">
              <button onClick={fecharEdicaoMemoria}>Cancelar</button>
              <button onClick={salvarEdicaoMemoria} disabled={!textoEdicao.trim()}>
                Salvar alteração
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
