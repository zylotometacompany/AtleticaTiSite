import {useEffect,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {api} from '../service/api'
import {slug} from '../service/tenant'
import './jobs.css'
type Job={id:string;title:string;description:string;requirements:string;places:number;ends:string;questions:string[];setor:{name:string}}
type Entry={id:string;jobId:string;createdAt:string;job:{title:string;status:string;ends:string;setor:{name:string}};status:string}
import {StatusBadge} from '../components/StatusBadge'
function useHistory(logged:boolean){
 const [mine,history]=useState<Entry[]>([])
 const [list,move]=useState(1)
 const [tick,reload]=useState(0)
 const [loading,load]=useState(logged)
 const [error,fail]=useState('')
 const [notice,notify]=useState('')
 const [busy,lock]=useState(false)
 useEffect(()=>{
  if(!logged)return
  const controller=new AbortController()
  load(true)
  fail('')
  api.get<Entry[]>(base+'/mine',{params:{page:list},signal:controller.signal})
   .then(r=>history(r.data))
   .catch(()=>{if(!controller.signal.aborted)fail('Erro ao consultar candidaturas.')})
   .finally(()=>{if(!controller.signal.aborted)load(false)})
  return ()=>controller.abort()
 },[logged,list,tick])
 async function send(action:Promise<unknown>,reset=false){
  notify('');lock(true)
  try{await action;notify(reset?'Candidatura enviada. Acompanhe o resultado em Minhas candidaturas.':'Desistência registrada.');if(reset)move(1);reload(t=>t+1)}
  catch{fail(reset?'Confira as respostas, o prazo e se já existe uma inscrição.':'Não foi possível desistir. Confira o status da candidatura.')}
  finally{lock(false)}
 }
 return {notice,mine,list,move,loading,error,busy,send,retry:()=>reload(t=>t+1)}
}
function History({state,compact=false}:{state:ReturnType<typeof useHistory>;compact?:boolean}){
 const {mine,list,move,loading,error,busy,send,retry}=state
 if(loading)return <p role="status">Carregando candidaturas…</p>
 if(error)return <p role="alert">{error} <button onClick={retry}>Atualizar</button></p>
 return <>
 {!mine.length&&<p>{list===1?'Você ainda não se candidatou.':'Nenhuma candidatura nesta página.'}</p>}
 {mine.map(x=><article className="account-panel" key={x.id}>
   <h2>{x.job.title}</h2>
   <p>{x.job.setor.name} · <StatusBadge value={x.status}/></p>
   {x.job.status==='CANCELADA'&&<p>Vaga cancelada</p>}
   {!compact&&<dl>
     <div><dt>Candidatura</dt><dd>{new Date(x.createdAt).toLocaleString('pt-BR')}</dd></div>
     <div><dt>Processo seletivo</dt><dd><StatusBadge value={x.job.status}/></dd></div>
     <div><dt>Fim das inscrições</dt><dd>{new Date(x.job.ends).toLocaleString('pt-BR')}</dd></div>
   </dl>}
   {x.job.status!=='CANCELADA'&&['PENDENTE','EM_ANALISE'].includes(x.status)&&<button className="withdraw" disabled={busy} onClick={()=>{
    if(confirm('Desistir desta vaga? Não será possível se inscrever novamente.'))void send(api.patch(base+'/'+x.id+'/withdraw'))
   }}>Desistir</button>}
 </article>)}
 {list>1&&<button disabled={busy} onClick={()=>move(list-1)}>Anterior</button>}
 {mine.length===30&&<button disabled={busy} onClick={()=>move(list+1)}>Próxima</button>}
 <Link to={compact?'/minha-conta/candidaturas':'/vagas'}>{compact?'Acompanhar candidaturas':'Ver vagas disponíveis'}</Link>
 </>
}
export function Applications(){
 const state=useHistory(true)
 return <section className="account"><h1>Minhas candidaturas</h1><p role="status">{state.notice}</p><History state={state}/></section>
}
const base='/jobs/'+slug
export default function Jobs(){
 const [params,set]=useSearchParams()
 const vaga=params.get("vaga")
 const page=Number(params.get('page')||1)
 const logged=!!sessionStorage.getItem('@atletica-ti-client:token')
 const [rows,update]=useState<Job[]>([])
 const state=useHistory(logged)
 const {mine,busy,send}=state
 const [message,notify]=useState('Carregando vagas…')
 useEffect(()=>{
  const controller=new AbortController()
  api.get(base,{params:vaga?{vaga}:{page},signal:controller.signal}).then(r=>{update(r.data);notify(r.data.length?'':'Nenhuma vaga aberta neste período.')}).catch(()=>{if(!controller.signal.aborted)notify('Não foi possível consultar as vagas.')})
  return ()=>controller.abort()
 },[page,vaga])
 return <main className="selection">
 <header className="selection-heading"><div><span>Processo seletivo</span><h1>Vagas abertas</h1></div>
 <Link to={logged?'/minha-conta/candidaturas':'#historico'}>Minhas candidaturas</Link></header>
 <p>Conheça os setores da atlética e escolha onde quer participar.</p>
 {state.notice&&<p className="selection-notice" role="status">{state.notice}</p>}
 {vaga&&<Link to="/vagas">Todas as vagas</Link>}<div className="selection-grid">
 {message&&<p className="selection-empty" role="status">{message}</p>}
 {rows.map(j=><article key={j.id}>
 <small>{j.setor.name} · {j.places} {j.places===1?'vaga':'vagas'}</small>
 <h2>{j.title}</h2><p>Inscrições até {new Date(j.ends).toLocaleString()}</p>
 <details open={params.get('vaga')===j.id}><summary>Detalhes e inscrição</summary>
 <p>{j.description}</p><strong>Requisitos</strong><p>{j.requirements}</p>
 {!logged?<Link to="/login" state={{from:'/vagas?vaga='+j.id+'&page='+page}}>Entrar com Google para participar</Link>:
 state.loading ? <p>Consultando candidaturas…</p> : mine.some(x=>x.jobId===j.id)?<p className="selection-notice" role="status">Inscrição registrada. <Link to="/minha-conta/candidaturas">Acompanhar</Link></p>:
 <form aria-busy={busy} onSubmit={e=>{
  e.preventDefault()
  void send(api.post(base+'/'+j.id+'/apply',{answers:new FormData(e.currentTarget).getAll('answer')}),true)
 }}>
 {j.questions.map((q,i)=><label key={i}>{i+1}. {q}<textarea placeholder="Escreva sua resposta" name="answer" required maxLength={1500}/></label>)}
 {state.error&&<p role="alert">{state.error}</p>}<button disabled={busy}>{busy?'Enviando…':'Enviar candidatura'}</button></form>}
 </details></article>)}
 </div>
 {page>1&&<button onClick={()=>set({page:String(page-1)})}>Anterior</button>}
 {rows.length===30&&<button onClick={()=>set({page:String(page+1)})}>Próxima</button>}
 <h2 id="historico">Minhas candidaturas</h2>
 {!logged?<Link to="/login" state={{from:'/vagas'}}>Entrar com Google</Link>:<History state={state} compact/>}
 </main>
}
