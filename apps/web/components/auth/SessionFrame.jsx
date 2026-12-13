export function SessionFrame({ children }) {
  return (
    <section className="gull-session-frame" aria-label="Accès sécurisé SIGASP">
      <div className="gull-session-content">{children}</div>
      <aside className="gull-session-visual" aria-label="Présentation de SIGASP">
        <div>
          <p className="gull-session-eyebrow">SIGASP · Approvisionnements</p>
          <h2>Un espace opérationnel pour vos équipes.</h2>
          <p>Consultez les commandes, leurs réceptions et l’état du stock dans un environnement sécurisé.</p>
        </div>
        <img
          src="/gull-assets/images/logo.png"
          alt=""
          width={42}
          height={42}
          className="gull-session-logo"
        />
      </aside>
    </section>
  );
}
