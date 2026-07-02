-- Create reminder_settings table
CREATE TABLE IF NOT EXISTS reminder_settings (
  organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  timing_24h BOOLEAN NOT NULL DEFAULT true,
  timing_2h BOOLEAN NOT NULL DEFAULT true,
  timing_custom_hours INT,
  sms_enabled BOOLEAN NOT NULL DEFAULT false,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_template TEXT NOT NULL DEFAULT 'Hi {clientName}! Reminder: your {serviceName} appointment is {timeFromNow}. Reply CANCEL to cancel. - {businessName}',
  email_template TEXT NOT NULL DEFAULT '<p>Hi {clientName},</p><p>This is a reminder for your {serviceName} appointment in {timeFromNow}.</p>',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Apply Triggers
DROP TRIGGER IF EXISTS set_reminder_settings_updated_at ON reminder_settings;
CREATE TRIGGER set_reminder_settings_updated_at
BEFORE UPDATE ON reminder_settings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS)
ALTER TABLE reminder_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access reminder settings of their organizations"
ON reminder_settings FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));
