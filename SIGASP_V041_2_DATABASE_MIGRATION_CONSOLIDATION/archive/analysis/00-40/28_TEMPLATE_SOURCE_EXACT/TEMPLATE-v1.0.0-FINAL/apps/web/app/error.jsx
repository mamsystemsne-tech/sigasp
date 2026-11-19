"use client";
import { useEffect } from 'react';
export default function Error({error,reset}){useEffect(()=>{console.error(error)},[error]);return <main className="grid min-h-[60vh] place-items-center p-6"><div className="gull-card max-w-lg p-8 text-center"><h1 className="text-xl font-bold">Something went wrong</h1><p className="mt-2 text-sm text-slate-500">The page could not be rendered. Try again.</p><button onClick={()=>reset()} className="mt-5 rounded-md bg-[#663399] px-5 py-2.5 text-sm font-semibold text-white">Try again</button></div></main>}
