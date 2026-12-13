import { generateText } from 'ai'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

function deterministicAnswer(question: string, context: string) {
  let data: { leads?: Array<{ name?: string; company?: string; score?: number; value?: number; status?: string }>; campaigns?: Array<{ name?: string; status?: string; conversions?: number; reach?: number }> } = {}
  try { data = JSON.parse(context) } catch { /* Context is optional; keep the fallback useful without it. */ }
  const leads = data.leads ?? []
  const campaigns = data.campaigns ?? []
  const topLead = leads.filter((lead) => lead.status !== 'Won').sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0]
  const won = leads.filter((lead) => lead.status === 'Won')
  const pipeline = leads.filter((lead) => lead.status !== 'Won').reduce((total, lead) => total + (lead.value ?? 0), 0)
  const query = question.toLowerCase()
  const mentionedLead = leads.find((lead) => (lead.name && query.includes(lead.name.toLowerCase())) || (lead.company && query.includes(lead.company.toLowerCase())))
  if (query.includes('write a concise') || query.includes('follow-up message')) {
    const person = mentionedLead?.name ?? 'there'
    const business = mentionedLead?.company ?? 'your team'
    const subject = query.includes('email') ? 'Subject: Following up on our conversation\n\n' : ''
    return `${subject}Hi ${person},\n\nI enjoyed learning more about ${business} and what you’re working toward. Based on what we discussed, I’d be glad to share a few practical ideas tailored to your goals. Would you be open to a short conversation this week?\n\nBest,\nAarushi\n\nPlease personalize this draft before sending.`
  }
  if (query.includes('create a concise campaign strategy')) {
    const campaignName = question.match(/“([^”]+)”/)?.[1] ?? 'your campaign'
    return `Strategy: For ${campaignName}, focus on one clear audience need and use ${question.match(/Channel: ([^.]+)/)?.[1] ?? 'the selected channel'} to move people toward a specific next step. Keep the message useful and consistent across touchpoints.\n\nDraft copy: A more thoughtful way to reach your next goal starts with understanding what matters to your audience. We’re here to help you find the right next step.\n\nPlanned goal: ${question.match(/Measurable goal: ([^.]+)/)?.[1] ?? 'Define a measurable outcome'}. This is editable draft copy, not a reported result.`
  }
  if (query.includes('draft a') || query.includes('create content') || query.includes('social post')) {
    const topic = question.match(/about “([^”]+)”/)?.[1] ?? 'the idea you shared'
    return `A clear message starts with listening.\n\nWhen it comes to ${topic}, small, thoughtful choices can make a meaningful difference. Start with what your audience actually needs, share one useful insight, and make the next step easy.\n\nWhat is one change you’re making this week?\n\nDraft for review — personalize before publishing.`
  }
  if (query.includes('lead') || query.includes('score') || query.includes('follow') || query.includes('opportunit')) {
    return topLead
      ? `Based on the Monsoon Growth workspace records, ${topLead.name} at ${topLead.company} is the strongest next opportunity with a ${topLead.score}/100 lead score. There are ${leads.length} leads in the workspace and ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(pipeline)} in open pipeline. A useful next step is to review the current draft follow-up and personalize it before sending.`
      : `There are currently ${leads.length} leads in the workspace. Add or import a lead to unlock opportunity recommendations.`
  }
  if (query.includes('campaign') || query.includes('conversion')) {
    const bestCampaign = [...campaigns].sort((a, b) => (b.conversions ?? 0) - (a.conversions ?? 0))[0]
    return bestCampaign
      ? `${bestCampaign.name} currently has the most recorded conversions (${bestCampaign.conversions ?? 0}) from ${bestCampaign.reach ?? 0} reach in the demo data. There are ${campaigns.length} campaigns total. Treat these as seeded examples, not live campaign results; a sensible next step is to compare its audience and channel against your active campaign.`
      : `There are no campaigns yet. Create a campaign brief to start tracking goals and results.`
  }
  return `Your workspace has ${leads.length} leads, ${campaigns.length} campaigns, and ${won.length} won opportunities in the seeded Monsoon Growth demo data. The open lead pipeline totals ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(pipeline)}. These are sample records for product exploration, not verified business results. Ask me about a lead, follow-up, pipeline, or campaign for a more focused recommendation.`
}

export async function POST(request: Request) {
  try {
    const body = await request.text()
    if (body.length > 16_000) return NextResponse.json({ error: 'Copilot request is too large.' }, { status: 413 })
    const payload: unknown = JSON.parse(body)
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
    const { question, context } = payload as Record<string, unknown>
    if (typeof question !== 'string' || question.trim().length < 2 || question.length > 1200) return NextResponse.json({ error: 'Enter a question under 1,200 characters.' }, { status: 400 })
    const safeContext = typeof context === 'string' ? context.slice(0, 8000) : '{}'

    try {
      const { text } = await generateText({
        model: 'anthropic/claude-sonnet-5.5',
        system: 'You are GrowthPilot, a practical growth copilot for a small marketing agency. Use only the supplied workspace data. Never claim that a message was sent, content was published, or a result was verified. Clearly say when the workspace does not contain enough information. All data is fictional seeded demo data. Be concise and give one actionable next step.',
        prompt: `Workspace data: ${safeContext}\n\nQuestion: ${question.trim()}`,
        maxOutputTokens: 350,
      })
      if (text.trim()) return NextResponse.json({ answer: text.trim(), mode: 'AI assisted' })
    } catch {
      // Gateway may be unavailable in a local preview; the record-aware fallback remains available.
    }
    return NextResponse.json({ answer: deterministicAnswer(question.trim(), safeContext), mode: 'Demo insight' })
  } catch {
    return NextResponse.json({ error: 'The Copilot could not process that question. Try again.' }, { status: 400 })
  }
}
