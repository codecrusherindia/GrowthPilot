import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { workspaceState } from '@/lib/db/schema'
import { seedWorkspace, type WorkspaceState } from '@/lib/growthpilot-data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const WORKSPACE_ID = 'monsoon-growth-india-demo'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validText(value: unknown, max = 4000) {
  return typeof value === 'string' && value.length <= max
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: string[]) {
  return Object.keys(value).every((key) => allowed.includes(key))
}

function isOneOf(value: unknown, allowed: string[]) {
  return typeof value === 'string' && allowed.includes(value)
}

function isValidState(value: unknown): value is WorkspaceState {
  if (!isRecord(value) || !hasOnlyKeys(value, ['workspaceName', 'leads', 'activities', 'followUps', 'campaigns', 'content'])) return false
  if (value.workspaceName !== undefined && !validText(value.workspaceName, 100)) return false
  if (!Array.isArray(value.leads) || !Array.isArray(value.activities) || !Array.isArray(value.followUps) || !Array.isArray(value.campaigns) || !Array.isArray(value.content)) return false
  const { leads, activities, followUps, campaigns, content } = value
  if (leads.length > 200 || activities.length > 500 || followUps.length > 300 || campaigns.length > 200 || content.length > 500) return false

  const validLeads = leads.every((lead) => isRecord(lead)
    && hasOnlyKeys(lead, ['id', 'name', 'company', 'email', 'source', 'status', 'score', 'value', 'lastActivity', 'notes'])
    && ['id', 'name', 'company', 'email', 'source', 'lastActivity', 'notes'].every((key) => validText(lead[key], key === 'notes' ? 2000 : 300))
    && isOneOf(lead.status, ['New', 'Contacted', 'Qualified', 'Proposal', 'Won'])
    && Number.isInteger(lead.score) && Number(lead.score) >= 0 && Number(lead.score) <= 100
    && Number.isFinite(lead.value) && Number(lead.value) >= 0 && Number(lead.value) <= 100_000_000)
  const validActivities = activities.every((activity) => isRecord(activity)
    && hasOnlyKeys(activity, ['id', 'title', 'detail', 'time', 'kind'])
    && ['id', 'title', 'detail', 'time'].every((key) => validText(activity[key], 300))
    && isOneOf(activity.kind, ['lead', 'campaign', 'content', 'task']))
  const validFollowUps = followUps.every((item) => isRecord(item)
    && hasOnlyKeys(item, ['id', 'leadId', 'title', 'channel', 'tone', 'body', 'due', 'status'])
    && ['id', 'leadId', 'title', 'tone', 'body', 'due'].every((key) => validText(item[key], key === 'body' ? 4000 : 300))
    && isOneOf(item.channel, ['Email', 'LinkedIn', 'SMS'])
    && isOneOf(item.status, ['Draft', 'Ready', 'Sent']))
  const validCampaigns = campaigns.every((item) => isRecord(item)
    && hasOnlyKeys(item, ['id', 'name', 'audience', 'channel', 'goal', 'status', 'reach', 'conversions', 'copy', 'createdAt'])
    && ['id', 'name', 'audience', 'channel', 'goal', 'copy', 'createdAt'].every((key) => validText(item[key], key === 'copy' ? 4000 : 300))
    && isOneOf(item.status, ['Draft', 'Active', 'Completed'])
    && Number.isFinite(item.reach) && Number(item.reach) >= 0 && Number.isFinite(item.conversions) && Number(item.conversions) >= 0)
  const validContent = content.every((item) => isRecord(item)
    && hasOnlyKeys(item, ['id', 'title', 'kind', 'platform', 'scheduled', 'status', 'body'])
    && ['id', 'title', 'kind', 'platform', 'scheduled', 'body'].every((key) => validText(item[key], key === 'body' ? 4000 : 300))
    && isOneOf(item.status, ['Draft', 'Scheduled', 'Published']))
  return validLeads && validActivities && validFollowUps && validCampaigns && validContent
}

export async function GET() {
  try {
    const [existing] = await db.select().from(workspaceState).where(eq(workspaceState.workspaceId, WORKSPACE_ID)).limit(1)
    if (existing) return NextResponse.json({ state: existing.state, updatedAt: existing.updatedAt })

    await db.insert(workspaceState).values({ workspaceId: WORKSPACE_ID, state: seedWorkspace }).onConflictDoNothing()
    const [seeded] = await db.select().from(workspaceState).where(eq(workspaceState.workspaceId, WORKSPACE_ID)).limit(1)
    return NextResponse.json({ state: seeded?.state ?? seedWorkspace, updatedAt: seeded?.updatedAt ?? new Date() })
  } catch (error) {
    console.error('GrowthPilot workspace read failed:', error instanceof Error ? error.message : 'Unknown database error')
    return NextResponse.json({ error: 'Workspace data is temporarily unavailable.' }, { status: 503 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.text()
    if (body.length > 1_000_000) return NextResponse.json({ error: 'Workspace update is too large.' }, { status: 413 })
    const parsed: unknown = JSON.parse(body)
    if (!isValidState(parsed)) return NextResponse.json({ error: 'Workspace data did not pass validation.' }, { status: 400 })

    await db.insert(workspaceState).values({ workspaceId: WORKSPACE_ID, state: parsed }).onConflictDoUpdate({
      target: workspaceState.workspaceId,
      set: { state: parsed, updatedAt: new Date() },
    })
    return NextResponse.json({ ok: true, updatedAt: new Date().toISOString() })
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    console.error('GrowthPilot workspace write failed:', error instanceof Error ? error.message : 'Unknown database error')
    return NextResponse.json({ error: 'Workspace changes could not be saved.' }, { status: 503 })
  }
}
