import { redirect } from 'next/navigation';

const VALID_ROLES = new Set(['hospital', 'patient', 'insurer']);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawRole = Array.isArray(params.role) ? params.role[0] : params.role;

  if (rawRole && VALID_ROLES.has(rawRole)) {
    redirect(`/?role=${encodeURIComponent(rawRole)}`);
  }

  redirect('/');
}
