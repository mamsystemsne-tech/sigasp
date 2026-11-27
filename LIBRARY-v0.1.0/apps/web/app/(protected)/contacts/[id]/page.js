import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail, UserRound } from "lucide-react";
import { ContactStatus } from "@/components/contacts/ContactStatus";
import { contactIdSchema } from "@/lib/contacts/validation";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!contactIdSchema.safeParse(id).success) return { title: "Contact introuvable" };
  const user = await getRequestSessionUser();
  if (!user) return { title: "Contact introuvable" };
  const contact = await prisma.contact.findFirst({
    where: { id, ownerId: user.id },
    select: { name: true },
  });
  return { title: contact?.name ?? "Contact introuvable" };
}

export default async function ContactDetailRoute({ params }) {
  const { id } = await params;
  if (!contactIdSchema.safeParse(id).success) notFound();

  const user = await getRequestSessionUser();
  if (!user) notFound();
  const contact = await prisma.contact.findFirst({
    where: { id, ownerId: user.id },
  });
  if (!contact) notFound();

  const createdOn = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(contact.createdAt);

  return <main className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[#665c70]">Contacts</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Détail du contact</h1>
      </div>
      <Link href="/contacts" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]">
        <ArrowLeft size={17} aria-hidden="true" /> Retour aux contacts
      </Link>
    </div>

    <section aria-labelledby="contact-name" className="grid gap-6 lg:grid-cols-[minmax(240px,0.8fr)_1.2fr]">
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
        <div aria-hidden="true" className="mx-auto flex size-24 items-center justify-center rounded-full bg-[#f0ebf5] text-3xl font-bold text-[#665c70]">
          {contact.name.trim().charAt(0).toLocaleUpperCase("fr-FR")}
        </div>
        <h2 id="contact-name" className="mt-4 break-words text-xl font-bold text-slate-900">{contact.name}</h2>
        <div className="mt-3"><ContactStatus status={contact.status} /></div>
        <p className="mt-5 text-sm text-slate-500">Contact enregistré dans votre espace privé.</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Coordonnées et informations</h2>
        <dl className="mt-5 divide-y divide-slate-100">
          <div className="flex flex-wrap items-start gap-3 py-4">
            <dt className="flex min-w-36 items-center gap-2 text-sm font-medium text-slate-600"><UserRound size={17} aria-hidden="true" /> Nom</dt>
            <dd className="min-w-0 flex-1 break-words text-sm text-slate-900">{contact.name}</dd>
          </div>
          <div className="flex flex-wrap items-start gap-3 py-4">
            <dt className="flex min-w-36 items-center gap-2 text-sm font-medium text-slate-600"><Mail size={17} aria-hidden="true" /> Adresse e-mail</dt>
            <dd className="min-w-0 flex-1 break-all text-sm text-slate-900">{contact.email || <span className="text-slate-400">Non renseignée</span>}</dd>
          </div>
          <div className="flex flex-wrap items-start gap-3 py-4">
            <dt className="flex min-w-36 items-center gap-2 text-sm font-medium text-slate-600"><CalendarDays size={17} aria-hidden="true" /> Ajouté le</dt>
            <dd className="min-w-0 flex-1 text-sm text-slate-900">{createdOn}</dd>
          </div>
          <div className="flex flex-wrap items-start gap-3 py-4">
            <dt className="flex min-w-36 items-center gap-2 text-sm font-medium text-slate-600">Statut enregistré</dt>
            <dd className="min-w-0 flex-1 text-sm text-slate-900"><ContactStatus status={contact.status} /></dd>
          </div>
        </dl>
        <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          L’édition des contacts n’est pas disponible dans le contrat API migré.
        </p>
      </div>
    </section>
  </main>;
}
