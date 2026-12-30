import './StatusBadge.css'
const labels:Record<string,string>={
 PENDENTE:'Pendente',EM_ANALISE:'Em análise',APROVADA:'Aprovada',REPROVADA:'Reprovada',
 DESISTENCIA:'Desistência',ABERTA:'Aberta',ENCERRADA:'Encerrada',CANCELADA:'Cancelada',
 ATIVO:'Ativo',INATIVO:'Inativo',BLOQUEADO:'Bloqueado',EXPIRADO:'Expirado',INDISPONÍVEL:'Indisponível',
 PAGO:'Pago',ATRASADO:'Em atraso',ISENTO:'Isento',APROVADO:'Aprovado',RECUSADO:'Recusado',
}
export function StatusBadge({value}:{value:string}){
 const tone=['ATIVO','PAGO','ISENTO','ABERTA','APROVADO','APROVADA'].includes(value)?'positive':
 ['BLOQUEADO','RECUSADO','REPROVADA','CANCELADA','ATRASADO'].includes(value)?'negative':
 ['PENDENTE','EM_ANALISE'].includes(value)?'waiting':'neutral'
 return <span className={'ath-status '+tone}>{labels[value]??'Em atualização'}</span>
}
