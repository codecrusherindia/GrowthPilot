export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won'

export type Lead = {
  id: string
  name: string
  company: string
  email: string
  source: string
  status: LeadStatus
  score: number
  value: number
  lastActivity: string
  notes: string
}

export type Activity = {
  id: string
  title: string
  detail: string
  time: string
  kind: 'lead' | 'campaign' | 'content' | 'task'
}

export type FollowUp = {
  id: string
  leadId: string
  title: string
  channel: 'Email' | 'LinkedIn' | 'SMS'
  tone: string
  body: string
  due: string
  status: 'Draft' | 'Ready' | 'Sent'
}

export type Campaign = {
  id: string
  name: string
  audience: string
  channel: string
  goal: string
  status: 'Draft' | 'Active' | 'Completed'
  reach: number
  conversions: number
  copy: string
  createdAt: string
}

export type ContentItem = {
  id: string
  title: string
  kind: string
  platform: string
  scheduled: string
  status: 'Draft' | 'Scheduled' | 'Published'
  body: string
}

export type WorkspaceState = {
  workspaceName?: string
  leads: Lead[]
  activities: Activity[]
  followUps: FollowUp[]
  campaigns: Campaign[]
  content: ContentItem[]
}

export const seedWorkspace: WorkspaceState = {
  workspaceName: 'BrightWave Digital',
  leads: [
    { id: 'ld-1042', name: 'Olivia Chen', company: 'Northstar Studio', email: 'olivia@northstar.studio', source: 'Website', status: 'Proposal', score: 92, value: 18500, lastActivity: 'Today, 10:42 AM', notes: 'Needs a Q3 launch plan. Asked for a proposal after the discovery call.' },
    { id: 'ld-1041', name: 'Marcus Rivera', company: 'Fieldwork Coffee', email: 'marcus@fieldwork.coffee', source: 'Referral', status: 'Qualified', score: 86, value: 12000, lastActivity: 'Today, 9:18 AM', notes: 'Three-location specialty coffee group. Interested in local awareness.' },
    { id: 'ld-1040', name: 'Amara Okafor', company: 'Bloom & Co.', email: 'amara@bloomand.co', source: 'LinkedIn', status: 'Contacted', score: 78, value: 9600, lastActivity: 'Yesterday', notes: 'Growing DTC floral brand; looking for lifecycle marketing support.' },
    { id: 'ld-1039', name: 'Ethan Brooks', company: 'Daybreak Health', email: 'ethan@daybreak.health', source: 'Webinar', status: 'Qualified', score: 74, value: 24000, lastActivity: 'Yesterday', notes: 'Seed-stage care platform preparing for a regional expansion.' },
    { id: 'ld-1038', name: 'Sofia Patel', company: 'Common Ground', email: 'sofia@commonground.org', source: 'Website', status: 'New', score: 68, value: 7200, lastActivity: 'Jun 16, 2026', notes: 'Community organization. Requested a donor campaign audit.' },
    { id: 'ld-1037', name: 'Noah Williams', company: 'Harbor Supply', email: 'noah@harborsupply.co', source: 'Referral', status: 'Proposal', score: 88, value: 15600, lastActivity: 'Jun 15, 2026', notes: 'Outdoor goods retailer, reviewing a seasonal growth proposal.' },
    { id: 'ld-1036', name: 'Priya Shah', company: 'Little Fig', email: 'priya@littlefig.com', source: 'Instagram', status: 'Won', score: 96, value: 13200, lastActivity: 'Jun 14, 2026', notes: 'Signed for a six-month content and paid social engagement.' },
    { id: 'ld-1035', name: 'James Kim', company: 'Goodkind Market', email: 'james@goodkind.market', source: 'Website', status: 'Contacted', score: 61, value: 8400, lastActivity: 'Jun 13, 2026', notes: 'Independent grocer exploring a neighborhood loyalty program.' },
    { id: 'ld-1034', name: 'Chloe Martin', company: 'Studio Sunday', email: 'chloe@studiosunday.design', source: 'Referral', status: 'New', score: 55, value: 6800, lastActivity: 'Jun 12, 2026', notes: 'Small design studio; has not yet replied to the introduction.' },
  ],
  activities: [
    { id: 'ac-1', title: 'Proposal viewed', detail: 'Olivia Chen · Northstar Studio', time: '12 min ago', kind: 'lead' },
    { id: 'ac-2', title: 'New lead added', detail: 'Sofia Patel · Common Ground', time: '1 hour ago', kind: 'lead' },
    { id: 'ac-3', title: 'Campaign draft saved', detail: 'Summer brand refresh', time: '3 hours ago', kind: 'campaign' },
    { id: 'ac-4', title: 'Content scheduled', detail: 'Behind the scenes · Instagram', time: 'Yesterday', kind: 'content' },
  ],
  followUps: [
    { id: 'fu-1', leadId: 'ld-1042', title: 'Proposal follow-up', channel: 'Email', tone: 'Warm and professional', body: 'Hi Olivia,\n\nI enjoyed hearing about Northstar Studio’s Q3 launch plans. I’ve put together a proposal focused on building momentum before launch and creating a clear path from awareness to conversion.\n\nWould Thursday afternoon work for a quick walkthrough? I’m happy to tailor the scope around your launch timeline.\n\nBest,\nAlex', due: 'Today', status: 'Ready' },
    { id: 'fu-2', leadId: 'ld-1041', title: 'Discovery call recap', channel: 'Email', tone: 'Helpful and concise', body: 'Hi Marcus,\n\nThanks again for sharing more about Fieldwork’s neighborhood expansion. I’ve noted the local awareness and repeat-visit goals we discussed. I’ll send a few ideas for connecting the three locations while keeping each community’s character.\n\nBest,\nAlex', due: 'Today', status: 'Draft' },
    { id: 'fu-3', leadId: 'ld-1037', title: 'Check in on proposal', channel: 'LinkedIn', tone: 'Casual', body: 'Hi Noah — hope your week is going well. I wanted to see if you had a chance to review the seasonal growth outline. Happy to walk through any questions and make sure it fits Harbor Supply’s plans.', due: 'Tomorrow', status: 'Ready' },
  ],
  campaigns: [
    { id: 'cp-1', name: 'Summer brand refresh', audience: 'Warm leads & past clients', channel: 'Email + Instagram', goal: 'Book 12 discovery calls', status: 'Active', reach: 2840, conversions: 18, copy: 'A fresh season is a good moment to revisit what’s working. BrightWave helps growing teams turn their next big idea into a practical marketing plan. Let’s map out what is possible for your business this summer.', createdAt: 'Jun 10, 2026' },
    { id: 'cp-2', name: 'Local love: Fieldwork', audience: 'Coffee lovers within 5 miles', channel: 'Instagram', goal: 'Increase local visits by 15%', status: 'Draft', reach: 0, conversions: 0, copy: 'Your neighborhood coffee, a little closer to home. Meet the people and rituals behind each Fieldwork location.', createdAt: 'Jun 16, 2026' },
    { id: 'cp-3', name: 'Founder notes newsletter', audience: 'Newsletter subscribers', channel: 'Email', goal: 'Grow replies and referrals', status: 'Completed', reach: 3210, conversions: 42, copy: 'A short note from the founder on building a more thoughtful, sustainable growth engine.', createdAt: 'May 28, 2026' },
  ],
  content: [
    { id: 'ct-1', title: 'The small changes that compound', kind: 'Social post', platform: 'LinkedIn', scheduled: 'Jun 18, 2026', status: 'Scheduled', body: 'Growth rarely comes from one giant leap. More often, it’s the small, consistent improvements that compound: a clearer offer, a more useful follow-up, a better understanding of who you serve.' },
    { id: 'ct-2', title: 'Behind the scenes at BrightWave', kind: 'Social post', platform: 'Instagram', scheduled: 'Jun 19, 2026', status: 'Draft', body: 'A peek at how our team turns a messy marketing brief into a focused growth plan. Research, sticky notes, and a lot of good questions.' },
    { id: 'ct-3', title: 'A better welcome sequence', kind: 'Email', platform: 'Email', scheduled: 'Jun 22, 2026', status: 'Draft', body: 'A welcome should feel like the beginning of a useful conversation, not the start of a sales funnel. Here are three ways to make your first email count.' },
  ],
}
