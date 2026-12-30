import { FiUser } from "react-icons/fi";


import logo from "../../assets/logo.jpg";

import "./zCardPreview.css";

type ZCardPlan = "MENSAL" | "SEMESTRAL";

interface ZCardPreviewProps {
  issued?: {code:string; validity:string; badge:string};
  name?: string;
  course?: string;
  rgm?: string;
  semester?: string;
  initialBadge?:string|null; plan?: ZCardPlan;
  photoUrl?: string;
}

export default function ZCardPreview({
  issued,
  name = "",
  course = "",
  rgm = "",
  semester = "",
  initialBadge,
  photoUrl = "",
}: ZCardPreviewProps) {
  const badge = initialBadge??"BRONZE";

  return (
    <article className="zcard-card">
      <div className="zcard-card__effects" aria-hidden="true">
        <span />
        <span />
      </div>

      <header className="zcard-card__header">
        <div className="zcard-card__brand">
          <img src={logo} alt="Atlética T.I" />

          <div>
            <span>Atlética T.I</span>
            <strong>ZCARD</strong>
          </div>
        </div>

        <span className="zcard-card__badge">{issued?.badge ?? badge}</span>
      </header>

      <section className="zcard-card__body">
        <div className="zcard-card__identity">
          <span>Membro</span>

          <strong>{name || "SEU NOME AQUI"}</strong>

          <small>
            {course || "CURSO DE TECNOLOGIA"}
            {semester ? ` • ${semester}º SEMESTRE` : ""}
          </small>
        </div>

        <div className="zcard-card__photo">
          {photoUrl ? (
            <img src={photoUrl} alt={`Foto de ${name || "aluno"}`} />
          ) : (
            <FiUser aria-hidden="true" />
          )}
        </div>
      </section>

      <footer className="zcard-card__footer">
        <div className="zcard-card__data">
          <div>
            <span>RGM</span>
            <strong>{rgm || "—"}</strong>
          </div>

          <div>
            <span>Validade</span>
            <strong>{issued?.validity ?? "—"}</strong>
          </div>
        </div>

        {issued ? <strong>{issued.code}</strong> : <strong>ZCard Connect</strong>}
      </footer>
    </article>
  );
}