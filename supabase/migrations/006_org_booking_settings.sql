-- Migration: Add booking settings to organizations table

ALTER TABLE organizations
ADD COLUMN business_hours JSONB DEFAULT '{
  "monday": {"start": "09:00", "end": "18:00"},
  "tuesday": {"start": "09:00", "end": "18:00"},
  "wednesday": {"start": "09:00", "end": "18:00"},
  "thursday": {"start": "09:00", "end": "18:00"},
  "friday": {"start": "09:00", "end": "18:00"},
  "saturday": null,
  "sunday": null
}'::jsonb,
ADD COLUMN timezone TEXT DEFAULT 'UTC';
