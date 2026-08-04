import { Router } from 'express';
import { z } from 'zod';
import { store } from '../db/store';
import { signToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { asyncHandler } from '../utils/asyncHandler';
import { badRequestError, unauthorizedError } from '../utils/httpError';
import { verifyToken, type AuthenticatedRequest } from '../middleware/auth';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  name: z.string().trim().min(1, 'Full name is required'),
  role: z.enum(['hospital', 'patient', 'insurer']),
  organization: z.string().trim().optional().default(''),
  idNumber: z.string().trim().optional().default(''),
  title: z.string().trim().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const tokenRequestSchema = z.object({
  id: z.string().trim().min(1, 'User ID is required'),
  name: z.string().trim().min(1, 'User name is required'),
  role: z.enum(['hospital', 'patient', 'insurer', 'guest']),
  email: z.string().trim().optional(),
  organization: z.string().trim().optional(),
  idNumber: z.string().trim().optional(),
});

// POST /api/auth/register — Creates a real user account with hashed password
authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);

    const existing = store.findUserByEmail(input.email);
    if (existing) {
      throw badRequestError(`User with email "${input.email}" already exists.`);
    }

    const passwordHash = hashPassword(input.password);
    const user = store.createUser({
      email: input.email,
      passwordHash,
      name: input.name,
      role: input.role,
      organization: input.organization || (input.role === 'hospital' ? 'Sunrise General Hospital' : input.role === 'insurer' ? 'Star Health Insurance' : 'Self (Policyholder)'),
      idNumber: input.idNumber || `ID-${Math.floor(1000 + Math.random() * 9000)}`,
      title: input.title || (input.role === 'hospital' ? 'Hospital Employee' : input.role === 'insurer' ? 'Claims Agent' : 'Insured Patient'),
    });

    const token = signToken({
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      organization: user.organization,
      idNumber: user.idNumber,
    });

    const { passwordHash: _, ...publicUser } = user;
    res.status(201).json({ token, user: publicUser });
  })
);

// POST /api/auth/login — Authenticates real email and password
authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = store.findUserByEmail(input.email);

    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw unauthorizedError('Invalid email or password.');
    }

    const token = signToken({
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      organization: user.organization,
      idNumber: user.idNumber,
    });

    const { passwordHash: _, ...publicUser } = user;
    res.json({ token, user: publicUser });
  })
);

// GET /api/auth/me — Returns current authenticated profile
authRouter.get(
  '/me',
  verifyToken,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!req.user) throw unauthorizedError('Authentication required');
    const user = store.findUserById(req.user.id);
    if (!user) throw unauthorizedError('User not found');

    const { passwordHash: _, ...publicUser } = user;
    res.json(publicUser);
  })
);

// POST /api/auth/token — Demo token generation backward-compatibility endpoint
authRouter.post(
  '/token',
  asyncHandler(async (req, res) => {
    const input = tokenRequestSchema.parse(req.body);
    const token = signToken({
      id: input.id,
      name: input.name,
      role: input.role,
      email: input.email,
      organization: input.organization,
      idNumber: input.idNumber,
    });

    res.json({
      token,
      user: {
        id: input.id,
        name: input.name,
        role: input.role,
        email: input.email ?? '',
        organization: input.organization ?? '',
        idNumber: input.idNumber ?? '',
      },
    });
  })
);
