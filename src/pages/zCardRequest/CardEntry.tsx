import { usePlans, Terms } from './Offers'
import { CardSummary, useCards } from '../Account'
import { Link, useLocation } from 'react-router-dom'
import ZCardRequest from './zCardRequest'
import '../jobs.css'

export default function CardEntry() {
  const logged = !!sessionStorage.getItem('@atletica-ti-client:token')
  const { cards, failed } = useCards(logged)
  const { plans, error } = usePlans()
  const selected = new URLSearchParams(useLocation().search).get('plano')
  if (logged && cards?.length === 0 && plans?.some((p) => p.plan === selected))
    return <ZCardRequest offers={plans} />
  return (
    <main className="selection zc-plans">
      <header className="selection-heading">
        <div>
          <span>Carteirinha digital</span>
          <h1>ZCard</h1>
          <p>Sua associação, carteirinha e benefícios em um só lugar.</p>
        </div>
        {logged && <Link to="/minha-conta/zcard">Meu ZCard</Link>}
      </header>
      {logged && !cards && !failed && <p role="status">Buscando suas solicitações…</p>}
      {cards?.map((c) => (
        <article key={c.id}>
          <CardSummary card={c} compact />
        </article>
      ))}
      {failed && <p>Não foi possível consultar suas solicitações. Entre novamente.</p>}
      {(!logged || cards?.length === 0) && (
        <>
          <h2>Escolha seu plano</h2>
          <p>
            {logged
              ? 'Confira os dados e envie seus documentos na próxima etapa.'
              : 'Após escolher o plano, entre com o Google para continuar.'}
          </p>
          <div className="selection-grid">
            {error
              ? 'Não foi possível consultar os planos.'
              : !plans
                ? 'Carregando…'
                : !plans.length
                  ? 'Sem planos disponíveis.'
                  : plans.map((o) => {
                      const p = o.plan
                      const from = '/zcard?plano=' + p
                      return (
                        <Link key={p} to={logged ? from : '/login'} state={{ from }} className="plan-choice">
                          <Terms offer={o} />
                          <span>Solicitar ZCard →</span>
                        </Link>
                      )
                    })}
          </div>
        </>
      )}
    </main>
  )
}
