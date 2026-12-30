import { useState, useEffect } from 'react'
import { api } from '../../service/api'
import { slug } from '../../service/tenant'

export type Offer = {
  id: string
  plan: 'MENSAL' | 'SEMESTRAL'
  initialBadge: string | null
  name: string
  description: string
  priceCents: number
  months: number
  benefits: string[]
  conditions: string
}
const money = (n: number) => (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const root = '/zcard/' + slug
export function usePlans() {
  const [plans, set] = useState<Offer[]>()
  const [error, fail] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    api
      .get(root + '/plans', { signal: controller.signal })
      .then((r) => set(r.data))
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [])
  return { plans, error }
}
export function Terms({ offer: o }: { offer: Offer }) {
  return (
    <span style={{ display: 'grid', gap: 8, whiteSpace: 'normal', textAlign: 'left' }}>
      <strong>
        {o.name} <span className="zc-price">{money(o.priceCents)}</span>
      </strong>
      <span>
        {o.months} {o.months === 1 ? 'mês' : 'meses'}{' '}
        {o.initialBadge && '· Categoria inicial ' + o.initialBadge}
      </span>
      <span>{o.description}</span>
      {o.benefits.map((b, i) => (
        <span key={i}>✓ {b}</span>
      ))}
      <small>{o.conditions}</small>
    </span>
  )
}
const states: Record<string, string> = {
  CREATED: 'Checkout iniciado',
  PENDING: 'Em processamento',
  APPROVED: 'Pago',
  REJECTED: 'Recusado',
  CANCELLED: 'Cancelado',
  REVIEW: 'Em revisão',
  REFUNDED: 'Estornado',
  CHARGED_BACK: 'Contestado',
}
type Summary = {
  offer: Offer | null
  contract: Offer | null
  cycle: number
  pending: boolean
  paymentStatus: string
  history: { id: string; createdAt: string; state: string; offer: Offer }[]
}
export function CardFinance({ id }: { id: string }) {
  const path = root + '/cards/' + id
  const [data, set] = useState<Summary>()
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  useEffect(() => {
    const c = new AbortController()
    api
      .get(path + '/finance', { signal: c.signal })
      .then((r) => set(r.data))
      .catch(() => {
        if (!c.signal.aborted) fail('Não foi possível consultar as cobranças.')
      })
    return () => c.abort()
  }, [path])
  async function pay() {
    wait(true)
    try {
      const r = await api.post(
        path + '/checkout',
        { offerId: data?.offer?.id, cycle: data?.cycle },
        { headers: { 'Idempotency-Key': crypto.randomUUID() } },
      )
      window.location.assign(r.data.url)
    } catch {
      fail('Confira a situação e as condições do plano atualizando a página antes de tentar novamente.')
      wait(false)
    }
  }
  return (
    <section>
      {data?.contract && (
        <details>
          <summary>Condições contratadas</summary>
          <Terms offer={data.contract} />
        </details>
      )}
      {data?.history.map((h) => (
        <details key={h.id}>
          <summary>
            {new Date(h.createdAt).toLocaleDateString('pt-BR')} · {states[h.state]} ·{' '}
            {money(h.offer.priceCents)}
          </summary>
          <Terms offer={h.offer} />
        </details>
      ))}
      {data?.pending ? (
        <p>Aguarde a confirmação do Mercado Pago. Atualize a página para consultar a situação.</p>
      ) : data?.offer ? (
        <div className="selection-grid">
          <button className="plan-choice" disabled={busy} onClick={pay}>
            <Terms offer={data.offer} />
            <strong>
              {busy
                ? 'Abrindo checkout…'
                : data.paymentStatus === 'PAGO'
                  ? 'Renovar pelo Mercado Pago'
                  : 'Pagar pelo Mercado Pago'}
            </strong>
          </button>
        </div>
      ) : (
        data &&
        data.paymentStatus !== 'ISENTO' && (
          <p>Sem cobrança disponível. Para regularizar, consulte a atlética.</p>
        )
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
