import crypto from 'node:crypto';
import type { UserRole } from '../types';

export interface AuditLogEntry {
  index: number;
  timestamp: string;
  action: string;
  actorId: string;
  role: UserRole;
  caseId: string;
  ipAddress: string;
  payloadHash: string;
  previousHash: string;
  hash: string;
}

class ImmutableAuditLedger {
  private chain: AuditLogEntry[] = [];
  private genesisHash = '0000000000000000000000000000000000000000000000000000000000000000';

  constructor() {
    this.appendEntry({
      action: 'LEDGER_INITIALIZED',
      actorId: 'system-genesis',
      role: 'guest',
      caseId: 'system',
      ipAddress: '127.0.0.1',
      payload: { message: 'Care Mediator Immutable Audit Ledger Genesis' },
    });
  }

  private calculateHash(
    index: number,
    timestamp: string,
    action: string,
    actorId: string,
    role: string,
    caseId: string,
    payloadHash: string,
    previousHash: string
  ): string {
    const raw = `${index}|${timestamp}|${action}|${actorId}|${role}|${caseId}|${payloadHash}|${previousHash}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  public appendEntry(params: {
    action: string;
    actorId: string;
    role: UserRole;
    caseId: string;
    ipAddress?: string;
    payload?: unknown;
  }): AuditLogEntry {
    const index = this.chain.length;
    const timestamp = new Date().toISOString();
    const previousHash = index > 0 ? this.chain[index - 1].hash : this.genesisHash;
    const payloadHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(params.payload ?? {}))
      .digest('hex');

    const hash = this.calculateHash(
      index,
      timestamp,
      params.action,
      params.actorId,
      params.role,
      params.caseId,
      payloadHash,
      previousHash
    );

    const entry: AuditLogEntry = {
      index,
      timestamp,
      action: params.action,
      actorId: params.actorId,
      role: params.role,
      caseId: params.caseId,
      ipAddress: params.ipAddress || '127.0.0.1',
      payloadHash,
      previousHash,
      hash,
    };

    this.chain.push(entry);
    return entry;
  }

  public getChain(): AuditLogEntry[] {
    return [...this.chain];
  }

  public verifyIntegrity(): { valid: boolean; brokenIndex?: number } {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];

      if (current.previousHash !== previous.hash) {
        return { valid: false, brokenIndex: i };
      }

      const recalculatedHash = this.calculateHash(
        current.index,
        current.timestamp,
        current.action,
        current.actorId,
        current.role,
        current.caseId,
        current.payloadHash,
        current.previousHash
      );

      if (current.hash !== recalculatedHash) {
        return { valid: false, brokenIndex: i };
      }
    }

    return { valid: true };
  }
}

export const auditLedger = new ImmutableAuditLedger();
