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
  workspaceName: 'Monsoon Growth Studio',
  leads: [
    { id: 'ld-1042', name: 'Aarav Mehta', company: 'Paper Boat Creative', email: 'aarav@paperboatcreative.in', source: 'Website', status: 'Proposal', score: 92, value: 1850000, lastActivity: 'Today, 10:42 AM', notes: 'Planning a festive-season launch across India. Asked for a performance marketing proposal after the discovery call.' },
    { id: 'ld-1041', name: 'Ananya Iyer', company: 'Filter Coffee Co.', email: 'ananya@filtercoffee.in', source: 'Referral', status: 'Qualified', score: 86, value: 1200000, lastActivity: 'Today, 9:18 AM', notes: 'Bengaluru specialty coffee brand expanding to three new neighbourhoods. Interested in local awareness and repeat visits.' },
    { id: 'ld-1040', name: 'Rohan Kulkarni', company: 'Mitti & More', email: 'rohan@mittiandmore.in', source: 'LinkedIn', status: 'Contacted', score: 78, value: 960000, lastActivity: 'Yesterday', notes: 'Pune-based homegrown D2C label looking for lifecycle marketing support.' },
    { id: 'ld-1039', name: 'Zoya Khan', company: 'SwasthyaCare', email: 'zoya@swasthyacare.in', source: 'Webinar', status: 'Qualified', score: 74, value: 2400000, lastActivity: 'Yesterday', notes: 'Mumbai health-tech startup preparing for expansion into new cities.' },
    { id: 'ld-1038', name: 'Ishita Banerjee', company: 'Namma Foundation', email: 'ishita@nammfoundation.org', source: 'Website', status: 'New', score: 68, value: 720000, lastActivity: '16 Jun 2026', notes: 'Community organisation in Kolkata. Requested a donor campaign audit.' },
    { id: 'ld-1037', name: 'Kabir Singh', company: 'Himalayan Supply Co.', email: 'kabir@himalayansupply.in', source: 'Referral', status: 'Proposal', score: 88, value: 1560000, lastActivity: '15 Jun 2026', notes: 'Jaipur outdoor goods retailer reviewing a seasonal growth proposal.' },
    { id: 'ld-1036', name: 'Meera Nair', company: 'Little Millet', email: 'meera@littlemillet.in', source: 'Instagram', status: 'Won', score: 96, value: 1320000, lastActivity: '14 Jun 2026', notes: 'Signed for a six-month content and paid social engagement.' },
    { id: 'ld-1035', name: 'Dev Patel', company: 'Goodgrain Market', email: 'dev@goodgrain.in', source: 'Website', status: 'Contacted', score: 61, value: 840000, lastActivity: '13 Jun 2026', notes: 'Ahmedabad neighbourhood grocer exploring a local loyalty programme.' },
    { id: 'ld-1034', name: 'Diya Reddy', company: 'Studio Gulmohar', email: 'diya@studiogulmohar.in', source: 'Referral', status: 'New', score: 55, value: 680000, lastActivity: '12 Jun 2026', notes: 'Hyderabad design studio; has not yet replied to the introduction.' },
  ],
  activities: [
    { id: 'ac-1', title: 'Proposal viewed', detail: 'Aarav Mehta · Paper Boat Creative', time: '12 min ago', kind: 'lead' },
    { id: 'ac-2', title: 'New lead added', detail: 'Ishita Banerjee · Namma Foundation', time: '1 hour ago', kind: 'lead' },
    { id: 'ac-3', title: 'Campaign draft saved', detail: 'Monsoon launch campaign', time: '3 hours ago', kind: 'campaign' },
    { id: 'ac-4', title: 'Content scheduled', detail: 'Behind the scenes · Instagram', time: 'Yesterday', kind: 'content' },
  ],
  followUps: [
    { id: 'fu-1', leadId: 'ld-1042', title: 'Proposal follow-up', channel: 'Email', tone: 'Warm and professional', body: 'Hi Aarav,\n\nIt was great hearing about Paper Boat Creative’s festive-season plans. I’ve put together a proposal focused on building momentum before launch and creating a clear path from discovery to purchase.\n\nWould Thursday afternoon work for a quick walkthrough? I’m happy to tailor the scope around your launch calendar.\n\nBest,\nAarushi', due: 'Today', status: 'Ready' },
    { id: 'fu-2', leadId: 'ld-1041', title: 'Discovery call recap', channel: 'Email', tone: 'Helpful and concise', body: 'Hi Ananya,\n\nThanks again for sharing more about Filter Coffee Co.’s expansion across Bengaluru. I’ve noted the local awareness and repeat-visit goals we discussed. I’ll send a few ideas for connecting the new locations while keeping each neighbourhood’s character.\n\nBest,\nAarushi', due: 'Today', status: 'Draft' },
    { id: 'fu-3', leadId: 'ld-1037', title: 'Check in on proposal', channel: 'LinkedIn', tone: 'Casual', body: 'Hi Kabir — hope your week is going well. I wanted to see if you had a chance to review the seasonal growth outline. Happy to walk through any questions and make sure it fits Himalayan Supply Co.’s plans.', due: 'Tomorrow', status: 'Ready' },
  ],
  campaigns: [
    { id: 'cp-1', name: 'Monsoon launch campaign', audience: 'Warm leads & past clients', channel: 'Email + Instagram', goal: 'Book 12 discovery calls', status: 'Active', reach: 2840, conversions: 18, copy: 'A fresh season is a good moment to revisit what’s working. Monsoon Growth Studio helps ambitious Indian teams turn their next big idea into a practical marketing plan. Let’s map out what is possible for your business this season.', createdAt: '10 Jun 2026' },
    { id: 'cp-2', name: 'Local love: Filter Coffee Co.', audience: 'Coffee lovers in Bengaluru', channel: 'Instagram', goal: 'Increase local visits by 15%', status: 'Draft', reach: 0, conversions: 0, copy: 'Your neighbourhood coffee, a little closer to home. Meet the people and rituals behind every Filter Coffee Co. location.', createdAt: '16 Jun 2026' },
    { id: 'cp-3', name: 'Founder notes newsletter', audience: 'Newsletter subscribers', channel: 'Email', goal: 'Grow replies and referrals', status: 'Completed', reach: 3210, conversions: 42, copy: 'A short note from the founder on building a more thoughtful, sustainable growth engine.', createdAt: '28 May 2026' },
  ],
  content: [
    { id: 'ct-1', title: 'The small changes that compound', kind: 'Social post', platform: 'LinkedIn', scheduled: '18 Jun 2026', status: 'Scheduled', body: 'Growth rarely comes from one giant leap. More often, it’s the small, consistent improvements that compound: a clearer offer, a more useful follow-up, a better understanding of who you serve.' },
    { id: 'ct-2', title: 'Behind the scenes at Monsoon Growth', kind: 'Social post', platform: 'Instagram', scheduled: '19 Jun 2026', status: 'Draft', body: 'A peek at how our team turns a messy marketing brief into a focused growth plan. Research, sticky notes, and a lot of good questions.' },
    { id: 'ct-3', title: 'A better welcome sequence', kind: 'Email', platform: 'Email', scheduled: '22 Jun 2026', status: 'Draft', body: 'A welcome should feel like the beginning of a useful conversation, not the start of a sales funnel. Here are three ways to make your first email count.' },
  ],
}
