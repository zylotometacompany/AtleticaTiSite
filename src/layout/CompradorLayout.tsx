import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { FiUser, FiCreditCard, FiBriefcase, FiHome, FiLogOut, FiShoppingBag } from "react-icons/fi";

import "./CompradorLayout.css";
import { useCompradorAuth } from "../hooks/store/comprador/useCompradorAuth";

export function CompradorLayout() {
  const navigate = useNavigate();

  const { logout, getStoredComprador } = useCompradorAuth();

  const comprador = getStoredComprador();

  function handleLogout() {
    logout();

    navigate("/loja", {
      replace: true,
    });
  }

  return (
    <main className="buyer-layout">
      <div className="buyer-layout-grid" />

      <aside className="buyer-sidebar">
        <div className="buyer-sidebar-brand">
          <span>{comprador?.atletica?.name||"Área do estudante"}</span>

          <strong>Minha conta</strong>
        </div>

        <div className="buyer-sidebar-user">
          <div className="buyer-sidebar-avatar">
            {comprador?.name?.charAt(0).toUpperCase() ?? "U"}
          </div>

          <div>
            <strong>{comprador?.name ?? "Comprador"}</strong>

            <span>{comprador?.email ?? ""}</span>
          </div>
        </div>

        <nav aria-label="Minha conta" className="buyer-sidebar-nav">
          {([
            ["perfil", "Meu perfil", FiUser],
            ["compras", "Minhas compras", FiShoppingBag],
            ["zcard", "Meu ZCard", FiCreditCard],
            ["candidaturas", "Minhas candidaturas", FiBriefcase],
          ] as const).map(([path,label,Icon]) => (
            <NavLink key={path} to={"/minha-conta/"+path}
              className={({isActive}) => "buyer-sidebar-link"+(isActive?" active":"")}>
              <Icon />{label}
            </NavLink>
          ))}
          <NavLink to="/loja" className="buyer-sidebar-link"><FiHome />Loja</NavLink>
        </nav>

        <button
          type="button"
          className="buyer-sidebar-logout"
          onClick={handleLogout}
        >
          <FiLogOut />
          Sair
        </button>
      </aside>

      <section className="buyer-layout-content">
        <Outlet />
      </section>
    </main>
  );
}
