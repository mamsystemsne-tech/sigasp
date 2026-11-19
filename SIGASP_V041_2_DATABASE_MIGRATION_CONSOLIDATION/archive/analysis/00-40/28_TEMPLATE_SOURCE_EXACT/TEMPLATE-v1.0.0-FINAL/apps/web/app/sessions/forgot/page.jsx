"use client";
import { Alert, Button } from "@mui/material"; import { AuthShell, AuthLinks, Link } from "@/components/auth/AuthShell";
export default function Page() { return <AuthShell title="Forgot password" subtitle="Request a password reset"><Alert severity="info">Password reset is not enabled until its backend contract is implemented.</Alert><Button className="!mt-4" component={Link} href="/sessions/signin" variant="contained">Back to sign in</Button><AuthLinks><Link href="/sessions/signin">← Sign in</Link></AuthLinks></AuthShell>; }
