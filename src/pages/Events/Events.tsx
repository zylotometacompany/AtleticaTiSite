import {useEffect,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {FiArrowUpRight,FiArrowLeft,FiArrowRight,FiCalendar,FiClock,FiMapPin} from 'react-icons/fi'
import {api} from '../../service/api'
import {slug} from '../../service/tenant'
import './Events.css'

export type Palette={primaryColor?:string;secondaryColor?:string}
function colors(theme?:Palette){
  const valid=(v?:string)=>v&&/^#[a-f0-9]{6}$/i.test(v)?v:undefined
  return {'--brand':valid(theme?.primaryColor),'--brand-alt':valid(theme?.secondaryColor)} as React.CSSProperties
}
export type Item={id:string;title:string;description:string;location:string;address?:string;imageUrl?:string;
  eventDate:string;endsAt?:string;buttonUrl?:string;free:boolean;status:string;closed:boolean;closesAt:string;theme?:Palette}
type Page={theme?:Palette;items:Item[];hasNext:boolean}
const base='/site/events/public/'+slug
const day=(v:string)=>new Date(v).toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'})
const hour=(v:string)=>new Date(v).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
function useEvents(url:string){
  const [data,set]=useState<Page>()
  const [failed,fail]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    set(undefined);fail(false)
    api.get<Page|Item>(url,{signal:controller.signal}).then(({data})=>{
      if(!controller.signal.aborted)set('items' in data?data:{items:[data],hasNext:false,theme:data.theme})
    }).catch(()=>{if(!controller.signal.aborted)fail(true)})
    return ()=>controller.abort()
  },[url])
  return {data,failed}
}
export function EventCard({item:e,detail=false}:{item:Item;detail?:boolean}){
  const end=Date.parse(e.closesAt||e.endsAt||e.eventDate)
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    if(end<=now)return
    const t=setTimeout(()=>tick(Date.now()),Math.min(end-Date.now(),2147483647))
    return ()=>clearTimeout(t)
  },[end,now])
  const cancelled=e.status==='CANCELADO',closed=e.closed||now>=end
  const Heading=detail?'h1':'h3'
  return <article className={'agenda-card'+(detail?' agenda-detail':'')}>
    <div className="agenda-art">
      {e.imageUrl?<img src={api.defaults.baseURL+e.imageUrl} alt="" loading={detail?'eager':'lazy'}/>:
        <span>{new Date(e.eventDate).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span>}
      <div>{cancelled?<b className="cancelled">Cancelado</b>:closed?<b>Encerrado</b>:null}{e.free&&<b className="free">Gratuito</b>}</div>
    </div>
    <div className="agenda-info">
      <Heading>{e.title}</Heading>
      <p><FiCalendar/>{day(e.eventDate)}</p>
      <p><FiClock/>{hour(e.eventDate)}{e.endsAt&&' – '+(day(e.endsAt)!==day(e.eventDate)?day(e.endsAt)+' · ':'')+hour(e.endsAt)}</p>
      <p><FiMapPin/>{[e.location,detail&&e.address].filter(Boolean).join(' · ')||'Local a definir'}</p>
      {detail?<><div className="agenda-copy">{e.description}</div>
        {!cancelled&&!closed&&e.buttonUrl?.startsWith('https://')&&
          <a className="agenda-action" target="_blank" rel="noopener noreferrer" href={e.buttonUrl}>Comprar ingressos <FiArrowUpRight/></a>}
      </>:<Link className="agenda-action" to={'/eventos/'+e.id}>Ver detalhes <FiArrowRight/></Link>}
    </div>
  </article>
}
function Cards({items}:{items:Item[]}){
  return <div className="agenda-grid">{items.map(item=><EventCard key={item.id} item={item}/>)}</div>
}
export function Upcoming({items,theme}:{items:Item[];theme?:Palette}){
  if(!items.length)return null
  return <section className="agenda" style={colors(theme)}><div className="agenda-title"><h2>Próximos eventos</h2>
    <Link to="/eventos">Todos os eventos <FiArrowRight/></Link></div><Cards items={items}/></section>
}
export default function Events(){
  const {id}=useParams()
  const [params,set]=useSearchParams()
  const period=params.get('period')==='past'?'past':'agenda'
  const page=Number(params.get('page')||1)
  useEffect(()=>{window.scrollTo(0,0)},[id,period,page])
  const {data,failed}=useEvents(base+(id?'/'+encodeURIComponent(id):'?period='+period+'&page='+page))
  return <section className="agenda" style={colors(data?.theme)}>
    {id?<Link to="/eventos"><FiArrowLeft/> Todos os eventos</Link>:
      <div className="agenda-title"><h1>Eventos</h1><div>
        {['agenda','past'].map(p=><button key={p} aria-pressed={p===period} onClick={()=>set({period:p})}>{p==='agenda'?'Agenda':'Anteriores'}</button>)}
      </div></div>}
    {failed?<div className="agenda-empty" role="alert">Não foi possível consultar a agenda ou o evento.<button onClick={()=>window.location.reload()}>Tentar novamente</button></div>:
      !data||(id&&data.items[0]?.id!==id)?<p role="status">Carregando eventos…</p>:id?<EventCard key={data.items[0].id} item={data.items[0]} detail/>:<>
      {!data.items.length?<div className="agenda-empty"><FiCalendar size={28}/><h3>{period==='agenda'?'Agenda sem novos eventos':'Sem eventos anteriores'}</h3><p>{period==='agenda'?'Os próximos encontros da atlética serão divulgados aqui.':'Consulte a agenda para ver o que vem por aí.'}</p><button onClick={()=>set({period:period==='past'?'agenda':'past'})}>{period==='past'?'Ver agenda':'Ver anteriores'}</button></div>:<Cards items={data.items}/>}
      {page>1&&<button onClick={()=>set({period,page:String(page-1)})}>Anterior</button>}
      {data.hasNext&&<button onClick={()=>set({period,page:String(page+1)})}>Próxima</button>}
    </>}
  </section>
}
