import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Clock, CalendarDays, HelpCircle, TrendingUp, 
  UserPlus, AlertCircle, Megaphone, Calendar, ArrowRight,
  CheckCircle2, XCircle, Timer
} from 'lucide-react';
import { dashboardAPI, attendanceAPI } from '../../api';
import { StatCard, Card, Badge, Button, PageLoader, Skeleton } from '../../components/ui';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function Dashboard() {
  const { user, isAdmin, isManager } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clockingIn, setClockingIn] = useState(false);
  const [clockingOut, setClockingOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      let response;
      if (isAdmin()) {
        response = await dashboardAPI.getAdmin();
      } else if (isManager()) {
        response = await dashboardAPI.getManager();
      } else {
        response = await dashboardAPI.getEmployee();
      }
      setData(response.data);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    setClockingIn(true);
    try {
      await attendanceAPI.clockIn({});
      toast.success('Clocked in successfully! 🎉');
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Clock in failed');
    } finally {
      setClockingIn(false);
    }
  };

  const handleClockOut = async () => {
    setClockingOut(true);
    try {
      await attendanceAPI.clockOut({});
      toast.success('Clocked out! Have a great evening 🌙');
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Clock out failed');
    } finally {
      setClockingOut(false);
    }
  };

  if (loading) return <PageLoader />;

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-white">
            {greeting}, {user?.employee_name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-surface-500 mt-1">
            Here's what's happening today, {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Clock In/Out buttons */}
        {!isAdmin() && data?.today_attendance && (
          <div className="flex gap-2">
            {data.today_attendance.status === 'not_clocked_in' ? (
              <Button onClick={handleClockIn} disabled={clockingIn} className="gap-2">
                {clockingIn ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Timer className="w-4 h-4" />}
                Clock In
              </Button>
            ) : !data.today_attendance.clock_out ? (
              <Button onClick={handleClockOut} disabled={clockingOut} variant="secondary" className="gap-2">
                {clockingOut ? <div className="w-4 h-4 border-2 border-surface-400/30 border-t-surface-600 rounded-full animate-spin" /> : <Timer className="w-4 h-4" />}
                Clock Out
              </Button>
            ) : (
              <Badge variant="success" className="text-sm px-4 py-2">
                <CheckCircle2 className="w-4 h-4 mr-1" /> Day Complete
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Admin stats */}
      {isAdmin() && data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Employees" 
            value={data.total_employees || 0}
            icon={Users}
            color="from-primary-500 to-primary-700"
          />
          <StatCard 
            title="Present Today" 
            value={data.present_today || 0}
            icon={CheckCircle2}
            color="from-emerald-500 to-emerald-700"
            subtitle={`${data.attendance_percentage || 0}% attendance`}
          />
          <StatCard 
            title="Pending Leaves" 
            value={data.pending_leaves || 0}
            icon={CalendarDays}
            color="from-amber-500 to-orange-600"
          />
          <StatCard 
            title="New Joiners" 
            value={data.new_joiners_this_month || 0}
            icon={UserPlus}
            color="from-violet-500 to-purple-700"
            subtitle="This month"
          />
        </div>
      )}

      {/* Manager stats */}
      {isManager() && !isAdmin() && data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Team Size" 
            value={data.team_size || 0}
            icon={Users}
            color="from-primary-500 to-primary-700"
          />
          <StatCard 
            title="Present Today" 
            value={data.team_present_today || 0}
            icon={CheckCircle2}
            color="from-emerald-500 to-emerald-700"
          />
          <StatCard 
            title="Pending Approvals" 
            value={data.pending_approvals || 0}
            icon={AlertCircle}
            color="from-amber-500 to-orange-600"
          />
          <StatCard 
            title="Pending Leaves" 
            value={data.pending_leaves || 0}
            icon={CalendarDays}
            color="from-violet-500 to-purple-700"
          />
        </div>
      )}

      {/* Employee attendance widget + Leave balances */}
      {!isAdmin() && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Attendance Card */}
          <Card className="lg:col-span-1">
            <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Today's Attendance</h3>
            <div className="text-center py-4">
              <div className={clsx(
                'w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-3',
                data.today_attendance?.status === 'not_clocked_in' ? 'bg-surface-100 dark:bg-surface-700' :
                data.today_attendance?.clock_out ? 'bg-success-400/10' : 'bg-primary-400/10'
              )}>
                {data.today_attendance?.status === 'not_clocked_in' ? (
                  <Clock className="w-8 h-8 text-surface-400" />
                ) : data.today_attendance?.clock_out ? (
                  <CheckCircle2 className="w-8 h-8 text-success-500" />
                ) : (
                  <Timer className="w-8 h-8 text-primary-500 animate-pulse-soft" />
                )}
              </div>
              <p className="font-semibold text-surface-800 dark:text-surface-200">
                {data.today_attendance?.status === 'not_clocked_in' ? 'Not Clocked In' :
                 data.today_attendance?.clock_out ? 'Day Complete' : 'Working...'}
              </p>
              {data.today_attendance?.clock_in && (
                <p className="text-xs text-surface-500 mt-1">
                  In: {new Date(data.today_attendance.clock_in).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {data.today_attendance.clock_out && (
                    <> · Out: {new Date(data.today_attendance.clock_out).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</>
                  )}
                </p>
              )}
              {data.today_attendance?.total_hours && (
                <p className="text-lg font-bold text-primary-600 mt-2">
                  {data.today_attendance.total_hours}h worked
                </p>
              )}
            </div>
          </Card>

          {/* Leave balances */}
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider">Leave Balances</h3>
              <button onClick={() => navigate('/leaves')} className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {data.leave_balances?.slice(0, 6).map((lb) => (
                <div key={lb.id} className="p-3 rounded-xl bg-surface-50 dark:bg-surface-700/50">
                  <p className="text-xs text-surface-500 truncate">{lb.leave_type_name}</p>
                  <div className="flex items-end gap-1 mt-1">
                    <span className="text-xl font-bold text-surface-800 dark:text-white">{lb.remaining}</span>
                    <span className="text-xs text-surface-400 mb-0.5">/ {lb.total}</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-surface-200 dark:bg-surface-600 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary-500 rounded-full transition-all duration-500"
                      style={{ width: `${lb.total > 0 ? (lb.remaining / lb.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Bottom row: Announcements + Quick Actions + Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Announcements */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider flex items-center gap-2">
              <Megaphone className="w-4 h-4" /> Announcements
            </h3>
          </div>
          <div className="space-y-3">
            {(data?.announcements || []).length === 0 ? (
              <p className="text-sm text-surface-400 py-4 text-center">No announcements</p>
            ) : (
              data.announcements.map((a, idx) => (
                <div key={a.id || idx} className="p-4 rounded-xl bg-surface-50 dark:bg-surface-700/50 border border-surface-100 dark:border-surface-700">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {a.is_pinned && <span className="text-xs">📌</span>}
                        <h4 className="font-semibold text-surface-800 dark:text-surface-200 text-sm">{a.title}</h4>
                      </div>
                      <p className="text-xs text-surface-500 mt-1 line-clamp-2">{a.content}</p>
                    </div>
                    <Badge variant={a.priority === 'high' ? 'danger' : 'neutral'}>
                      {a.priority}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Upcoming Holidays */}
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4" /> Upcoming Holidays
          </h3>
          <div className="space-y-3">
            {(data?.upcoming_holidays || []).length === 0 ? (
              <p className="text-sm text-surface-400 py-4 text-center">No upcoming holidays</p>
            ) : (
              data.upcoming_holidays.map((h, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-50 dark:hover:bg-surface-700/50 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-primary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">{h.name}</p>
                    <p className="text-xs text-surface-500">
                      {new Date(h.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  {h.is_optional && <Badge variant="warning">Optional</Badge>}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Admin: Ticket stats */}
      {isAdmin() && data?.ticket_stats && (
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            <HelpCircle className="w-4 h-4" /> Helpdesk Overview
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Open', value: data.ticket_stats.open, color: 'text-blue-600' },
              { label: 'In Progress', value: data.ticket_stats.in_progress, color: 'text-amber-600' },
              { label: 'Resolved', value: data.ticket_stats.resolved, color: 'text-green-600' },
              { label: 'Closed', value: data.ticket_stats.closed, color: 'text-surface-500' },
            ].map((s) => (
              <div key={s.label} className="text-center p-3 rounded-lg bg-surface-50 dark:bg-surface-700/50">
                <p className={clsx('text-2xl font-bold', s.color)}>{s.value}</p>
                <p className="text-xs text-surface-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
