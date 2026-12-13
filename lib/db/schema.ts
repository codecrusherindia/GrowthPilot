import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { WorkspaceState } from '../growthpilot-data'

export const workspaceState = pgTable('growthpilot_workspace_state', {
  workspaceId: text('workspace_id').primaryKey(),
  state: jsonb('state').$type<WorkspaceState>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
