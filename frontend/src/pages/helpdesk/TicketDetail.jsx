import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, User, Calendar, Tag, AlertTriangle, ShieldAlert, CheckCircle } from 'lucide-react';
import { helpdeskAPI, employeeAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Badge, Loader, Select, Textarea } from '../../components/ui';
import toast from 'react-hot-toast';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuthStore();
  
  // Data States
  const [ticket, setTicket] = useState(null);
  const [employees, setEmployees] = useState([]);
  
  // Loading States
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Form States
  const [newComment, setNewComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const fetchTicket = async () => {
    try {
      const { data } = await helpdeskAPI.getTicket(id);
      setTicket(data);
    } catch (err) {
      toast.error('Failed to load ticket details');
      navigate('/helpdesk');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    if (!isAdmin()) return;
    try {
      const { data } = await employeeAPI.list({ limit: 1000 });
      setEmployees(data.items || data || []);
    } catch (err) {
      console.error('Failed to fetch employees for assignment', err);
    }
  };

  useEffect(() => {
    fetchTicket();
    fetchEmployees();
  }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setCommenting(true);
    try {
      const { data } = await helpdeskAPI.addComment(id, {
        comment: newComment,
        is_internal: isInternal,
      });
      toast.success('Comment added successfully');
      setNewComment('');
      setIsInternal(false);
      
      // Update local state with the new comment
      setTicket((prev) => ({
        ...prev,
        comments: [...prev.comments, data],
      }));
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setCommenting(false);
    }
  };

  const handleUpdateStatus = async (status) => {
    setUpdating(true);
    try {
      await helpdeskAPI.updateTicket(id, { status });
      toast.success(`Ticket status updated to ${status}`);
      fetchTicket();
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateAssignee = async (assigneeId) => {
    setUpdating(true);
    try {
      await helpdeskAPI.updateTicket(id, { assigned_to: assigneeId ? parseInt(assigneeId) : null });
      toast.success('Ticket assignee updated');
      fetchTicket();
    } catch (err) {
      toast.error('Failed to update assignee');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      open: 'info',
      in_progress: 'warning',
      resolved: 'success',
      closed: 'neutral',
    };
    return <Badge variant={variants[status] || 'neutral'}>{status.replace('_', ' ')}</Badge>;
  };

  const getPriorityBadge = (prio) => {
    const variants = {
      low: 'neutral',
      medium: 'warning',
      high: 'danger',
    };
    return <Badge variant={variants[prio] || 'neutral'}>{prio}</Badge>;
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) return <Loader className="py-20" />;
  if (!ticket) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back Header */}
      <div className="flex items-center gap-3">
        <button 
          onClick={() => navigate('/helpdesk')}
          className="p-2 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 hover:bg-surface-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-surface-500" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-primary-500">TICKET #{ticket.id}</span>
            {getStatusBadge(ticket.status)}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-900 dark:text-white mt-1">
            {ticket.subject}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Conversation */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Description */}
          <Card className="border border-surface-100 dark:border-surface-800 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="avatar w-8 h-8">
                  {ticket.employee_name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-semibold text-surface-800 dark:text-white">{ticket.employee_name}</div>
                  <div className="text-[10px] text-surface-400">Raised ticket</div>
                </div>
              </div>
              <div className="text-xs text-surface-400">{formatDate(ticket.created_at)}</div>
            </div>
            <p className="text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </p>
          </Card>

          {/* Comments / Thread */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-surface-800 dark:text-white">Replies & Activity</h3>
            
            {ticket.comments.length === 0 ? (
              <div className="text-center py-6 text-sm text-surface-500 italic">No replies yet.</div>
            ) : (
              <div className="space-y-4">
                {ticket.comments.map((comment) => (
                  <div 
                    key={comment.id} 
                    className={`p-4 border rounded-xl space-y-2 ${
                      comment.is_internal 
                        ? 'border-amber-200 bg-amber-500/5' 
                        : 'border-surface-150 dark:border-surface-800 bg-white dark:bg-surface-950'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-surface-50 dark:border-surface-800 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="avatar w-7 h-7 text-xs bg-primary-100 text-primary-700">
                          {comment.user_name?.[0]?.toUpperCase()}
                        </div>
                        <div className="text-xs font-semibold text-surface-800 dark:text-white">
                          {comment.user_name}
                          {comment.is_internal && (
                            <span className="ml-1.5 text-[9px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded uppercase">
                              Internal
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[10px] text-surface-400">{formatDate(comment.created_at)}</div>
                    </div>
                    <p className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-wrap">
                      {comment.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reply Form */}
          {ticket.status !== 'closed' && (
            <Card className="border border-surface-100 dark:border-surface-800">
              <form onSubmit={handleAddComment} className="space-y-4">
                <Textarea
                  placeholder="Type your response here..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  required
                />
                
                <div className="flex items-center justify-between">
                  {isAdmin() ? (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={isInternal} 
                        onChange={(e) => setIsInternal(e.target.checked)} 
                        className="rounded border-surface-300 text-amber-600 focus:ring-amber-500"
                      />
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                        <ShieldAlert className="w-4 h-4" /> Internal note (HR/Admin only)
                      </span>
                    </label>
                  ) : <div />}

                  <Button type="submit" disabled={commenting} className="flex items-center gap-1.5">
                    <Send className="w-4 h-4" />
                    {commenting ? 'Sending...' : 'Reply'}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>

        {/* Sidebar Metadata & Admin Actions */}
        <div className="space-y-6">
          <Card className="border border-surface-100 dark:border-surface-800 space-y-4">
            <h3 className="text-base font-semibold text-surface-800 dark:text-white">Ticket Metadata</h3>
            
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-2.5">
                <span className="text-surface-400 flex items-center gap-1.5"><Tag className="w-4 h-4" /> Category</span>
                <span className="font-semibold text-surface-800 dark:text-white">{ticket.category_name || '--'}</span>
              </div>
              <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-2.5">
                <span className="text-surface-400 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Priority</span>
                {getPriorityBadge(ticket.priority)}
              </div>
              <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-2.5">
                <span className="text-surface-400 flex items-center gap-1.5"><Calendar className="w-4 h-4" /> Raised Date</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">{formatDate(ticket.created_at)}</span>
              </div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-surface-400 flex items-center gap-1.5"><User className="w-4 h-4" /> Assigned To</span>
                <span className="font-semibold text-surface-800 dark:text-white">{ticket.assignee_name || 'Unassigned'}</span>
              </div>
            </div>
          </Card>

          {/* Admin Tools */}
          {isAdmin() && (
            <Card className="border border-amber-100 dark:border-amber-900/50 bg-amber-500/[0.02] space-y-4">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 border-b border-amber-100 dark:border-amber-900/50 pb-2">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="font-bold text-sm uppercase tracking-wider">Admin Controls</h3>
              </div>

              <div className="space-y-4">
                <Select
                  label="Update Status"
                  value={ticket.status}
                  onChange={(e) => handleUpdateStatus(e.target.value)}
                  disabled={updating}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </Select>

                <Select
                  label="Assign Ticket"
                  value={ticket.assigned_to || ''}
                  onChange={(e) => handleUpdateAssignee(e.target.value)}
                  disabled={updating}
                >
                  <option value="">Unassign</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} ({emp.employee_id})
                    </option>
                  ))}
                </Select>
              </div>
            </Card>
          )}

          {/* User Close Ticket option */}
          {!isAdmin() && ticket.status !== 'closed' && ticket.status !== 'resolved' && (
            <Button 
              variant="outline" 
              className="w-full flex items-center justify-center gap-2 border-surface-200 dark:border-surface-800 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-colors"
              onClick={() => handleUpdateStatus('closed')}
            >
              <CheckCircle className="w-4 h-4" /> Close Ticket
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
