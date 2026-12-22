'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, MOCK_USERS, type UserRole } from '@/lib/auth-context';
import { useCase } from '@/lib/case-context';
import { VerificationStamp } from '@/components/VerificationStamp';

type LoginRole = Exclude<UserRole, 'guest'>;

const VALID_ROLES: LoginRole[] = ['hospital', 'patient', 'insurer'];

function parseRole(value: string | null): LoginRole | null {
  if (!value) return null;
  return VALID_ROLES.includes(value as LoginRole) ? (value as LoginRole) : null;
}

const ROLE_META: Record<
  LoginRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    idLabel: string;
    idPlaceholder: string;
    emailPlaceholder: string;
    defaultTitle: string;
    demoCaseId: string;
    demoCaseLabel: string;
    badgeClass: string;
    activeTabClass: string;
    submitClass: string;
    accentText: string;
    avatarBg: string;
  }
> = {
  hospital: {
    label: 'Hospital Staff',
    shortLabel: 'Hospital',
    description: 'Submit patient estimates, attach evidence, and review CGHS rate checks.',
    idLabel: 'Employee ID',
    idPlaceholder: 'EMP-HOSP-882',
    emailPlaceholder: 'name@sunrisehospital.com',
    defaultTitle: 'Hospital Staff',
    demoCaseId: 'clean-case',
    demoCaseLabel: 'clean-case',
    badgeClass: 'bg-slate-900/85 text-white border-slate-900/10',
    activeTabClass: 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/10',
    submitClass:
      'bg-slate-900 hover:bg-slate-800 text-white shadow-sm shadow-slate-900/20 focus-visible:ring-slate-900/30',
    accentText: 'text-slate-900',
    avatarBg: 'bg-slate-900 text-white',
  },
  patient: {
    label: 'Patient',
    shortLabel: 'Patient',
    description: 'See your verified cost breakdown, policy coverage, documents, and financing.',
    idLabel: 'Policy Number',
    idPlaceholder: 'POL-STAR-44912',
    emailPlaceholder: 'you@example.com',
    defaultTitle: 'Insured Patient',
    demoCaseId: 'clean-case',
    demoCaseLabel: 'clean-case',
    badgeClass: 'bg-teal-600/15 text-teal-800 border-teal-300/60',
    activeTabClass: 'bg-white text-teal-900 shadow-sm ring-1 ring-teal-600/25',
    submitClass:
      'bg-teal-700 hover:bg-teal-800 text-white shadow-sm shadow-teal-900/20 focus-visible:ring-teal-600/35',
    accentText: 'text-teal-700',
    avatarBg: 'bg-teal-700 text-white',
  },
  insurer: {
    label: 'Insurance Agent',
    shortLabel: 'Insurer',
    description: 'Review objectivity-checked claims and record approvals or info requests.',
    idLabel: 'Agent License ID',
    idPlaceholder: 'AGT-LIC-9904',
    emailPlaceholder: 'name@starhealth.com',
    defaultTitle: 'Claims Adjudicator',
    demoCaseId: 'gotcha-case',
    demoCaseLabel: 'gotcha-case',
    badgeClass: 'bg-slate-600/15 text-slate-800 border-slate-300/70',
    activeTabClass: 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/10',
    submitClass:
      'bg-slate-800 hover:bg-slate-900 text-white shadow-sm shadow-slate-900/20 focus-visible:ring-slate-700/30',
    accentText: 'text-slate-700',
    avatarBg: 'bg-slate-700 text-white',
  },
};

function RoleIcon({ role, className = 'h-4 w-4' }: { role: LoginRole; className?: string }) {
  if (role === 'hospital') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18" />
        <path d="M5 21V7l7-4 7 4v14" />
        <path d="M9 21v-4h6v4" />
        <path d="M12 7v4" />
        <path d="M10 9h4" />
      </svg>
    );
  }
  if (role === 'patient') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20a8 8 0 0 1 16 0" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function CheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ArrowRightIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function LoginPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = parseRole(searchParams.get('role'));

  const { loginAsRole, loginCustom, logout, user } = useAuth();
  const { setCaseId } = useCase();

  const [selectedRole, setSelectedRole] = useState<LoginRole>(roleParam ?? 'hospital');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; idNumber?: string }>({});
  const [submitting, setSubmitting] = useState<LoginRole | 'form' | null>(null);

  useEffect(() => {
    if (roleParam) {
      Promise.resolve().then(() => {
        setSelectedRole(roleParam);
        setErrors({});
      });
    }
  }, [roleParam]);

  const activeMeta = ROLE_META[selectedRole];
  const mockForRole = MOCK_USERS[selectedRole];

  function handleRoleChange(role: LoginRole) {
    setSelectedRole(role);
    setErrors({});
  }

  function handleDemoLogin(role: LoginRole) {
    setSubmitting(role);
    setCaseId(ROLE_META[role].demoCaseId);
    loginAsRole(role);
    router.push(`/${role}`);
  }

  function handleFillDemo() {
    setName(mockForRole.name);
    setEmail(mockForRole.email);
    setIdNumber(mockForRole.idNumber);
    setErrors({});
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedId = idNumber.trim();
    const nextErrors: { name?: string; email?: string; idNumber?: string } = {};

    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter your full name (at least 2 characters).';
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address or leave this blank.';
    }
    if (trimmedId.length < 3) {
      nextErrors.idNumber = `Enter a valid ${activeMeta.idLabel.toLowerCase()}.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting('form');
    loginCustom({
      id: `custom-${selectedRole}-${Date.now()}`,
      name: trimmedName,
      role: selectedRole,
      email: trimmedEmail || mockForRole.email,
      organization: mockForRole.organization,
      idNumber: trimmedId.toUpperCase(),
      title: activeMeta.defaultTitle,
    });
    router.push(`/${selectedRole}`);
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 pb-24 sm:px-6 sm:py-12 sm:pb-24 animate-route-in">
      <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left Column — Context & Trust */}
        <section className="space-y-7 lg:col-span-5">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/60 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-teal-800 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" aria-hidden="true" />
              Shared Healthcare Case Record
            </span>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:leading-[1.12]">
              One verified file for hospitals, patients, and insurers.
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              No version drift or billing surprises. Every estimate, policy check,
              and decision lives in one shared record audited against neutral CGHS rates.
            </p>
          </div>

          {/* Workflow Summary */}
          <ol className="space-y-4">
            <li className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-semibold text-white shadow-sm">
                1
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Hospital submits estimate</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Procedure codes, charges, and supporting documents are attached to one case.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-700 font-mono text-xs font-semibold text-white shadow-sm">
                2
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">Automated CGHS rate check</h2>
                  <VerificationStamp status="verified" label="CGHS rates" compact />
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Discrepancies and policy caps are flagged neutrally before review begins.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white/80 font-mono text-xs font-semibold text-slate-800 shadow-xs">
                3
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Shared decision & financing</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Insurer approvals, timeline updates, and transparent APR options stay in sync.
                </p>
              </div>
            </li>
          </ol>

          {/* Compact Trust Strip */}
          <dl className="glass-soft grid grid-cols-3 divide-x divide-slate-200/70 rounded-2xl px-2 py-3.5">
            <div className="px-3 text-center sm:text-left">
              <dt className="text-[11px] font-medium text-slate-500">Rate Audit</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-teal-700">100% CGHS</dd>
            </div>
            <div className="px-3 text-center sm:text-left">
              <dt className="text-[11px] font-medium text-slate-500">Conflicts</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">0 versions</dd>
            </div>
            <div className="px-3 text-center sm:text-left">
              <dt className="text-[11px] font-medium text-slate-500">Review Time</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900">&lt; 2 mins</dd>
            </div>
          </dl>
        </section>

        {/* Right Column — Auth Card */}
        <section className="lg:col-span-7">
          <div className="glass-strong rounded-3xl p-5 sm:p-8">
            {/* Active Session Banner */}
            {user && (
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-teal-300/60 bg-teal-50/75 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                      <span className="rounded-full bg-teal-700/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                        {user.role}
                      </span>
                    </div>
                    <p className="truncate font-mono text-xs text-slate-600">{user.idNumber}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="rounded-lg border border-slate-300/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-slate-900"
                  >
                    Sign out
                  </button>
                  <Link
                    href={`/${user.role}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                  >
                    Open portal
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Card Header */}
            <div className="mb-5">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Sign in to Care Mediator
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose your role and enter your credentials, or launch a demo account below.
              </p>
            </div>

            {/* Role Selector Tabs */}
            <div
              role="tablist"
              aria-label="Select portal role"
              className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1.5"
            >
              {VALID_ROLES.map((role) => {
                const isActive = selectedRole === role;
                const meta = ROLE_META[role];
                return (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    id={`role-tab-${role}`}
                    aria-selected={isActive}
                    aria-controls="role-login-panel"
                    onClick={() => handleRoleChange(role)}
                    className={`flex items-center justify-center gap-2 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                      isActive
                        ? meta.activeTabClass
                        : 'text-slate-600 hover:bg-white/50 hover:text-slate-900'
                    }`}
                  >
                    <RoleIcon role={role} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Role Panel */}
            <div
              id="role-login-panel"
              role="tabpanel"
              aria-labelledby={`role-tab-${selectedRole}`}
              className="mt-5"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <p className="text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                  {activeMeta.description}
                </p>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="shrink-0 rounded-lg border border-teal-300/70 bg-teal-50/70 px-2.5 py-1 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100/80"
                >
                  Auto-fill demo
                </button>
              </div>

              <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="login-name"
                      className="mb-1.5 block text-xs font-semibold text-slate-800"
                    >
                      Full name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="login-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={mockForRole.name}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'login-name-error' : undefined}
                      className={`block w-full rounded-xl border bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                        errors.name
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200/90 hover:border-slate-300 focus:border-teal-600 focus:ring-teal-600/15'
                      }`}
                    />
                    {errors.name && (
                      <p id="login-name-error" className="mt-1 text-xs font-medium text-rose-600">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="login-id"
                      className="mb-1.5 block text-xs font-semibold text-slate-800"
                    >
                      {activeMeta.idLabel} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="login-id"
                      name="idNumber"
                      type="text"
                      required
                      value={idNumber}
                      onChange={(e) => {
                        setIdNumber(e.target.value);
                        if (errors.idNumber) setErrors((prev) => ({ ...prev, idNumber: undefined }));
                      }}
                      placeholder={activeMeta.idPlaceholder}
                      aria-invalid={Boolean(errors.idNumber)}
                      aria-describedby={errors.idNumber ? 'login-id-error' : undefined}
                      className={`block w-full rounded-xl border bg-white/80 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                        errors.idNumber
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200/90 hover:border-slate-300 focus:border-teal-600 focus:ring-teal-600/15'
                      }`}
                    />
                    {errors.idNumber && (
                      <p id="login-id-error" className="mt-1 text-xs font-medium text-rose-600">
                        {errors.idNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="login-email" className="text-xs font-semibold text-slate-800">
                      Work or personal email
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">Optional</span>
                  </div>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder={activeMeta.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'login-email-error' : undefined}
                    className={`block w-full rounded-xl border bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                      errors.email
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200/90 hover:border-slate-300 focus:border-teal-600 focus:ring-teal-600/15'
                    }`}
                  />
                  {errors.email && (
                    <p id="login-email-error" className="mt-1 text-xs font-medium text-rose-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting !== null}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:opacity-60 ${activeMeta.submitClass}`}
                >
                  {submitting === 'form' ? (
                    <>
                      <span
                        className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        aria-hidden="true"
                      />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in as {activeMeta.label}
                      <ArrowRightIcon className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200/90" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or continue with a demo account
              </span>
              <div className="h-px flex-1 bg-slate-200/90" />
            </div>

            {/* 1-Click Demo Accounts */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {VALID_ROLES.map((role) => {
                const profile = MOCK_USERS[role];
                const meta = ROLE_META[role];
                const isLoading = submitting === role;
                return (
                  <button
                    key={role}
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => handleDemoLogin(role)}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/65 p-3.5 text-left transition hover:border-teal-400/70 hover:bg-white/95 hover:shadow-md hover:shadow-slate-900/5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-teal-600/20 disabled:opacity-60"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${meta.avatarBg}`}
                        >
                          <RoleIcon role={role} className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-slate-400 transition group-hover:text-teal-700">
                          {isLoading ? 'Opening…' : '1-click →'}
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs font-bold text-slate-900">{meta.label}</p>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
                        {profile.name}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
                      <span className="truncate font-mono text-[10px] text-slate-500">
                        {profile.idNumber}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer Security Note */}
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-100/70 px-3 py-2 text-[11px] text-slate-500">
              <CheckIcon className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span>
                Demo workspace — sessions stay in your browser and connect to the live shared backend.
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="glass-nav sticky top-0 z-30 border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white shadow-sm shadow-teal-900/20">
              CM
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-slate-900">
                Care Mediator
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                Healthcare Claim Mediation
              </span>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-teal-800 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600 animate-pulse-subtle" aria-hidden="true" />
            Live Demo
          </span>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-500">
            Loading sign-in portal…
          </div>
        }
      >
        <LoginPortalContent />
      </Suspense>
    </div>
  );
}
