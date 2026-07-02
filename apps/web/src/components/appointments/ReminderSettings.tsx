'use client';

import React, { useState, useEffect } from 'react';
import { Save, Bell, Mail, Smartphone, AlertCircle } from 'lucide-react';
import { ReminderSettings as IReminderSettings } from '@localpulse/shared';

export function ReminderSettings() {
  const [settings, setSettings] = useState<IReminderSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/appointments/reminder-settings', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'x-organization-id': localStorage.getItem('organizationId') || '',
        }
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch reminder settings', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/appointments/reminder-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'x-organization-id': localStorage.getItem('organizationId') || '',
        },
        body: JSON.stringify({
          timing24h: settings?.timing24h,
          timing2h: settings?.timing2h,
          timingCustomHours: settings?.timingCustomHours ? Number(settings.timingCustomHours) : null,
          smsEnabled: settings?.smsEnabled,
          emailEnabled: settings?.emailEnabled,
          smsTemplate: settings?.smsTemplate,
          emailTemplate: settings?.emailTemplate
        }),
      });

      const data = await res.json();
      if (data.success) {
        setMessage({ text: 'Settings saved successfully', type: 'success' });
      } else {
        throw new Error(data.error?.message || 'Failed to save settings');
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    const phone = window.prompt("Enter phone number for test (or leave blank to just test email):");
    try {
      const res = await fetch('/api/appointments/reminder-settings/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'x-organization-id': localStorage.getItem('organizationId') || '',
        },
        body: JSON.stringify({ phone })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Test results: ${data.data.join(', ')}`);
      } else {
        alert(`Test failed: ${data.error?.message}`);
      }
    } catch (error: any) {
      alert(`Test error: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!settings) {
    return <div className="text-red-400">Failed to load settings.</div>;
  }

  const handleChange = (field: keyof IReminderSettings, value: any) => {
    setSettings(prev => prev ? { ...prev, [field]: value } : null);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-400" />
              Reminder Settings
            </h2>
            <p className="text-sm text-slate-400 mt-1">Configure when and how clients receive appointment reminders.</p>
          </div>
          <button
            type="button"
            onClick={handleTest}
            className="px-4 py-2 text-sm font-medium bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700"
          >
            Send Test
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-8">
          {message && (
            <div className={`p-4 rounded-lg flex items-start gap-3 ${message.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm">{message.text}</p>
            </div>
          )}

          {/* Delivery Channels */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider">Delivery Channels</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-start gap-3 p-4 border border-slate-800 rounded-xl bg-slate-950/50 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.emailEnabled}
                  onChange={(e) => handleChange('emailEnabled', e.target.checked)}
                  className="mt-1 bg-slate-900 border-slate-700 rounded text-blue-500 focus:ring-blue-500/50"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white">
                    <Mail className="w-4 h-4 text-slate-400" />
                    Email Reminders
                  </div>
                  <p className="text-sm text-slate-400 mt-1">Send HTML formatted emails</p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-slate-800 rounded-xl bg-slate-950/50 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={settings.smsEnabled}
                  onChange={(e) => handleChange('smsEnabled', e.target.checked)}
                  className="mt-1 bg-slate-900 border-slate-700 rounded text-blue-500 focus:ring-blue-500/50"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white">
                    <Smartphone className="w-4 h-4 text-slate-400" />
                    SMS Reminders
                  </div>
                  <p className="text-sm text-slate-400 mt-1">Send text messages via Twilio</p>
                </div>
              </label>
            </div>
          </div>

          {/* Timing */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider">Timing</h3>
            
            <div className="space-y-3">
              <label className="flex items-center gap-3 text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.timing24h}
                  onChange={(e) => handleChange('timing24h', e.target.checked)}
                  className="bg-slate-900 border-slate-700 rounded text-blue-500 focus:ring-blue-500/50"
                />
                Send 24 hours before
              </label>
              
              <label className="flex items-center gap-3 text-slate-300">
                <input
                  type="checkbox"
                  checked={settings.timing2h}
                  onChange={(e) => handleChange('timing2h', e.target.checked)}
                  className="bg-slate-900 border-slate-700 rounded text-blue-500 focus:ring-blue-500/50"
                />
                Send 2 hours before
              </label>

              <div className="flex items-center gap-3 pt-2">
                <span className="text-slate-300">Custom timing:</span>
                <input
                  type="number"
                  min="1"
                  max="72"
                  value={settings.timingCustomHours || ''}
                  onChange={(e) => handleChange('timingCustomHours', e.target.value ? parseInt(e.target.value) : null)}
                  className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="hrs"
                />
                <span className="text-slate-400 text-sm">hours before (optional)</span>
              </div>
            </div>
          </div>

          {/* Templates */}
          <div className="space-y-6">
            <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider">Message Templates</h3>
            
            <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-lg text-sm text-blue-200">
              <p className="font-medium mb-1">Available Variables:</p>
              <code className="text-xs bg-black/30 px-1.5 py-0.5 rounded mr-2">{'{clientName}'}</code>
              <code className="text-xs bg-black/30 px-1.5 py-0.5 rounded mr-2">{'{serviceName}'}</code>
              <code className="text-xs bg-black/30 px-1.5 py-0.5 rounded mr-2">{'{timeFromNow}'}</code>
              <code className="text-xs bg-black/30 px-1.5 py-0.5 rounded">{'{businessName}'}</code>
            </div>

            {settings.smsEnabled && (
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-sm font-medium text-slate-300">SMS Template</label>
                  <span className={`text-xs ${settings.smsTemplate.length > 160 ? 'text-red-400' : 'text-slate-500'}`}>
                    {settings.smsTemplate.length}/160 chars
                  </span>
                </div>
                <textarea
                  value={settings.smsTemplate}
                  onChange={(e) => handleChange('smsTemplate', e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono text-sm"
                />
              </div>
            )}

            {settings.emailEnabled && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Email Template (HTML supported)</label>
                <textarea
                  value={settings.emailTemplate}
                  onChange={(e) => handleChange('emailTemplate', e.target.value)}
                  rows={5}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono text-sm"
                />
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
