import { redirect } from 'next/navigation';

export default function Page() {
  redirect('/forms/tags');
  return null;
}
