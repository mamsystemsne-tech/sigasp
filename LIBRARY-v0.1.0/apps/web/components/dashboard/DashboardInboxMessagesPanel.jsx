import Link from "next/link";
import { Bell, Mail } from "lucide-react";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

export function DashboardInboxMessagesPanel({ messages }) {
  if (!messages.length) {
    return <div className="flex min-h-36 flex-col items-center justify-center text-center">
      <Bell size={25} className="text-slate-300" aria-hidden="true" />
      <p className="mt-3 text-sm text-slate-600">Aucun message reçu.</p>
    </div>;
  }

  return <>
    <ul className="space-y-3" aria-label="Messages reçus récents">
      {messages.map((message) => <li key={message.id} className="flex min-w-0 items-start gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
        <Mail size={17} className={`mt-0.5 shrink-0 ${message.readAt ? "text-slate-400" : "text-violet-700"}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <Link href="/inbox" className="block truncate text-sm font-medium text-slate-700 underline-offset-2 hover:text-violet-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            {message.subject}
          </Link>
          <p className="mt-0.5 break-words text-xs text-slate-500">De {message.sender.name}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <time dateTime={new Date(message.createdAt).toISOString()} className="text-right text-[10px] text-slate-400">
            {dateFormatter.format(new Date(message.createdAt))}
          </time>
          {!message.readAt && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">Non lu</span>}
        </div>
      </li>)}
    </ul>
    <Link href="/inbox" className="mt-4 inline-flex min-h-10 items-center text-sm font-semibold text-violet-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
      Ouvrir la boîte de réception
    </Link>
  </>;
}
