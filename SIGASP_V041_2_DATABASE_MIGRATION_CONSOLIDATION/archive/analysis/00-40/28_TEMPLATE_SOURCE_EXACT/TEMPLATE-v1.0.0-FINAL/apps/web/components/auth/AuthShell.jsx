import Link from 'next/link';
import Image from 'next/image';
export function AuthShell({ title, subtitle, children }){ return <div className="mx-auto w-full max-w-md py-10"><div className="gull-card overflow-hidden"><div className="bg-[#663399] px-8 py-7 text-white"><Image src="/gull-assets/images/logo.png" alt="TEMPLATE" width={32} height={32} className="h-8 w-auto"/><h1 className="mt-7 text-2xl font-bold">{title}</h1>{subtitle&&<p className="mt-1 text-sm text-purple-100">{subtitle}</p>}</div><div className="p-8">{children}</div></div><p className="mt-5 text-center text-xs text-slate-600">TEMPLATE · Gull migration</p></div>; }
export function AuthLinks({ children }){ return <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm text-[#663399]">{children}</div>; }
export { Link };
