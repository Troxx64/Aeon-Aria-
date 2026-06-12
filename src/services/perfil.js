export function carregarPerfil() {
  return {
    nome: localStorage.getItem('nome') || '',
    corFavorita: localStorage.getItem('corFavorita') || '',
    projeto: localStorage.getItem('projeto') || '',
    objetivo: localStorage.getItem('objetivo') || '',
    profissao: localStorage.getItem('profissao') || '',
    focoAtual: localStorage.getItem('focoAtual') || '',
    proximaAcao: localStorage.getItem('proximaAcao') || '',
    statusProjeto: localStorage.getItem('statusProjeto') || ''
  }
}

export function salvarPerfilStorage(chave, valor) {
  const valorLimpo = valor.trim()

  if (!valorLimpo) return ''

  localStorage.setItem(chave, valorLimpo)

  return valorLimpo
}