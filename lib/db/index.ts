import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { growthPilotPool?: Pool }

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to use GrowthPilot persistence.')
}

export const pool = globalForDb.growthPilotPool ?? new Pool({ connectionString: process.env.DATABASE_URL })
if (process.env.NODE_ENV !== 'production') globalForDb.growthPilotPool = pool

export const db = drizzle(pool, { schema })
