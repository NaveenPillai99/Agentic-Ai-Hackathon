// A deliberately simple JSON-file "database". No native modules, no
// external DB server to install — just reliable persisted state for a
// hackathon demo. Swap this module for a real DB client later; nothing
// outside `db/` should need to change since routes only ever call the
// exported `store` methods below.

import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from '../config';
import type { CaseData, DocumentRecord, IssueReport, TimelineEvent, UserRole } from '../types';
import type { TokenPayload } from '../utils/jwt';
import { hashPassword } from '../utils/password';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  organization: string;
  idNumber: string;
  title: string;
  createdAt: string;
}

type InternalCaseRecord = CaseData & {
  /** Not part of the public CaseData contract — kept server-side only. */
  patientHistory?: string;
  createdById?: string;
};

type CasesFile = Record<string, InternalCaseRecord>;
type DocumentsFile = Record<string, DocumentRecord[]>;
type IssuesFile = IssueReport[];
type UsersFile = Record<string, UserRecord>; // keyed by email

export interface ICaseStore {
  listCases(user?: TokenPayload): CaseData[];
  getCase(caseId: string): CaseData | undefined;
  getInternalCase(caseId: string): InternalCaseRecord | undefined;
  seedIfMissing(record: InternalCaseRecord): void;
  createCase(record: InternalCaseRecord): CaseData;
  updateCase(
    caseId: string,
    updater: (current: InternalCaseRecord) => InternalCaseRecord
  ): CaseData | undefined;
  appendTimelineEvent(caseId: string, event: TimelineEvent): CaseData | undefined;
  caseExists(caseId: string): boolean;
  listDocuments(caseId: string): DocumentRecord[];
  addDocument(caseId: string, doc: DocumentRecord): DocumentRecord[];
  listIssues(caseId: string): IssueReport[];
  addIssue(issue: IssueReport): IssueReport;
  createUser(user: Omit<UserRecord, 'id' | 'createdAt'>): UserRecord;
  findUserByEmail(email: string): UserRecord | undefined;
  findUserById(id: string): UserRecord | undefined;
}

const CASES_PATH = path.join(DATA_DIR, 'cases.json');
const DOCUMENTS_PATH = path.join(DATA_DIR, 'documents.json');
const ISSUES_PATH = path.join(DATA_DIR, 'issues.json');
const USERS_PATH = path.join(DATA_DIR, 'users.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson<T>(filePath: string, fallback: T): T {
  ensureDataDir();
  if (!fs.existsSync(filePath)) return fallback;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return raw.trim() ? (JSON.parse(raw) as T) : fallback;
  } catch {
    // A corrupted file shouldn't take the whole server down for a demo.
    return fallback;
  }
}

function writeJson<T>(filePath: string, data: T) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

class Store implements ICaseStore {
  private cases: CasesFile;
  private documents: DocumentsFile;
  private issues: IssuesFile;
  private users: UsersFile;

  constructor() {
    this.cases = readJson<CasesFile>(CASES_PATH, {});
    this.documents = readJson<DocumentsFile>(DOCUMENTS_PATH, {});
    this.issues = readJson<IssuesFile>(ISSUES_PATH, []);
    this.users = readJson<UsersFile>(USERS_PATH, {});
    this.seedDefaultUsers();
  }

  private persistCases() {
    writeJson(CASES_PATH, this.cases);
  }

  private persistDocuments() {
    writeJson(DOCUMENTS_PATH, this.documents);
  }

  private persistIssues() {
    writeJson(ISSUES_PATH, this.issues);
  }

  private persistUsers() {
    writeJson(USERS_PATH, this.users);
  }

  private seedDefaultUsers() {
    if (Object.keys(this.users).length > 0) return;

    const defaultUsers: UserRecord[] = [
      {
        id: 'usr-hosp-101',
        email: 'hospital@sunrise.com',
        passwordHash: hashPassword('Hospital123!'),
        name: 'Dr. Rajesh Sharma',
        role: 'hospital',
        organization: 'Sunrise General Hospital',
        idNumber: 'EMP-HOSP-882',
        title: 'Chief Medical Officer / Admin',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'usr-pat-202',
        email: 'patient@meera.com',
        passwordHash: hashPassword('Patient123!'),
        name: 'Meera Nair',
        role: 'patient',
        organization: 'Self (Policyholder)',
        idNumber: 'POL-STAR-44912',
        title: 'Insured Patient',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'usr-ins-303',
        email: 'insurer@starhealth.com',
        passwordHash: hashPassword('Insurer123!'),
        name: 'Vikram Sethi',
        role: 'insurer',
        organization: 'Star Health Insurance',
        idNumber: 'AGT-LIC-9904',
        title: 'Senior Claims Adjudicator',
        createdAt: new Date().toISOString(),
      },
    ];

    defaultUsers.forEach((u) => {
      this.users[u.email.toLowerCase()] = u;
    });

    this.persistUsers();
  }

  private toPublic(record: InternalCaseRecord): CaseData {
    const { patientHistory: _patientHistory, createdById: _createdById, ...publicCase } = record;
    return publicCase;
  }

  // --- Users ---

  findUserByEmail(email: string): UserRecord | undefined {
    return this.users[email.trim().toLowerCase()];
  }

  findUserById(id: string): UserRecord | undefined {
    return Object.values(this.users).find((u) => u.id === id);
  }

  createUser(input: Omit<UserRecord, 'id' | 'createdAt'>): UserRecord {
    const emailKey = input.email.trim().toLowerCase();
    if (this.users[emailKey]) {
      throw new Error(`User with email "${input.email}" already exists.`);
    }

    const record: UserRecord = {
      ...input,
      id: `usr-${input.role.slice(0, 4)}-${Date.now()}`,
      email: emailKey,
      createdAt: new Date().toISOString(),
    };

    this.users[emailKey] = record;
    this.persistUsers();
    return record;
  }

  // --- Cases ---

  listCases(user?: TokenPayload): CaseData[] {
    const all = Object.values(this.cases).map((c) => this.toPublic(c));

    if (!user || user.role === 'guest') {
      return all.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
    }

    // Role-Scoped Tenant Data Scoping & Filtering
    const filtered = all.filter((c) => {
      if (user.role === 'hospital') {
        const userOrg = (user.organization || '').toLowerCase();
        return (
          c.hospitalName.toLowerCase().includes(userOrg) ||
          userOrg.includes(c.hospitalName.toLowerCase()) ||
          c.caseId === 'clean-case'
        );
      }
      if (user.role === 'insurer') {
        return true; // Insurer adjudicators see all submitted provider claims
      }
      if (user.role === 'patient') {
        const userName = (user.name || '').toLowerCase();
        return (
          c.patientName.toLowerCase() === userName ||
          c.caseId === 'clean-case' ||
          c.caseId === 'gotcha-case'
        );
      }
      return true;
    });

    return filtered.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
  }

  getCase(caseId: string): CaseData | undefined {
    const record = this.cases[caseId];
    return record ? this.toPublic(record) : undefined;
  }

  /** Full internal record, including server-only fields like patientHistory. */
  getInternalCase(caseId: string): InternalCaseRecord | undefined {
    return this.cases[caseId];
  }

  /** Seeds a case only if that id doesn't already exist (used at startup). */
  seedIfMissing(record: InternalCaseRecord) {
    if (this.cases[record.caseId]) return;
    this.cases[record.caseId] = record;
    this.persistCases();
  }

  createCase(record: InternalCaseRecord): CaseData {
    this.cases[record.caseId] = record;
    this.persistCases();
    return this.toPublic(record);
  }

  updateCase(
    caseId: string,
    updater: (current: InternalCaseRecord) => InternalCaseRecord
  ): CaseData | undefined {
    const current = this.cases[caseId];
    if (!current) return undefined;
    const next = updater(current);
    this.cases[caseId] = next;
    this.persistCases();
    return this.toPublic(next);
  }

  appendTimelineEvent(caseId: string, event: TimelineEvent): CaseData | undefined {
    return this.updateCase(caseId, (current) => ({
      ...current,
      timeline: [...current.timeline, event],
    }));
  }

  caseExists(caseId: string): boolean {
    return Boolean(this.cases[caseId]);
  }

  // --- Documents ---

  listDocuments(caseId: string): DocumentRecord[] {
    return this.documents[caseId] ?? [];
  }

  addDocument(caseId: string, doc: DocumentRecord): DocumentRecord[] {
    const existing = this.documents[caseId] ?? [];
    // One upload per documentId — replace rather than duplicate.
    const next = [...existing.filter((d) => d.documentId !== doc.documentId), doc];
    this.documents[caseId] = next;
    this.persistDocuments();
    return next;
  }

  // --- Issues ---

  listIssues(caseId: string): IssueReport[] {
    return this.issues.filter((i) => i.caseId === caseId);
  }

  addIssue(issue: IssueReport): IssueReport {
    this.issues.push(issue);
    this.persistIssues();
    return issue;
  }
}

export const store = new Store();
export type { InternalCaseRecord };
