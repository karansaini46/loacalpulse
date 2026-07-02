import { PlanTier, SiteStatus, IncidentStatus, ReviewPlatform, ReminderChannel, AlertChannel, AppointmentStatus } from '../enums';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Organization {
  id: string;
  name: string;
  planTier: PlanTier;
  createdAt: Date;
  updatedAt: Date;
}

export interface Site {
  id: string;
  organizationId: string;
  url: string;
  status: SiteStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Incident {
  id: string;
  siteId: string;
  status: IncidentStatus;
  description: string;
  startedAt: Date;
  resolvedAt?: Date;
}

export interface Keyword {
  id: string;
  siteId: string;
  term: string;
  location?: string;
  createdAt: Date;
}

export interface RankHistory {
  id: string;
  keywordId: string;
  rank: number;
  recordedAt: Date;
}

export interface Business {
  id: string;
  organizationId: string;
  name: string;
  address: string;
  phone?: string;
}

export interface Review {
  id: string;
  businessId: string;
  platform: ReviewPlatform;
  rating: number;
  content: string;
  authorName: string;
  postedAt: Date;
}

export interface Appointment {
  id: string;
  businessId: string;
  customerId: string;
  status: AppointmentStatus;
  scheduledAt: Date;
}

export interface Reminder {
  id: string;
  appointmentId: string;
  channel: ReminderChannel;
  sentAt?: Date;
  scheduledFor: Date;
}

export interface AlertConfig {
  id: string;
  organizationId: string;
  channel: AlertChannel;
  threshold: number;
}

export interface ReminderSettings {
  organizationId: string;
  timing24h: boolean;
  timing2h: boolean;
  timingCustomHours: number | null;
  smsEnabled: boolean;
  emailEnabled: boolean;
  smsTemplate: string;
  emailTemplate: string;
}

export interface UptimeCheck {
  id: string;
  siteId: string;
  status: 'up' | 'down' | 'degraded';
  responseTimeMs: number | null;
  statusCode: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

export interface SiteWithStatus {
  id: string;
  organizationId: string;
  name: string;
  url: string;
  isActive: boolean;
  uptimeEnabled: boolean;
  analyticsEnabled: boolean;
  checkIntervalSeconds: number;
  lastStatus: 'up' | 'down' | 'degraded' | 'paused' | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  uptimePercentage: number | null;
  responseTimeMs: number | null;
}

export interface SiteDetail extends SiteWithStatus {
  recentChecks: UptimeCheck[];
  openIncidents: Incident[];
  uptimePercentage30d: number | null;
}

export interface Subscription {
  id: string;
  organizationId: string;
  stripeSubscriptionId: string;
  planTier: PlanTier;
  currentPeriodEnd: Date;
  active: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  timestamp: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
