import { z } from 'zod';

export const databaseQuerySchema = z.object({
  table: z.string().min(1).max(100),
  select: z.string().optional().default('*'),
  filters: z.record(z.unknown()).optional(),
  limit: z.number().min(1).max(10000).optional(),
  offset: z.number().min(0).optional(),
  order: z.object({
    column: z.string(),
    ascending: z.boolean().optional().default(true),
  }).optional(),
});

export const databaseInsertSchema = z.object({
  table: z.string().min(1).max(100),
  data: z.union([z.record(z.unknown()), z.array(z.record(z.unknown()))]),
  returning: z.boolean().optional().default(true),
  onConflict: z.string().optional(),
});

export const databaseUpdateSchema = z.object({
  table: z.string().min(1).max(100),
  data: z.record(z.unknown()),
  filters: z.record(z.unknown()),
  returning: z.boolean().optional().default(true),
});

export const databaseDeleteSchema = z.object({
  table: z.string().min(1).max(100),
  filters: z.record(z.unknown()),
  returning: z.boolean().optional().default(false),
});

export const userCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).optional(),
  emailConfirm: z.boolean().optional().default(true),
  userMetadata: z.record(z.unknown()).optional(),
  appMetadata: z.record(z.unknown()).optional(),
});

export const userUpdateSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  emailConfirm: z.boolean().optional(),
  phoneConfirm: z.boolean().optional(),
  userMetadata: z.record(z.unknown()).optional(),
  appMetadata: z.record(z.unknown()).optional(),
});

export const storageUploadSchema = z.object({
  bucket: z.string().min(1).max(100),
  path: z.string().min(1),
  file: z.string(),
  contentType: z.string().optional(),
  upsert: z.boolean().optional().default(false),
});

export const storageListSchema = z.object({
  bucket: z.string().min(1).max(100),
  path: z.string().optional().default(''),
  limit: z.number().min(1).max(1000).optional().default(100),
  offset: z.number().min(0).optional().default(0),
  sortBy: z.object({
    column: z.enum(['name', 'created_at', 'updated_at']),
    order: z.enum(['asc', 'desc']).optional().default('asc'),
  }).optional(),
});

export const signedUrlSchema = z.object({
  bucket: z.string().min(1).max(100),
  path: z.string().min(1),
  expiresIn: z.number().min(1).max(604800).optional().default(3600),
});