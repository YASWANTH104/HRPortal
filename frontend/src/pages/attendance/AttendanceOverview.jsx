import { useState, useEffect } from 'react';
import { Clock, LogIn, LogOut, Calendar, MapPin, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { attendanceAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Badge, Loader, StatCard, Select } from '../../components/ui';
import toast from 'react-hot-toast';

export default function AttendanceOverview() {
  const { user, isManager } = useAuthStore();
  const [activeTab, setActiveTab] = useState('my-attendance');
  const [todayStatus, setTodayStatus] = useState(null);
  const [loadingToday, setLoadingToday] = useState(true);
  
  // My Attendance States
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [myLogs, setMyLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingMy, setLoadingMy] = useState(false);
  
  // Team Attendance States
  const [teamDate, setTeamDate] = useState(new Date().toISOString().split('T')[0]);
  const [teamLogs, setTeamLogs] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);

  // Clock Actions States
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState('Office');
  const [clocking, setClocking] = useState(false);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  // Fetch today's clock in/out status
  const fetchTodayStatus = async () => {
    try {
      const { data } = await attendanceAPI.getToday();
      setTodayStatus(data);
    } catch (err) {
      console.error('Failed to get today\'s attendance:', err);
    } finally {
      setLoadingToday(false);
    }
  };

  // Fetch my logs & summary
  const fetchMyLogs = async () => {
    setLoadingMy(true);
    try {
      const logsRes = await attendanceAPI.getMy({ month: selectedMonth, year: selectedYear });
      const summaryRes = await attendanceAPI.getSummary({ month: selectedMonth, year: selectedYear });
      setMyLogs(logsRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      toast.error('Failed to fetch personal attendance data');
    } finally {
      setLoadingMy(false);
    }
  };

  // Fetch team logs for managers
  const fetchTeamLogs = async () => {
    if (!isManager()) return;
    setLoadingTeam(true);
    try {
      const { data } = await attendanceAPI.getTeam({ target_date: teamDate });
      setTeamLogs(data);
    } catch (err) {
      toast.error('Failed to fetch team attendance');
    } finally {
      setLoadingTeam(false);
    }
  };

  useEffect(() => {
    fetchTodayStatus();
  }, []);

  useEffect(() => {
    fetchMyLogs();
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchTeamLogs();
  }, [teamDate]);

  const handleClockIn = async () => {
    setClocking(true);
    try {
      await attendanceAPI.clockIn({ location, notes });
      toast.success('Successfully clocked in!');
      setNotes('');
      fetchTodayStatus();
      fetchMyLogs();
      if (isManager()) fetchTeamLogs();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Clock in failed');
    } finally {
      setClocking(false);
    }
  };

  const handleClockOut = async () => {
    setClocking(true);
    try {
      await attendanceAPI.clockOut({ location, notes });
      toast.success('Successfully clocked out! Have a great evening!');
      setNotes('');
      fetchTodayStatus();
      fetchMyLogs();
      if (isManager()) fetchTeamLogs();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Clock out failed');
    } finally {
      setClocking(false);
    }
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '--:--';
    return new Date(`1970-01-01T${timeStr}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getStatusBadge = (status) => {
    const variants = {
      present: 'success',
      absent: 'danger',
      half_day: 'warning',
      on_leave: 'info',
      holiday: 'neutral',
      weekend: 'neutral',
    };
    return <Badge variant={variants[status] || 'neutral'}>{status.replace('_', ' ')}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Heading */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">Attendance</h1>
          <p className="text-surface-500 dark:text-surface-400">Track and manage your clock-in logs, shifts, and view your team's presence.</p>
        </div>
      </div>

      {/* Main Grid: Clock card & stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Clock In / Out Widget */}
        <Card className="lg:col-span-1 border border-surface-100 dark:border-surface-800">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-surface-800 dark:text-white">Web Clock</h2>
          </div>

          {loadingToday ? (
            <Loader className="py-10" />
          ) : (
            <div className="space-y-4">
              <div className="text-center py-6 bg-surface-50 dark:bg-surface-900 rounded-xl relative overflow-hidden">
                <div className="text-sm text-surface-500">Today's Status</div>
                <div className="mt-2">
                  {todayStatus?.status ? (
                    getStatusBadge(todayStatus.status)
                  ) : (
                    <Badge variant="neutral">Not Logged</Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mt-6 border-t border-surface-100 dark:border-surface-800 pt-4">
                  <div>
                    <div className="text-xs text-surface-400">Clock In</div>
                    <div className="font-semibold text-surface-800 dark:text-white">
                      {todayStatus?.clock_in ? formatTime(todayStatus.clock_in) : '--:--'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-surface-400">Clock Out</div>
                    <div className="font-semibold text-surface-800 dark:text-white">
                      {todayStatus?.clock_out ? formatTime(todayStatus.clock_out) : '--:--'}
                    </div>
                  </div>
                </div>
              </div>

              {!todayStatus?.clock_out && (
                <div className="space-y-4">
                  <Select
                    label="Work Mode / Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    <option value="Office">Office</option>
                    <option value="Remote">Remote (WFH)</option>
                    <option value="Field">On Field / Client Site</option>
                  </Select>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-surface-700 dark:text-surface-300">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Meeting, project deployment..."
                      className="input"
                    />
                  </div>

                  {!todayStatus?.clock_in ? (
                    <Button
                      onClick={handleClockIn}
                      className="w-full flex items-center justify-center gap-2 py-3 text-base"
                      disabled={clocking}
                    >
                      {clocking ? (
                        <Loader size="sm" />
                      ) : (
                        <>
                          <LogIn className="w-5 h-5" />
                          Clock In
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleClockOut}
                      variant="danger"
                      className="w-full flex items-center justify-center gap-2 py-3 text-base"
                      disabled={clocking}
                    >
                      {clocking ? (
                        <Loader size="sm" />
                      ) : (
                        <>
                          <LogOut className="w-5 h-5" />
                          Clock Out
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}

              {todayStatus?.clock_in && todayStatus?.clock_out && (
                <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 rounded-xl text-center text-sm font-medium">
                  🎉 Completed working for the day. Total hours: {todayStatus.total_hours?.toFixed(2)} hrs.
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Attendance Stats */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <StatCard
            title="Total Working Days"
            value={summary?.total_days || '0'}
            icon={Calendar}
            color="from-blue-500 to-indigo-600"
          />
          <StatCard
            title="Present Days"
            value={summary?.present_days || '0'}
            icon={User}
            color="from-emerald-500 to-teal-600"
            subtitle={`${summary?.half_days || 0} Half Days included`}
          />
          <StatCard
            title="Leaves Taken"
            value={summary?.leave_days || '0'}
            icon={Clock}
            color="from-amber-500 to-orange-600"
          />
          <StatCard
            title="Absent Days"
            value={summary?.absent_days || '0'}
            icon={Calendar}
            color="from-rose-500 to-red-600"
          />
          <StatCard
            title="Average Working Hours"
            value={summary?.avg_work_hours ? `${summary.avg_work_hours.toFixed(2)} hrs` : '0.0 hrs'}
            icon={Clock}
            color="from-purple-500 to-indigo-600"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-surface-200 dark:border-surface-800">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('my-attendance')}
            className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'my-attendance'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-surface-500 hover:text-surface-700'
            }`}
          >
            My Attendance History
          </button>
          {isManager() && (
            <button
              onClick={() => setActiveTab('team-attendance')}
              className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
                activeTab === 'team-attendance'
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-surface-500 hover:text-surface-700'
              }`}
            >
              Team Presence Tracker
            </button>
          )}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'my-attendance' && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white">Attendance Logs</h3>
            <div className="flex items-center gap-2">
              <Select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="w-36"
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </Select>
              <Select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-24"
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </div>
          </div>

          {loadingMy ? (
            <Loader className="py-20" />
          ) : myLogs.length === 0 ? (
            <div className="text-center py-12 text-surface-500">No attendance logs found for this period.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Total Hours</th>
                    <th>Location</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {myLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="font-medium">{formatDate(log.date)}</td>
                      <td>{getStatusBadge(log.status)}</td>
                      <td>{log.clock_in ? formatTime(log.clock_in) : '--:--'}</td>
                      <td>{log.clock_out ? formatTime(log.clock_out) : '--:--'}</td>
                      <td>{log.total_hours ? `${log.total_hours.toFixed(2)} hrs` : '--'}</td>
                      <td>
                        {log.clock_in_location && (
                          <span className="flex items-center gap-1 text-xs text-surface-500">
                            <MapPin className="w-3.5 h-3.5" />
                            {log.clock_in_location}
                          </span>
                        )}
                      </td>
                      <td className="text-xs text-surface-500 max-w-xs truncate">{log.notes || '--'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'team-attendance' && isManager() && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white">Team Attendance status</h3>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-surface-500">Select Date:</label>
              <input
                type="date"
                value={teamDate}
                onChange={(e) => setTeamDate(e.target.value)}
                className="input py-1.5"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          {loadingTeam ? (
            <Loader className="py-20" />
          ) : teamLogs.length === 0 ? (
            <div className="text-center py-12 text-surface-500">No team attendance records found for this date.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>Status</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Total Hours</th>
                    <th>Location</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {teamLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="font-medium text-surface-900 dark:text-white">
                        {log.employee_name || `Employee #${log.employee_id}`}
                      </td>
                      <td>{getStatusBadge(log.status)}</td>
                      <td>{log.clock_in ? formatTime(log.clock_in) : '--:--'}</td>
                      <td>{log.clock_out ? formatTime(log.clock_out) : '--:--'}</td>
                      <td>{log.total_hours ? `${log.total_hours.toFixed(2)} hrs` : '--'}</td>
                      <td>{log.clock_in_location || '--'}</td>
                      <td className="text-xs text-surface-500 max-w-xs truncate">{log.notes || '--'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
