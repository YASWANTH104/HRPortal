import { useState } from 'react';
import { Settings, Shield, Bell, Calendar, Save, ToggleLeft, ToggleRight, Building, HelpCircle } from 'lucide-react';
import { Card, Button, Input, Select } from '../../components/ui';
import toast from 'react-hot-toast';

export default function CompanySettings() {
  const [activeSubTab, setActiveSubTab] = useState('general');
  const [saving, setSaving] = useState(false);

  // General Settings State
  const [companyName, setCompanyName] = useState('Nablon AI');
  const [companyEmail, setCompanyEmail] = useState('hr@nablon.ai');
  const [website, setWebsite] = useState('https://nablon.ai');
  const [currency, setCurrency] = useState('INR (₹)');
  const [timezone, setTimezone] = useState('UTC+5:30 (IST)');

  // Policy Settings State
  const [autoClockout, setAutoClockout] = useState(true);
  const [allowRemote, setAllowRemote] = useState(true);
  const [gracePeriod, setGracePeriod] = useState(15);
  const [weeklyOffs, setWeeklyOffs] = useState('Saturday, Sunday');

  // Holidays list
  const [holidays, setHolidays] = useState([
    { id: 1, name: 'New Year Day', date: '2026-01-01', type: 'National' },
    { id: 2, name: 'Republic Day', date: '2026-01-26', type: 'National' },
    { id: 3, name: 'Good Friday', date: '2026-04-03', type: 'Restricted' },
    { id: 4, name: 'Independence Day', date: '2026-08-15', type: 'National' },
    { id: 5, name: 'Gandhi Jayanti', date: '2026-10-02', type: 'National' },
    { id: 6, name: 'Diwali / Deepavali', date: '2026-11-09', type: 'National' },
    { id: 7, name: 'Christmas Day', date: '2026-12-25', type: 'National' },
  ]);

  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayType, setNewHolidayType] = useState('National');

  const handleSaveGeneral = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success('General settings saved successfully');
    }, 800);
  };

  const handleSavePolicies = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success('Leave & Attendance policies updated');
    }, 800);
  };

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!newHolidayName.trim() || !newHolidayDate) {
      return toast.error('Holiday name and date are required');
    }
    const newHoliday = {
      id: holidays.length + 1,
      name: newHolidayName,
      date: newHolidayDate,
      type: newHolidayType,
    };
    setHolidays([...holidays, newHoliday].sort((a, b) => new Date(a.date) - new Date(b.date)));
    setNewHolidayName('');
    setNewHolidayDate('');
    toast.success('Holiday added to calendar');
  };

  const handleDeleteHoliday = (id) => {
    setHolidays(holidays.filter((h) => h.id !== id));
    toast.success('Holiday removed');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">Settings</h1>
        <p className="text-surface-500 dark:text-surface-400">Configure Nablon AI general options, policies, shifts, and holiday calendars.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Side Navigation Tabs */}
        <Card className="lg:col-span-1 border border-surface-100 dark:border-surface-800 p-4 h-fit space-y-1">
          <button
            onClick={() => setActiveSubTab('general')}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-all ${
              activeSubTab === 'general'
                ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400'
                : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-900 hover:text-surface-800'
            }`}
          >
            <Building className="w-4 h-4" />
            General Company
          </button>
          <button
            onClick={() => setActiveSubTab('policies')}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-all ${
              activeSubTab === 'policies'
                ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400'
                : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-900 hover:text-surface-800'
            }`}
          >
            <Shield className="w-4 h-4" />
            Policies & Rules
          </button>
          <button
            onClick={() => setActiveSubTab('holidays')}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-all ${
              activeSubTab === 'holidays'
                ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400'
                : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-900 hover:text-surface-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Holidays Calendar
          </button>
        </Card>

        {/* Right Side Settings Forms */}
        <div className="lg:col-span-3">
          {activeSubTab === 'general' && (
            <Card className="border border-surface-100 dark:border-surface-800">
              <form onSubmit={handleSaveGeneral} className="space-y-6">
                <div className="border-b border-surface-100 dark:border-surface-800 pb-3">
                  <h3 className="font-semibold text-lg text-surface-900 dark:text-white">General Company Configuration</h3>
                  <p className="text-xs text-surface-500 mt-1">Configure company branding and general timezone details.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Company Name"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                  />
                  <Input
                    type="email"
                    label="HR Support Email"
                    value={companyEmail}
                    onChange={(e) => setCompanyEmail(e.target.value)}
                    required
                  />
                  <Input
                    label="Website URL"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    required
                  />
                  <Select
                    label="Timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    <option value="UTC+5:30 (IST)">UTC+5:30 (IST)</option>
                    <option value="UTC+0:00 (GMT)">UTC+0:00 (GMT)</option>
                    <option value="UTC-5:00 (EST)">UTC-5:00 (EST)</option>
                    <option value="UTC-8:00 (PST)">UTC-8:00 (PST)</option>
                  </Select>
                  <Select
                    label="Base Currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="INR (₹)">INR (₹)</option>
                    <option value="USD ($)">USD ($)</option>
                    <option value="EUR (€)">EUR (€)</option>
                    <option value="GBP (£)">GBP (£)</option>
                  </Select>
                </div>

                <div className="flex justify-end pt-4 border-t border-surface-100 dark:border-surface-800">
                  <Button type="submit" disabled={saving} className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {activeSubTab === 'policies' && (
            <Card className="border border-surface-100 dark:border-surface-800">
              <form onSubmit={handleSavePolicies} className="space-y-6">
                <div className="border-b border-surface-100 dark:border-surface-800 pb-3">
                  <h3 className="font-semibold text-lg text-surface-900 dark:text-white">Leave & Attendance Policies</h3>
                  <p className="text-xs text-surface-500 mt-1">Define shifts, grace periods, and work location rules.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-900 rounded-xl">
                    <div>
                      <div className="text-sm font-semibold text-surface-800 dark:text-white">Enable Auto Clock-Out</div>
                      <div className="text-xs text-surface-500">Automatically clocks out employees after 10 hours from clock-in.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoClockout(!autoClockout)}
                      className="text-primary-500 hover:opacity-95"
                    >
                      {autoClockout ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-surface-400" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-900 rounded-xl">
                    <div>
                      <div className="text-sm font-semibold text-surface-800 dark:text-white">Allow Remote Working</div>
                      <div className="text-xs text-surface-500">Allows employees to choose 'Remote' or WFH when clocking in.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowRemote(!allowRemote)}
                      className="text-primary-500 hover:opacity-95"
                    >
                      {allowRemote ? <ToggleRight className="w-10 h-10" /> : <ToggleLeft className="w-10 h-10 text-surface-400" />}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <Input
                      type="number"
                      label="Grace Period (Minutes)"
                      value={gracePeriod}
                      onChange={(e) => setGracePeriod(parseInt(e.target.value))}
                      min="0"
                      max="60"
                      required
                    />
                    <Input
                      label="Weekly Off Days"
                      value={weeklyOffs}
                      onChange={(e) => setWeeklyOffs(e.target.value)}
                      placeholder="e.g. Saturday, Sunday"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-surface-100 dark:border-surface-800">
                  <Button type="submit" disabled={saving} className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Update Policies'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {activeSubTab === 'holidays' && (
            <div className="space-y-6 animate-fade-in">
              {/* Add holiday form */}
              <Card className="border border-surface-100 dark:border-surface-800">
                <form onSubmit={handleAddHoliday} className="space-y-4">
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-surface-700 dark:text-surface-300">Add New Holiday</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Holiday Name"
                      value={newHolidayName}
                      onChange={(e) => setNewHolidayName(e.target.value)}
                      placeholder="e.g. Independence Day"
                      required
                    />
                    <Input
                      type="date"
                      label="Date"
                      value={newHolidayDate}
                      onChange={(e) => setNewHolidayDate(e.target.value)}
                      required
                    />
                    <Select
                      label="Holiday Type"
                      value={newHolidayType}
                      onChange={(e) => setNewHolidayType(e.target.value)}
                    >
                      <option value="National">National Holiday</option>
                      <option value="Restricted">Restricted Holiday</option>
                      <option value="Optional">Optional Holiday</option>
                    </Select>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit">Add to List</Button>
                  </div>
                </form>
              </Card>

              {/* Holidays Table list */}
              <Card className="border border-surface-100 dark:border-surface-800">
                <h3 className="font-semibold text-base text-surface-900 dark:text-white mb-4">Official Holiday Calendar</h3>
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Holiday Name</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holidays.map((h) => (
                        <tr key={h.id}>
                          <td className="font-semibold text-surface-850 dark:text-white">{h.name}</td>
                          <td>
                            {new Date(h.date).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                          </td>
                          <td>
                            <span className={`px-2.5 py-1 text-xs rounded-full font-semibold ${
                              h.type === 'National' 
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400' 
                                : 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300'
                            }`}>
                              {h.type}
                            </span>
                          </td>
                          <td>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-red-500 hover:text-red-600"
                              onClick={() => handleDeleteHoliday(h.id)}
                            >
                              Remove
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
