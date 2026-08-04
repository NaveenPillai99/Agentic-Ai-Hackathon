import type { Request, Response, NextFunction } from 'express';
import { verifyJwtToken, type TokenPayload } from '../utils/jwt';
import { unauthorizedError, forbiddenError } from '../utils/httpError';
import type { UserRole } from '../types';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/**
 * Middleware to extract and verify Authorization Bearer JWT token.
 * Populates req.user if valid. Throws 401 Unauthorized if missing or invalid.
 */
export function verifyToken(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw unauthorizedError('Authentication token required. Header format: Authorization: Bearer <token>');
  }

  const token = authHeader.split(' ')[1];
  const payload = verifyJwtToken(token);
  if (!payload) {
    throw unauthorizedError('Invalid or expired authentication token');
  }

  req.user = payload;
  next();
}

/**
 * Optional token verification middleware. Populates req.user if token is present, but doesn't block unauthenticated requests.
 */
export function optionalToken(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const payload = verifyJwtToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}

/**
 * Role-Based Access Control (RBAC) middleware.
 * Must be placed after verifyToken.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw unauthorizedError('Authentication required');
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw forbiddenError(
        `Role "${req.user.role}" is not authorized to access this resource. Allowed roles: ${allowedRoles.join(', ')}`
      );
    }
    next();
  };
}
