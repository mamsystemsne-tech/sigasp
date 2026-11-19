"use client";
import { useMemo, useState } from 'react';
import { Button, TextField } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/migration/StatusBadge';
const data=[['ORD-1001','Wireless Headphone E23','Acme Corp','$450','Paid'],['ORD-1002','MacBook Pro','Globex','$2,199','Pending'],['ORD-1003','Office Chair','Umbrella','$389','Paid'],['ORD-1004','Wireless Headset','Stark Industries','$149','Refunded']];
export default function Page(){const [q,setQ]=useState('');const rows=useMemo(()=>data.filter(r=>r.join(' ').toLowerCase().includes(q.toLowerCase())),[q]);return <FeaturePage title="Data Tables" subtitle="Responsive, searchable tables"><Card><div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><TextField size="small" label="Search" value={q} onChange={e=>setQ(e.target.value)}/><Button variant="contained">Export</Button></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-600"><th className="py-3">Order</th><th>Product</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead><tbody>{rows.map(r=><tr key={r[0]} className="border-b last:border-0 hover:bg-slate-50"><td className="py-4 font-semibold">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td><StatusBadge status={r[4]}/></td></tr>)}</tbody></table></div></Card></FeaturePage>}
