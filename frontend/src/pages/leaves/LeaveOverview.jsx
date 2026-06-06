import { useState, useEffect } from 'react';
import { Calendar, Check, X, FileText, Send, CalendarDays, Plus, AlertCircle, Info, RefreshCw } from 'lucide-react';
import { leaveAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Badge, Loader, Modal, Select, Input, Textarea } from '../../components/ui';
import toast from 'react-hot-toast';

export default function LeaveOverview() {
  const { user, isManager } = useAuthStore();
  const [activeTab, setActiveTab] = useState('my-leaves');
  
  // Data States
  const [balances, setBalances] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [teamCalendar, setTeamCalendar] = useState([]);
  
  // Loading States
  const [loadingBalances, setLoadingBalances] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingApprovals, setLoadingApprovals] = useState(false);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Apply Leave Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  // Reject Modal State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchBalancesAndTypes = async () => {
    setLoadingBalances(true);
    try {
      const balanceRes = await leaveAPI.getBalance();
      const typeRes = await leaveAPI.getTypes();
      setBalances(balanceRes.data);
      setLeaveTypes(typeRes.data);
      if (typeRes.data.length > 0) {
        setLeaveTypeId(typeRes.data[0].id.toString());
      }
    } catch (err) {
      toast.error('Failed to load leave balances');
    } finally {
      setLoadingBalances(false);
    }
  };

  const fetchMyRequests = async () => {
    setLoadingHistory(true);
    try {
      const { data } = await leaveAPI.getMy();
      setMyRequests(data);
    } catch (err) {
      toast.error('Failed to load leave history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchPendingApprovals = async () => {
    if (!isManager()) return;
    setLoadingApprovals(true);
    try {
      const { data } = await leaveAPI.getApprovals();
      setPendingApprovals(data);
    } catch (err) {
      toast.error('Failed to load pending approvals');
    } finally {
      setLoadingApprovals(false);
    }
  };

  const fetchTeamCalendar = async () => {
    if (!isManager()) return;
    setLoadingCalendar(true);
    try {
      const { data } = await leaveAPI.getTeamCalendar();
      setTeamCalendar(data);
    } catch (err) {
      toast.error('Failed to load team calendar');
    } finally {
      setLoadingCalendar(false);
    }
  };

  useEffect(() => {
    fetchBalancesAndTypes();
    fetchMyRequests();
  }, []);

  useEffect(() => {
    if (activeTab === 'approvals') {
      fetchPendingApprovals();
    } else if (activeTab === 'calendar') {
      fetchTeamCalendar();
    }
  }, [activeTab]);

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!leaveTypeId || !startDate || !endDate) {
      return toast.error('Please fill in all fields');
    }
    
    if (new Date(startDate) > new Date(endDate)) {
      return toast.error('Start date cannot be after end date');
    }

    setSubmitting(true);
    try {
      await leaveAPI.apply({
        leave_type_id: parseInt(leaveTypeId),
        start_date: startDate,
        end_date: endDate,
        reason,
      });
      toast.success('Leave applied successfully!');
      setIsApplyModalOpen(false);
      // Reset form
      setStartDate('');
      setEndDate('');
      setReason('');
      // Refresh list & balance
      fetchBalancesAndTypes();
      fetchMyRequests();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to apply leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (id) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;
    try {
      await leaveAPI.cancel(id);
      toast.success('Leave request cancelled');
      fetchBalancesAndTypes();
      fetchMyRequests();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to cancel leave');
    }
  };

  const handleApprove = async (id) => {
    try {
      await leaveAPI.approve(id);
      toast.success('Leave request approved');
      fetchPendingApprovals();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to approve leave');
    }
  };

  const handleOpenRejectModal = (id) => {
    setSelectedRequestId(id);
    setRejectionReason('');
    setIsRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      return toast.error('Please provide a reason for rejection');
    }
    try {
      await leaveAPI.reject(selectedRequestId, { rejection_reason: rejectionReason });
      toast.success('Leave request rejected');
      setIsRejectModalOpen(false);
      fetchPendingApprovals();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to reject leave');
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending: 'warning',
      approved: 'success',
      rejected: 'danger',
      cancelled: 'neutral',
    };
    return <Badge variant={variants[status] || 'neutral'}>{status.toUpperCase()}</Badge>;
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">Leaves</h1>
          <p className="text-surface-500 dark:text-surface-400">Apply for leaves, track approvals, and view leaves history.</p>
        </div>
        <Button onClick={() => setIsApplyModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Apply Leave
        </Button>
      </div>

      {/* Leave Balance Cards */}
      {loadingBalances ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse flex items-center justify-between p-6">
              <div className="space-y-2 w-1/2">
                <div className="h-4 bg-surface-200 dark:bg-surface-800 rounded w-3/4"></div>
                <div className="h-8 bg-surface-200 dark:bg-surface-800 rounded w-1/2"></div>
              </div>
              <div className="h-12 w-12 bg-surface-200 dark:bg-surface-800 rounded-full"></div>
            </Card>
          ))}
        </div>
      ) : balances.length === 0 ? (
        <Card className="p-6 text-center text-surface-500">No leave balances found.</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {balances.map((bal) => (
            <Card key={bal.id} className="relative overflow-hidden border border-surface-100 dark:border-surface-800 group hover:shadow-lg transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/5 rounded-full translate-x-6 -translate-y-6 group-hover:scale-125 transition-transform duration-300"></div>
              <div className="relative z-10">
                <div className="text-sm font-semibold text-surface-500 truncate">{bal.leave_type_name}</div>
                <div className="text-3xl font-bold text-surface-900 dark:text-white mt-2">
                  {bal.remaining} <span className="text-xs font-normal text-surface-400">days left</span>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs border-t border-surface-100 dark:border-surface-800 pt-3">
                  <div>
                    <span className="text-surface-400">Total:</span>{' '}
                    <span className="font-semibold text-surface-700 dark:text-surface-300">{bal.total}</span>
                  </div>
                  <div>
                    <span className="text-surface-400">Used:</span>{' '}
                    <span className="font-semibold text-surface-700 dark:text-surface-300">{bal.used}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-surface-200 dark:border-surface-800">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('my-leaves')}
            className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'my-leaves'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-surface-500 hover:text-surface-700'
            }`}
          >
            My Leaves History
          </button>
          {isManager() && (
            <>
              <button
                onClick={() => setActiveTab('approvals')}
                className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
                  activeTab === 'approvals'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-surface-500 hover:text-surface-700'
                }`}
              >
                Pending Approvals
              </button>
              <button
                onClick={() => setActiveTab('calendar')}
                className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
                  activeTab === 'calendar'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-surface-500 hover:text-surface-700'
                }`}
              >
                Team Leave Calendar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tab contents */}
      {activeTab === 'my-leaves' && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white font-medium">My Leave Requests</h3>
            <button 
              onClick={fetchMyRequests}
              className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loadingHistory ? (
            <Loader className="py-20" />
          ) : myRequests.length === 0 ? (
            <div className="text-center py-12 text-surface-500">You haven't requested any leaves yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Leave Type</th>
                    <th>Duration</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th>Reason</th>
                    <th>Approver Details</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="font-medium">{req.leave_type_name}</td>
                      <td>
                        <span className="flex items-center gap-1.5 text-sm">
                          <Calendar className="w-3.5 h-3.5 text-surface-400" />
                          {formatDate(req.start_date)} - {formatDate(req.end_date)}
                        </span>
                      </td>
                      <td>{req.days} days</td>
                      <td>{getStatusBadge(req.status)}</td>
                      <td className="max-w-xs truncate text-xs text-surface-500" title={req.reason}>
                        {req.reason || '--'}
                      </td>
                      <td>
                        {req.status === 'approved' && (
                          <div className="text-xs text-surface-500">
                            Approved by <span className="font-semibold">{req.approver_name}</span>
                          </div>
                        )}
                        {req.status === 'rejected' && (
                          <div className="text-xs text-surface-500">
                            Rejected by <span className="font-semibold">{req.approver_name}</span>: <br />
                            <span className="text-red-500">{req.rejection_reason}</span>
                          </div>
                        )}
                        {req.status === 'pending' && <span className="text-xs text-surface-400">Waiting for approval</span>}
                      </td>
                      <td>
                        {req.status === 'pending' && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleCancelLeave(req.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'approvals' && isManager() && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white">Pending Team Approvals</h3>
            <button 
              onClick={fetchPendingApprovals}
              className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loadingApprovals ? (
            <Loader className="py-20" />
          ) : pendingApprovals.length === 0 ? (
            <div className="text-center py-12 text-surface-500">No pending leave requests to approve.</div>
          ) : (
            <div className="space-y-4">
              {pendingApprovals.map((req) => (
                <div key={req.id} className="p-5 border border-surface-150 dark:border-surface-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-50/50 dark:bg-surface-900/50">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-surface-900 dark:text-white">{req.employee_name}</span>
                      <Badge variant="info">{req.leave_type_name}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-surface-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4 text-surface-400" />
                        {formatDate(req.start_date)} to {formatDate(req.end_date)}
                      </span>
                      <span className="font-semibold text-primary-500">({req.days} days)</span>
                    </div>
                    {req.reason && (
                      <p className="text-xs text-surface-600 dark:text-surface-400 bg-white dark:bg-surface-950 p-2.5 rounded border border-surface-100 dark:border-surface-800 max-w-xl italic">
                        "{req.reason}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      onClick={() => handleOpenRejectModal(req.id)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" /> Reject
                    </Button>
                    <Button 
                      onClick={() => handleApprove(req.id)}
                      className="flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'calendar' && isManager() && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white font-medium">Team Leave Calendar</h3>
            <button 
              onClick={fetchTeamCalendar}
              className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loadingCalendar ? (
            <Loader className="py-20" />
          ) : teamCalendar.length === 0 ? (
            <div className="text-center py-12 text-surface-500">No team leave entries for this month.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Team Member</th>
                    <th>Leave Type</th>
                    <th>From Date</th>
                    <th>To Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {teamCalendar.map((entry, index) => (
                    <tr key={index}>
                      <td className="font-semibold text-surface-800 dark:text-white">{entry.employee_name}</td>
                      <td><Badge variant="neutral">{entry.leave_type}</Badge></td>
                      <td>{formatDate(entry.start_date)}</td>
                      <td>{formatDate(entry.end_date)}</td>
                      <td>{getStatusBadge(entry.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Apply Leave Modal */}
      <Modal 
        isOpen={isApplyModalOpen} 
        onClose={() => setIsApplyModalOpen(false)} 
        title="Apply for Leave"
        size="md"
      >
        <form onSubmit={handleApplyLeave} className="space-y-4">
          <Select
            label="Leave Type"
            value={leaveTypeId}
            onChange={(e) => setLeaveTypeId(e.target.value)}
            required
          >
            {leaveTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} ({type.default_balance} days default)
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Input
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>

          <Textarea
            label="Reason for Leave"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please mention brief details (e.g. medical, personal travel...)"
            required
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100 dark:border-surface-800">
            <Button type="button" variant="ghost" onClick={() => setIsApplyModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reject Leave Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Leave Request"
        size="md"
      >
        <div className="space-y-4">
          <Textarea
            label="Reason for Rejection"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Provide feedback on why this leave request is being rejected."
            required
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100 dark:border-surface-800">
            <Button type="button" variant="ghost" onClick={() => setIsRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleReject}>
              Reject Request
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
