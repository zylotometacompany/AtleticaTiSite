export function safeReturn(path:unknown){
  return typeof path==='string' && /^\/(checkout|zcard|vagas|loja|minha-conta\/(compras|perfil|zcard|candidaturas)|pedido\/[a-f0-9-]+\/(sucesso|pendente|falha|comprovante))(\?[a-zA-Z0-9=&_-]+)?$/.test(path)?path:'/minha-conta/compras'
}
