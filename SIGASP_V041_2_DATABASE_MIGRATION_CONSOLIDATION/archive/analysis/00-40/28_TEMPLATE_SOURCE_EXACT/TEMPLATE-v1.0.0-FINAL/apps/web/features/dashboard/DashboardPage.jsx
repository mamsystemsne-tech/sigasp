"use client";

import { Alert } from "@mui/material";
import { Event, MarkEmailUnread, Payments, People } from "@mui/icons-material";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { apiClient } from "@/lib/api";

const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
const sales = [35, 68, 22, 60, 50, 50, 30, 80, 70, 60, 20, 30];
const salesLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
const regions = [{ name: "USA", value: 34, color: "#6750a4" }, { name: "Brazil", value: 21, color: "#7d68b8" }, { name: "France", value: 17, color: "#8f7ac5" }, { name: "Germany", value: 12, color: "#a999d3" }, { name: "India", value: 16, color: "#bdb2df" }];

function SalesChart() {
  return <Card title="This Year Sales"><div className="flex justify-end gap-4 text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[#b9b0dc]" />Online</span><span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[#6750a4]" />Offline</span></div><div className="mt-8 flex h-56 items-end gap-1 border-b border-slate-200 px-2 sm:gap-3"><div className="flex h-full flex-1 flex-col justify-between pb-1 text-[10px] text-slate-400"><span>$100,000</span><span>$75,000</span><span>$50,000</span><span>$25,000</span><span>$0</span></div>{sales.map((height, index) => <div className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2" key={salesLabels[index]}><div className="flex h-full items-end justify-center gap-0.5"><span className="w-1/2 rounded-t-sm bg-[#b9b0dc]" style={{ height: `${Math.max(18, height - 15)}%` }} /><span className="w-1/2 rounded-t-sm bg-[#6750a4]" style={{ height: `${height}%` }} /></div><span className="text-center text-[10px] text-slate-500">{salesLabels[index]}</span></div>)}</div></Card>;
}

function CountryChart() {
  const segments = regions.map((region, index) => `${region.color} ${regions.slice(0, index).reduce((total, item) => total + item.value, 0)}% ${regions.slice(0, index + 1).reduce((total, item) => total + item.value, 0)}%`).join(", ");
  return <Card title="Sales by Countries"><div className="mx-auto mt-5 grid max-w-[250px] place-items-center"><div aria-label="Sales distribution by country" role="img" className="size-44 rounded-full" style={{ background: `conic-gradient(${segments})` }} /><ul className="mt-5 grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-500">{regions.map(region => <li className="flex items-center gap-2" key={region.name}><i className="size-2 rounded-full" style={{ backgroundColor: region.color }} />{region.name}</li>)}</ul></div></Card>;
}

function V2Dashboard({ data }) {
  const metrics = [
    { title: "Today's Upload", value: data.summary.upcomingEvents, icon: "i-Share-on-Cloud" },
    { title: "New Users", value: data.summary.contacts, icon: "i-Add-User" },
    { title: "Total sales", value: money(data.summary.invoiceTotal), icon: "i-Money-2" },
    { title: "Revenue", value: money(data.salesStatus.paid), icon: "i-Money-2" },
    { title: "Automation", value: data.summary.upcomingEvents, icon: "i-Gear" },
    { title: "Notifications", value: data.summary.unreadMessages, icon: "i-Bell" }
  ];
  const maxSales = Math.max(...data.monthlySales.map(item => item.total), 1);
  const paidShare = data.summary.invoiceTotal ? Math.round((data.salesStatus.paid / data.summary.invoiceTotal) * 100) : 0;
  const pendingShare = 100 - paidShare;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((item) => (
          <div key={item.title} className="gull-card overflow-hidden">
            <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
              <div className="grid size-12 place-items-center rounded-full bg-violet-50 text-xl text-[#663399]">
                <span className={item.icon} aria-hidden="true" />
              </div>
              <p className="text-sm text-slate-500">{item.title}</p>
              <p className="text-2xl font-semibold text-slate-800">{item.value}</p>
            </div>
          </div>
        ))}
        </div>
        <Card title="This Year Sales">
          <div className="mt-4 h-72">
            <div className="mb-3 flex justify-end gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[#b9b0dc]" />Online</span>
              <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[#6750a4]" />Offline</span>
            </div>
            <div className="flex h-52 items-end gap-1 border-b border-slate-200 px-2 sm:gap-3">
              <div className="flex h-full flex-1 flex-col justify-between pb-1 text-[10px] text-slate-400">
                <span>$100,000</span><span>$75,000</span><span>$50,000</span><span>$25,000</span><span>$0</span>
              </div>
              {data.monthlySales.map((item, index) => (
                <div key={salesLabels[index]} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
                  <div className="flex h-full items-end justify-center gap-0.5">
                    <span className="w-1/2 rounded-t-sm bg-[#6750a4]" style={{ height: `${Math.max(2, (item.total / maxSales) * 100)}%` }} />
                  </div>
                  <span className="text-center text-[10px] text-slate-500">{salesLabels[item.month - 1]}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Last Month Summary">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-2 py-2 font-medium">Item</th>
                    <th className="px-2 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((row) => (
                    <tr key={row.id} className="border-b border-slate-100">
                      <td className="px-2 py-2 text-slate-700">{row.name}</td>
                      <td className="px-2 py-2 font-semibold capitalize text-slate-700">{row.stock_status.replace("_", " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-center">
              <div className="mx-auto grid max-w-[220px] place-items-center">
                <div aria-label={`Sales status: ${paidShare}% paid and ${pendingShare}% pending`} role="img" className="size-40 rounded-full" style={{ background: `conic-gradient(#6750a4 0 ${paidShare}%, #ced4da ${paidShare}% 100%)` }} />
                <p className="text-sm text-slate-500">{paidShare}% paid</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Top Authors">
          <div className="space-y-4 pt-2">
            {data.authors.map((author) => (
              <div key={author.id} className="flex items-center gap-3 border-b border-dashed border-slate-200 pb-3 last:border-0 last:pb-0">
                <span className="grid size-12 place-items-center rounded-full bg-violet-100 font-semibold text-[#663399]" aria-hidden="true">{author.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="m-0 text-base font-semibold text-slate-800">{author.name}</h3>
                  <p className="m-0 text-sm text-slate-500">{author.email || author.status}</p>
                </div>
                <span className="rounded-full border border-violet-500 px-3 py-1.5 text-xs font-medium capitalize text-violet-700">{author.status}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Products">
          <div className="overflow-hidden rounded-md border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-3 font-medium">Photo</th>
                  <th className="px-3 py-3 font-medium">Title</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map(product => <tr key={product.id} className="border-t border-slate-100">
                  <td className="px-3 py-3">{product.photo_path && <img src={product.photo_path} alt="" className="size-8 rounded-md object-cover" />}</td>
                  <td className="px-3 py-3 text-slate-700">{product.name}</td>
                  <td className="px-3 py-3 text-slate-600">{product.category}</td>
                  <td className="px-3 py-3 text-slate-500">{product.description}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function V3Dashboard({ data }) {
  const contacts = data.contacts || [];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Card title="Network Stats">
          <p className="text-sm text-slate-500">Lorem ipsum dolor sit amet consectetur.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {data.networkStats.map((item, index) => (
              <div key={item.label} className={`rounded-xl p-4 ${index < 2 ? "bg-[#663399] text-white" : "border border-slate-200 bg-white"}`}>
                <div className="flex items-center gap-3">
                  <div className="text-3xl" aria-hidden="true">{index === 0 ? "⏤" : index === 1 ? "▣" : index === 2 ? "◫" : "⇩"}</div>
                  <div>
                    <h3 className="text-lg font-semibold">{item.label}</h3>
                    <span className="text-sm opacity-90">{item.value}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {contacts.slice(0, 2).map((contact) => <Card className="!p-0" key={contact.id}>
            <div className="flex flex-col items-center p-6 text-center">
              <span className="mb-3 grid size-20 place-items-center rounded-full bg-violet-100 text-2xl font-semibold text-[#663399]" aria-hidden="true">{contact.name.slice(0, 1)}</span>
              <h3 className="text-xl font-semibold text-slate-800">{contact.name}</h3>
              <p className="mt-1 text-sm text-slate-500 capitalize">{contact.status}</p>
              <p className="mt-3 text-sm text-slate-600">{contact.email || "No contact email available."}</p>
              {contact.email && <a href={`mailto:${contact.email}`} className="mt-4 rounded-full bg-[#663399] px-4 py-2 text-sm font-medium text-white">Contact {contact.name}</a>}
            </div>
          </Card>)}
        </div>

        {data.products.slice(0, 2).map((product) => <Card className="!p-0" key={product.id}>
          <div className="flex gap-4 p-4">
            {product.photo_path && <img src={product.photo_path} alt="" className="h-32 w-36 rounded-lg object-cover" />}
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-800">{product.name}</h3>
              <p className="text-sm text-slate-500">{product.category}</p>
              <p className="mt-2 text-sm text-slate-600">{product.description || "No description available."}</p>
            </div>
          </div>
        </Card>)}
      </div>

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="gull-card overflow-hidden">
            <img src="/gull-assets/images/photo-long-1.jpg" alt="Card title" className="h-44 w-full object-cover" />
            <div className="p-4 text-center text-white bg-slate-900">
              <h3 className="text-lg font-semibold">Card title</h3>
              <div className="my-2 h-px bg-white/30" />
              <p className="text-xs italic">Last updated 3 mins ago</p>
            </div>
          </div>

          <div className="gull-card overflow-hidden">
            <img src="/gull-assets/images/photo-long-2.jpg" alt="Card title" className="h-44 w-full object-cover" />
            <div className="p-4 text-center text-white bg-slate-900">
              <h3 className="text-lg font-semibold">Card title</h3>
              <div className="my-2 h-px bg-white/30" />
              <p className="text-xs italic">Last updated 3 mins ago</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <h3 className="mb-2 text-sm text-slate-500">Subscription/Registration</h3>
            <p className="text-3xl font-light text-slate-800">20/80</p>
            <div className="mt-4 h-32 rounded-full bg-[conic-gradient(#663399_0_20%,#e5e7eb_20%_100%)]" aria-label="Subscription progress" role="img" />
          </Card>

          <Card>
            <h3 className="mb-2 text-sm text-slate-500">Project Running/Completed</h3>
            <p className="text-3xl font-light text-slate-800">40/60</p>
            <div className="mt-4 h-32 rounded-full bg-[conic-gradient(#663399_0_40%,#e5e7eb_40%_100%)]" aria-label="Project completion" role="img" />
          </Card>
        </div>

        <Card>
          <h3 className="mb-2 text-sm text-slate-600">Last 7 days traffic status</h3>
          <p className="text-3xl font-light text-slate-800"><span className="text-emerald-600">▲</span> 15%</p>
          <div className="mt-4 h-16 rounded-md bg-gradient-to-r from-violet-100 via-violet-200 to-violet-400" aria-label="Weekly traffic chart" role="img" />
        </Card>

        <Card>
          <h3 className="mb-2 text-sm text-slate-600">Server failures</h3>
          <p className="text-3xl font-light text-slate-800"><span className="text-red-600">▼</span> 5%</p>
          <div className="mt-4 h-16 rounded-md bg-gradient-to-r from-red-100 via-red-200 to-red-400" aria-label="Server failure chart" role="img" />
        </Card>
      </div>
    </div>
  );
}

function V4Dashboard({ data }) {
  const activityStats = data.activityStats || [
    { label: "Pages / Visit", value: data.summary?.invoiceTotal || 0 },
    { label: "New user", value: data.summary?.contacts || 0 },
    { label: "Last week", value: data.currentWeek || 0 }
  ];
  const monthlySales = data.monthlySales || [];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="gull-card p-5">
          <p className="text-sm text-slate-500">Sales in current month</p>
          <div className="mt-2 text-4xl font-semibold text-slate-800">{money(data.currentMonth)}</div>
          <div className="mt-4 h-12 rounded-md bg-gradient-to-r from-violet-100 via-violet-200 to-violet-400" aria-label="Closing monthly sales chart" role="img" />
          <div className="mt-4 grid grid-cols-3 gap-2 text-sm text-slate-600">
            {activityStats.map((item) => <div key={item.label}><span className="block text-xs text-slate-500">{item.label}</span><strong>{item.value}</strong></div>)}
          </div>
        </div>

        <div className="gull-card p-5">
          <p className="text-sm text-slate-500">Sales in current week</p>
          <div className="mt-2 text-4xl font-semibold text-slate-800">{money(data.currentWeek)}</div>
          <div className="mt-4 h-12 rounded-md bg-gradient-to-r from-violet-100 via-violet-200 to-violet-400" aria-label="Current week sales chart" role="img" />
          <div className="mt-4 grid grid-cols-3 gap-2 text-sm text-slate-600">
            {activityStats.map((item) => <div key={item.label}><span className="block text-xs text-slate-500">{item.label}</span><strong>{item.value}</strong></div>)}
          </div>
        </div>

        <div className="gull-card p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">Sales in current month</p>
              <p className="mt-2 text-3xl font-light text-slate-800"><span className="text-emerald-600">▲</span> {money(data.currentMonth)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Sales in last month</p>
              <p className="mt-2 text-3xl font-light text-slate-800"><span className="text-red-600">▼</span> {money(data.lastMonth)}</p>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm text-slate-600">
            {activityStats.map((item, index) => <div className={`flex justify-between ${index < activityStats.length - 1 ? "border-b border-slate-200 pb-2" : ""}`} key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
          </div>
        </div>
      </div>

      <div className="gull-card p-4">
        <div className="flex h-32 items-end gap-1 rounded-md bg-violet-50 p-3" aria-label="Monthly sales chart" role="img">{monthlySales.map((month) => <span className="flex-1 rounded-t bg-[#663399]" key={month.month} style={{ height: `${Math.max(3, (month.total / Math.max(...monthlySales.map((item) => item.total), 1)) * 100)}%` }} />)}</div>
      </div>

      <div className="gull-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-3 font-medium">Photo</th>
              <th className="px-3 py-3 font-medium">Title</th>
              <th className="px-3 py-3 font-medium">Category</th>
              <th className="px-3 py-3 font-medium">Description</th>
            </tr>
          </thead>
          <tbody>
            {data.products.map((product) => <tr className="border-t border-slate-100" key={product.id}>
              <td className="px-3 py-3">{product.photo_path && <img src={product.photo_path} alt="" className="size-8 rounded-md object-cover" />}</td>
              <td className="px-3 py-3 text-slate-700">{product.name}</td>
              <td className="px-3 py-3 text-slate-600">{product.category}</td>
              <td className="px-3 py-3 text-slate-500">{product.description}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DashboardPage({ version = "v1" }) {
  const [summary, setSummary] = useState(null);
  const [versionData, setVersionData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const dashboardRequest = version === "v2" ? apiClient.dashboardV2() : version === "v3" ? apiClient.dashboardV3() : version === "v4" ? apiClient.dashboardV4() : Promise.resolve(null);
    Promise.all([apiClient.dashboard(), dashboardRequest]).then(([nextSummary, nextVersionData]) => {
      if (!active) return;
      setSummary(nextSummary);
      setVersionData(nextVersionData || null);
    }).catch(reason => active && setError(reason.message));
    return () => { active = false; };
  }, [version]);

  return <div className="space-y-6"><PageHeader title={`Version ${version.replace("v", "")}`} subtitle="Dashboard connected to TEMPLATE API." />{error && <Alert severity="error">{error}</Alert>}{!summary ? <p role="status">Loading dashboard…</p> : <>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Contacts" value={summary.contacts} icon={<People />} /><StatCard label="Invoice total" value={money(summary.invoiceTotal)} icon={<Payments />} /><StatCard label="Unread messages" value={summary.unreadMessages} icon={<MarkEmailUnread />} /><StatCard label="Upcoming events" value={summary.upcomingEvents} icon={<Event />} /></div>
    {version === "v1" && <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,.85fr)]"><SalesChart /><CountryChart /></div>}
    {version === "v2" && versionData && <V2Dashboard data={versionData} />}
    {version === "v3" && versionData && <V3Dashboard data={versionData} />}
    {version === "v4" && versionData && <V4Dashboard data={versionData} />}
    <Card title="Workspace summary"><dl className="grid gap-6 sm:grid-cols-2"><div><dt className="text-sm text-slate-500">Invoices</dt><dd className="mt-1 text-2xl font-semibold">{money(summary.invoiceTotal)}</dd></div><div><dt className="text-sm text-slate-500">Messages requiring attention</dt><dd className="mt-1 text-2xl font-semibold">{summary.unreadMessages}</dd></div></dl></Card>
  </>}</div>;
}
