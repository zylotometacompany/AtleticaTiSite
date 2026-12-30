import {FiArrowUpRight,FiCreditCard,FiDownload,FiCheckCircle} from 'react-icons/fi'
import './membership.css'
import {CardFinance} from './zCardRequest/Offers'
import {StatusBadge} from '../components/StatusBadge'
import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {useCompradorAuth,type Comprador} from '../hooks/store/comprador/useCompradorAuth'
import {api} from '../service/api'
import {slug} from '../service/tenant'
import ZCardPreview from '../components/zCardPreview/zcardPreview'

export function date(value:string|null){
  return value ? new Date(value).toLocaleDateString('pt-BR') : 'Não informada'
}

export function Profile(){
  const {me}=useCompradorAuth()
  const [user,setUser]=useState<Comprador|null>(null)
  const [failed,fail]=useState(false)
  useEffect(()=>{
    let live=true
    me().then(data=>{if(live)setUser(data)}).catch(()=>{if(live)fail(true)})
    return ()=>{live=false}
  },[me])
  return <section className="account"><h1>Meu perfil</h1>
    {!user ? <p role="status">{failed?'Não foi possível consultar seu perfil. Entre novamente.':'Carregando perfil…'}</p> :
    <article className="account-panel">
      {user.picture && <img width="72" height="72" referrerPolicy="no-referrer" src={user.picture} alt="Foto da conta Google" />}
      <h2>{user.name}</h2>
      <h3>Dados pessoais</h3>
      <dl>{Object.entries({'E-mail':user.email,Telefone:user.phone,CPF:user.cpf}).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value || "Não informado"}</dd></div>)}</dl>
      <h3>Dados acadêmicos</h3>
      <dl>{Object.entries({RGM:user.rgm,Curso:user.curso,Semestre:user.semestre,Atlética:user.atletica?.name})
        .map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value || 'Não informado'}</dd></div>)}</dl>
    </article>}
  </section>
}

type Card={
  badge:string;appAccess:boolean;refusal:string|null;contract:{name:string}|null
  id:string;status:string;documentStatus:string;plan:'MENSAL'|'SEMESTRAL';paymentStatus:string
  createdAt:string;activatedAt:string|null;validUntil:string|null;expired:boolean;activationPending:boolean
  credential:null|{memberCode:string;name:string;rgm:string;curso:string;semestre:number|null;badge:string}
}
export function useCards(enabled:boolean){
  const [cards,setCards]=useState<Card[]>()
  const [failed,fail]=useState(false)
  useEffect(()=>{
    if(!enabled)return
    const controller=new AbortController()
    api.get<Card[]>('/zcard/'+slug+'/mine',{signal:controller.signal})
      .then(r=>setCards(r.data)).catch(()=>{if(!controller.signal.aborted)fail(true)})
    return ()=>controller.abort()
  },[enabled])
  return {cards,failed}
}

function StudentAccess({card,short=false}:{card:Card;short?:boolean}){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  if(!card.activationPending && !card.appAccess)return null
  async function open(action:'install'|'login'|'recover'){
    if(action==='recover'&&!window.confirm('Gerar um novo convite? O link anterior deixará de funcionar. Ao definir uma nova senha, as sessões e chaves anteriores serão revogadas.'))return
    setBusy(true)
    setError('')
    try{
      const {data}=await api.post<{url:string}>('/zcard/'+slug+'/cards/'+card.id+'/student',{action})
      const target=new URL(data.url)
      if(target.protocol!=='https:' && !(target.protocol==='http:' && target.hostname==='localhost'))throw Error()
      window.location.assign(target.href)
    }catch{
      setError('Não foi possível abrir o ZCard. Confira o vínculo da conta e a situação da associação antes de tentar novamente.')
    }finally{setBusy(false)}
  }
  return <div className="student-access" aria-busy={busy}>
    {!short && <p>{card.activationPending?'Instale o aplicativo e confirme sua identidade para definir sua senha.':'Acesse sua carteirinha, seus pontos e os benefícios da atlética.'}</p>}
    <button className="student-install" disabled={busy} onClick={()=>open('install')}><FiDownload aria-hidden/> Instalar meu ZCard</button>
    {card.appAccess && <>
      <button disabled={busy} onClick={()=>open('login')}>Abrir ZCard <FiArrowUpRight aria-hidden/></button>
      {!short && <button disabled={busy} onClick={()=>open('recover')}>Recuperar acesso</button>}
    </>}
    {busy&&<p role="status">Preparando acesso…</p>}
    {error&&<p role="alert">{error}</p>}
  </div>
}

function MembershipHeader({card}:{card:Card}){
  return <div className="membership-head" data-tier={card.badge}>
    <div className="membership-brand"><FiCreditCard aria-hidden/> ZCard <span>{card.badge}</span></div>
    <h2>{card.activationPending?'Seu ZCard está esperando por você.':card.contract?.name??(card.plan==='MENSAL'?'Plano mensal':'Plano semestral')}</h2>
    <div className="membership-caption">{card.activationPending?<><FiCheckCircle aria-hidden/> Aguardando ativação</>:<StatusBadge value={card.expired?'EXPIRADO':card.status}/>}
    {card.activationPending && <span>{card.contract?.name??card.plan}</span>}</div>
  </div>
}

export function CardSummary({card,compact=false}:{card:Card;compact?:boolean}){
  const [now,tick]=useState(Date.now)
  const until=card.validUntil ? Date.parse(card.validUntil) : Infinity
  useEffect(()=>{
    if(!Number.isFinite(until)||until<=now)return
    const timer=setTimeout(()=>tick(Date.now()),Math.min(until-Date.now(),2147483647))
    return ()=>clearTimeout(timer)
  },[until,now])
  const expired=card.expired||until<=now
  const status=card.status==='BLOQUEADO'?'BLOQUEADO':expired?'EXPIRADO':
    card.status==='ATIVO'&&!card.credential?'INDISPONÍVEL':card.status
  const issued=!expired && card.status==='ATIVO' && card.credential
  return <>
    <MembershipHeader card={card}/>
    {compact ? <p>Documentos <StatusBadge value={card.documentStatus}/> · Pagamento <StatusBadge value={card.paymentStatus}/></p> : <>
      <dl>
        <div><dt>Solicitação em {date(card.createdAt)}</dt><dd>{card.documentStatus==="APROVADO"?"Aprovada":card.documentStatus==="RECUSADO"?"Recusada":"Em avaliação"}</dd></div>
        <div><dt>Análise documental</dt><dd><StatusBadge value={card.documentStatus}/></dd></div>
        <div><dt>Plano</dt><dd>{card.plan==='MENSAL'?'Mensal':'Semestral'}</dd></div>
        <div><dt>Pagamento</dt><dd><StatusBadge value={card.paymentStatus}/></dd></div>
        <div><dt>Validade</dt><dd>{date(card.validUntil)}</dd></div>
        {card.activatedAt && <div><dt>Ativação</dt><dd>{date(card.activatedAt)}</dd></div>}
      </dl>
      {card.refusal && <p><strong>Motivo da recusa</strong> · {card.refusal}</p>}
      <StudentAccess card={card}/>
      {issued ? <ZCardPreview name={issued.name} course={issued.curso} rgm={issued.rgm}
        semester={issued.semestre?.toString()} plan={card.plan}
        issued={{code:issued.memberCode,validity:date(card.validUntil),badge:issued.badge}}/> :
        !expired && <p>{card.documentStatus==='RECUSADO'||status==='BLOQUEADO'?'Entre em contato com a atlética para regularizar seu ZCard.':
        card.documentStatus!=='APROVADO'?'Aguarde a análise dos documentos.':
        ['PENDENTE','ATRASADO'].includes(card.paymentStatus)?'Confira a situação financeira abaixo.':card.activationPending?null:'Carteirinha indisponível.'}</p>}
    </>}
    <CardFinance id={card.id}/>
  </>
}

export function MyCards({embedded=false}:{embedded?:boolean}){
  const {cards,failed}=useCards(true)
  if(embedded && cards){
    const current=cards.find(c=>c.activationPending)||cards.find(c=>c.appAccess)||cards[0]
    return <section className="account zc-summary">
      <div className="zc-mini" data-tier={current?.badge}><FiCreditCard aria-hidden/><b>ZCard</b><small>{current?.badge}</small></div>
      <div><h2>Meu ZCard</h2>
        <strong>{current?.activationPending?'Seu ZCard está esperando por você.':current?.contract?.name??current?.plan??'Conheça os planos da sua atlética'}</strong>
        {current && <div className="zc-facts">
          {current.activationPending?<span>Aguardando ativação</span>:<StatusBadge value={current.expired?'EXPIRADO':current.status}/>}
          <span>Documentação <StatusBadge value={current.documentStatus}/></span>
          <span>Pagamento <StatusBadge value={current.paymentStatus}/></span>
          {current.validUntil&&<span>Até {date(current.validUntil)}</span>}
        </div>}
        {current?.refusal && <p>{current.refusal}</p>}
      </div>
      <div>{current && <StudentAccess card={current} short/>}
        <Link to={current?'/minha-conta/zcard':'/zcard'}>{current?(['PENDENTE','ATRASADO'].includes(current.paymentStatus)&&current.documentStatus==='APROVADO'?'Detalhes e regularização':'Ver detalhes'):'Ver planos'} <FiArrowUpRight aria-hidden/></Link>
      </div>
    </section>
  }
  return <section className="account membership"><h1>Meu ZCard</h1>
    {failed ? <p role="alert">Não foi possível consultar suas solicitações. <button onClick={()=>location.reload()}>Tentar novamente</button></p> :
      !cards ? <p className="zc-loading" role="status">Consultando sua associação…</p> : <>
        {!cards.length && <div className="account-panel"><h2>Seu primeiro ZCard</h2><p>Escolha um plano e envie seus documentos. Você poderá acompanhar cada etapa aqui.</p></div>}
        {cards.map(card=><article key={card.id} className="account-panel"><CardSummary card={card}/></article>)}
        {cards.length===0 &&
          <Link to="/zcard">Solicitar ZCard</Link>}
      </>}
  </section>
}
