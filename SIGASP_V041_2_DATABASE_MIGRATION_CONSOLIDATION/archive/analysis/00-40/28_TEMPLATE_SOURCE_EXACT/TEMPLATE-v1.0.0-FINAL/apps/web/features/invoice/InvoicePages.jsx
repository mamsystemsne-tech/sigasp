"use client";

import Link from "next/link";
import { Alert, Button, TextField } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/migration/StatusBadge";
import { Card } from "@/components/ui/Card";
import { apiClient } from "@/lib/api";

const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
function State({ error, empty, children }) { if (error) return <Alert severity="error">{error}</Alert>; if (empty) return <p className="text-sm text-slate-500">No invoices yet.</p>; return children; }

export function InvoiceListPage() {
  const [q, setQ] = useState(""); const [data, setData] = useState(null); const [error, setError] = useState("");
  useEffect(() => { apiClient.invoices().then(setData).catch(reason => setError(reason.message)); }, []);
  const items = useMemo(() => (data?.items || []).filter(item => Object.values(item).join(" ").toLowerCase().includes(q.toLowerCase())), [data, q]);
  return <div className="space-y-5"><TextField size="small" label="Search invoices" value={q} onChange={event => setQ(event.target.value)} /><Card><State error={error} empty={data && !items.length}>{!data ? <p role="status">Loading invoices…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-600"><th>Invoice</th><th>Client</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{items.map(item => <tr key={item.id} className="border-b"><td className="py-4"><Link className="font-semibold text-[#663399]" href={`/invoice/${item.id}`}>{item.number}</Link></td><td>{item.client}</td><td>{item.issued_on}</td><td>{money(item.amount)}</td><td><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div>}</State></Card></div>;
}

export function InvoiceDetailPage({ id }) {
  const [invoice, setInvoice] = useState(null); const [error, setError] = useState("");
  useEffect(() => { apiClient.invoice(id).then(setInvoice).catch(reason => setError(reason.message)); }, [id]);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!invoice) return <p role="status">Loading invoice…</p>;
  return <div className="space-y-6"><div className="flex justify-between"><div><p className="text-sm text-slate-500">Invoice</p><h1 className="text-2xl font-bold">{invoice.number}</h1></div><Button variant="outlined" onClick={() => window.print()}>Print</Button></div><Card><StatusBadge status={invoice.status} /><div className="my-8 grid gap-6 border-y py-6 sm:grid-cols-3"><div><p className="text-xs uppercase text-slate-400">Billed to</p><strong>{invoice.client}</strong></div><div><p className="text-xs uppercase text-slate-400">Issued</p><strong>{invoice.issued_on}</strong></div><div><p className="text-xs uppercase text-slate-400">Amount due</p><strong className="text-2xl">{money(invoice.amount)}</strong></div></div></Card></div>;
}
