import Image from "next/image";
import Link from "next/link";

export function SessionFrame({ children, photoOnLeft = false }) {
  const content = (
    <section className={`bg-white p-6 sm:p-10 ${photoOnLeft ? "md:order-2" : ""}`}>
      <Link href="/" aria-label="LIBRARY, accueil" className="mx-auto flex size-14 items-center justify-center rounded-xl bg-white">
        <Image src="/gull-assets/images/logo.png" alt="" width={48} height={48} className="object-contain" />
      </Link>
      {children}
    </section>
  );

  const photo = (
    <aside
      aria-label="Présentation de LIBRARY"
      className={`relative hidden min-h-[560px] items-end overflow-hidden bg-cover bg-center p-10 md:flex ${photoOnLeft ? "md:order-1" : ""}`}
      style={{ backgroundImage: "url('/gull-assets/images/photo-long-3.jpg')" }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-slate-950/10" />
      <div className="relative max-w-sm text-white">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-white/75">LIBRARY</p>
        <h2 className="mt-3 text-3xl font-bold leading-tight">Votre espace de bibliothèque, simplement.</h2>
        <p className="mt-3 text-sm leading-6 text-white/80">Un espace de travail réservé aux comptes créés par un administrateur.</p>
      </div>
    </aside>
  );

  return (
    <main
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center px-4 py-8 sm:py-12"
      style={{ backgroundImage: "url('/gull-assets/images/photo-wide-4.jpg')" }}
    >
      <div className="absolute inset-0 bg-violet-950/35" />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl shadow-slate-950/25 md:grid-cols-2">
        {photoOnLeft ? <>{photo}{content}</> : <>{content}{photo}</>}
      </div>
    </main>
  );
}
