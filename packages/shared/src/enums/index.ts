export enum PlanTier {
  Free = 'free',
  Pro = 'pro',
  Agency = 'agency'
}

export enum SiteStatus {
  Active = 'active',
  Inactive = 'inactive',
  Error = 'error'
}

export enum IncidentStatus {
  Open = 'open',
  Investigating = 'investigating',
  Resolved = 'resolved'
}

export enum ReviewPlatform {
  Google = 'google',
  Yelp = 'yelp',
  Facebook = 'facebook'
}

export enum ReminderChannel {
  Email = 'email',
  Sms = 'sms'
}

export enum AlertChannel {
  Email = 'email',
  Slack = 'slack',
  Webhook = 'webhook'
}

export enum AppointmentStatus {
  Scheduled = 'scheduled',
  Completed = 'completed',
  Cancelled = 'cancelled',
  NoShow = 'no_show'
}

export enum MemberRole {
  Owner = 'owner',
  Admin = 'admin',
  Member = 'member'
}
