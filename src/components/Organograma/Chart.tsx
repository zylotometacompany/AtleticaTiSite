import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {Handle,Position,ReactFlow,getViewportForBounds,type Node,type NodeProps,type ReactFlowInstance} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './chart.css'

export type Member={id:string,name:string,sectors:string[]}
export function occupants(c:Card){return c.occupants??[c.id]}
export function rank(c:Card){
 const t=c.title.toLowerCase()
 return /vice.*presid/.test(t)?1:/presid/.test(t)?0:/diretor/.test(t)||c.star?2:3
}
export type Card={occupants?:string[],job?:string,vacant?:boolean,id:string,x:number,y:number,title:string,sector:string,note:string,star:boolean,photo:string}
export type Draft={style?:Settings,cards:Card[],links:{source:string,target:string}[],groups:string[],show:Record<'name'|'sector'|'title'|'photo',boolean>}
export type Directory={organization?:string,sectors:{id:string,name:string}[],theme?:{primaryColor?:string,secondaryColor?:string}}
export type View=Directory&Omit<Draft,'cards'>&{cards:(Card&{name:string})[]}
export type Settings={shape:'round'|'soft'|'square',design:'classic'|'solid'|'minimal',direction:'TB'|'LR',gap:'normal'|'wide'|'compact',accent:string,line:'default'|'straight'|'smoothstep'}
export const defaults:Settings={shape:'soft',design:'classic',direction:'TB',gap:'normal',accent:'',line:'smoothstep'}
type Info={card:Card&{name:string},sector:string,show:Draft['show'],edit:boolean,horizontal:boolean,lead:boolean}
export function Face({src,name}:{src?:string,name:string}){
 const [broken,set]=useState('')
 return src&&src!==broken&&/^(https?:|blob:|\/)/.test(src)?<img className="oc-face" alt="" src={src} referrerPolicy="no-referrer" onError={()=>set(src)}/>:<span className="oc-face">{name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('')||'◆'}</span>
}
export function Portrait({card,sector,show,lead,edit}:Info){
 return <article className={'oc-card'+((card.star||show.title&&rank(card)<3)?' oc-star':'')+(lead?' oc-lead':'')}>
 {show.photo&&<Face src={card.photo} name={show.name?card.name:''}/>}
 <div>{show.title&&card.title&&<b>{card.title}</b>}
 {card.vacant?<strong>Cargo vago</strong>:show.name&&<strong title={card.name}>{card.name}</strong>}
 {show.sector&&sector&&<small>{sector}</small>}
 {card.job&&card.vacant&&!edit?<a className="oc-apply nodrag nopan" href={'/vagas?vaga='+encodeURIComponent(card.job)}>Candidate-se →</a>:card.note&&<small title={card.note}>{card.note}</small>}</div></article>
}
function Person({data}:NodeProps<Node<Info>>){
 return <><Handle type="target" position={data.horizontal?Position.Left:Position.Top}/>
 <Portrait {...data}/><Handle type="source" position={data.horizontal?Position.Right:Position.Bottom}/></>
}
export const types={person:Person,zone:({data}:NodeProps)=><span>{String(data.label)}</span>}
export function graph(view:View,edit=false){
 const {cards,links,show,sectors,style=defaults}=view
 const people=cards.map(card=>({card,show,sector:sectors.find(s=>s.id===card.sector)?.name||'',edit,horizontal:style.direction==='LR',lead:links.some(l=>l.source===card.id)&&!links.some(l=>l.target===card.id)}))
 const groups:Node[]=!show.sector?[]:view.groups.flatMap(id=>{
  const list=cards.filter(m=>m.sector===id)
  if(!list.length)return []
  const x=list.map(m=>m.x),y=list.map(m=>m.y)
  return [{id:'group-'+id,type:'zone',className:'oc-group',draggable:false,selectable:false,connectable:false,zIndex:-1,
    position:{x:Math.min(...x)-12,y:Math.min(...y)-39},data:{label:sectors.find(s=>s.id===id)?.name},
    style:{width:Math.max(...x)-Math.min(...x)+288,height:Math.max(...y)-Math.min(...y)+175,pointerEvents:'none' as const}}]
 })
 const nodes:Node[]=[...groups,...people.map(data=>({id:data.card.id,type:'person',position:{x:data.card.x,y:data.card.y},data}))]
 const edges=links.map(e=>({...e,id:e.source+'>'+e.target,type:style.line,style:{stroke:'var(--oc-wire)',strokeWidth:2.2},pathOptions:{borderRadius:14}}))
 return {nodes,edges,people}
}
export function palette(theme:Directory['theme'],settings=defaults){
 const color=(v?:string)=>v&&/^#[a-f0-9]{6}$/i.test(v)?v:undefined
 return {'--oc':color(settings.accent)||color(theme?.primaryColor)||'#7542db','--oc-alt':color(theme?.secondaryColor)||'#a690ce','--radius':{round:'50%',soft:'15px',square:'4px'}[settings.shape]} as CSSProperties
}
export default function Chart({view,board=false,preview=false}:{view:View,board?:boolean,preview?:boolean}){
 const [hidden,collapse]=useState<string[]>([])
 const sectors=view.show.sector?view.sectors.filter(s=>view.cards.some(c=>c.sector===s.id)):[]
 const cards=view.cards.filter(c=>!hidden.includes(c.sector))
 const ids=new Set(cards.map(c=>c.id))
 const [mode,set]=useState<'map'|'list'>()
 const {nodes,edges,people}=graph({...view,cards,links:view.links.filter(l=>ids.has(l.source)&&ids.has(l.target))})
 const pane=useRef<HTMLDivElement>(null)
 const map=useRef<Pick<ReactFlowInstance,'zoomIn'|'zoomOut'|'fitView'>|null>(null)
 const [size,measure]=useState({width:0,height:0})
 useLayoutEffect(()=>{
  const observer=new ResizeObserver(([entry])=>measure(entry.contentRect))
  observer.observe(pane.current!)
  return ()=>observer.disconnect()
 },[])
 const list=mode?mode==='list':board
 const xs=cards.map(c=>c.x),ys=cards.map(c=>c.y)
 const bounds={x:Math.min(...xs)-20,y:Math.min(...ys)-50,width:Math.max(...xs)-Math.min(...xs)+304,height:Math.max(...ys)-Math.min(...ys)+200}
 const height=Math.min(1000,Math.max(530,Math.round(bounds.height*Math.min(1.08,size.width/bounds.width)+16)))
 const initial=people.length?getViewportForBounds(bounds,size.width,height-52,.003,1.08,.04):undefined
 const section=(p:Info)=>(view.show.title&&rank(p.card)<3)?['Presidência','Vice-presidência','Diretorias'][rank(p.card)]:(view.show.sector&&p.sector||'Equipe')
 const ordered=people.slice().sort((a,b)=> (view.show.title?rank(a.card)-rank(b.card):0)||a.card.y-b.card.y||a.card.x-b.card.x)
 return <section className={'oc-page oc-'+(view.style||defaults).design} style={palette(view.theme,view.style)}>
 <div ref={pane} className="oc-container" onClick={e=>{if(preview&&(e.target as HTMLElement).closest('a'))e.preventDefault()}}>
 <div className="oc-head"><div><span>{view.organization||'Institucional'}</span><h1>{list?'Conheça nossa diretoria':'Estrutura organizacional'}</h1></div>
 <div className="oc-switch"><button aria-pressed={!list} onClick={()=>set('map')}>Organograma</button>
 <button aria-pressed={list} onClick={()=>set('list')}>Diretoria</button></div></div>
 {sectors.length>0&&<div className="oc-filters">{sectors.map(s=><button key={s.id} aria-expanded={!hidden.includes(s.id)} onClick={()=>collapse(hidden.includes(s.id)?hidden.filter(id=>id!==s.id):[...hidden,s.id])}>{hidden.includes(s.id)?'+':'−'} {s.name}</button>)}</div>}
 {!people.length?<p>{hidden.length?'Expanda um setor para ver os cargos.':'Equipe indisponível no momento.'}</p>:list?<div className="oc-list">
 {[...new Set(ordered.map(section))].map(s=><section key={s}><h2>{s||'Equipe'}</h2>
 {ordered.filter(p=>section(p)===s).map(p=>{
 const parents=ordered.filter(q=>view.links.some(l=>l.target===p.card.id&&l.source===q.card.id))
 return <div className="oc-entry" key={p.card.id}><Portrait {...p}/>{parents.length>0&&<div className="oc-reports">Responde a {parents.map(q=>view.show.name&&!q.card.vacant?q.card.name:view.show.title?q.card.title:'Cargo vago').join(', ')}</div>}</div>
 })}</section>)}</div>:
 <div className="oc-map" style={{height}}><ReactFlow<import('@xyflow/react').Node,import('@xyflow/react').Edge> key={size.width+hidden.join(',')} onInit={r=>{map.current=r}} defaultViewport={initial} nodes={nodes} edges={edges} nodeTypes={types} nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} edgesReconnectable={false} deleteKeyCode={null} nodesFocusable={false} edgesFocusable={false}
 minZoom={.003} zoomOnScroll={false} preventScrolling={false} proOptions={{hideAttribution:true}}/>
 <div className="oc-zoom"><button aria-label="Diminuir" onClick={()=>map.current?.zoomOut()}>−</button><button onClick={()=>map.current?.fitView({padding:.07,duration:300})}>Ver tudo</button><button aria-label="Ampliar" onClick={()=>map.current?.zoomIn()}>+</button></div></div>}
 </div></section>
}
