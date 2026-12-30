import { useEffect, useState } from "react";
import Chart,{rank,type View} from '../components/Organograma/Chart'
import { api } from "../service/api";
import { slug } from "../service/tenant";

function useTeam() {
  const [view, set] = useState<View>();
  const [message, status] = useState("Carregando equipe…");
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<View>("/site/organograma/public/" + slug, {
        signal: controller.signal,
      })
      .then(({ data }) =>
        set({
          ...data,
          cards: data.cards.map((c) => ({
            ...c,
            photo:
              c.photo && !c.photo.startsWith("https:")
                ? api.defaults.baseURL +
                  "/site/organograma/public/" +
                  slug +
                  "/photo/" +
                  c.photo
                : c.photo,
          })),
        }),
      )
      .catch((e) => {
        if (!controller.signal.aborted)
          status(
            e.response?.status === 404
              ? "Organograma ainda não publicado."
              : "Não foi possível carregar a equipe.",
          );
      });
    return () => controller.abort();
  }, []);
  return { view, message };
}
export function useBoard() {
  const { view } = useTeam();
  return (view?.cards || [])
    .filter((c) => !c.vacant)
    .sort((a, b) => rank(a) - rank(b) || a.y - b.y || a.x - b.x)
    .slice(0, 3)
    .map((c) => ({
      id: c.id,
      name: c.name || c.title,
      role: c.name ? c.title : "",
      photo: c.photo,
      initials: c.name.slice(0, 2).toUpperCase(),
    }));
}
export default function Team({ board = false }: { board?: boolean }) {
  const { view, message } = useTeam();
  return view ? (
    <Chart view={view} board={board} />
  ) : (
    <section className="oc-page">
      <h1>Nossa equipe</h1>
      <p role="status">{message}</p>
    </section>
  );
}
