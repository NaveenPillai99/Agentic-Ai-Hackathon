import { Router } from 'express';
import { z } from 'zod';
import { signToken } from '../utils/jwt';
import { asyncHandler } from '../utils/asyncHandler';

export const authRouter = Router();

const tokenRequestSchema = z.object({
  id: z.string().trim().min(1, 'User ID is required'),
  name: z.string().trim().min(1, 'User name is required'),
  role: z.enum(['hospital', 'patient', 'insurer', 'guest']),
  email: z.string().trim().optional(),
  organization: z.string().trim().optional(),
  idNumber: z.string().trim().optional(),
});

// POST /api/auth/token — Issues a signed JWT token for the user session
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
