import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, Plus, Search, Filter, MessageSquare, User, Calendar, AlertCircle } from 'lucide-react';
import { helpdeskAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Badge, Modal, Input, Select, Textarea, Loader } from '../../components/ui';
import toast from 'react-hot-toast';

export default function TicketList() {
  const { user, isAdmin } = useAuthStore();
  const navigate = useNavigate();
  
  // Data States
  const [tickets, setTickets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  
  // Loading States
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters State
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Create Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await helpdeskAPI.listTickets(params);
      
      // Handle array or paginated object response
      if (Array.isArray(data)) {
        setTickets(data);
        setTotalCount(data.length);
      } else {
        setTickets(data.items || []);
        setTotalCount(data.total || 0);
      }
    } catch (err) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await helpdeskAPI.getCategories();
      setCategories(data);
      if (data.length > 0) {
        setCategoryId(data[0].id.toString());
      }
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchCategories();
  }, [statusFilter]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || description.length < 10) {
      return toast.error('Subject and Description (min 10 chars) are required');
    }

    setSubmitting(true);
    try {
      await helpdeskAPI.createTicket({
        category_id: categoryId ? parseInt(categoryId) : null,
        subject,
        description,
        priority,
      });
      toast.success('Ticket submitted successfully');
      setIsOpen(false);
      setSubject('');
      setDescription('');
      setPriority('medium');
      fetchTickets();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to submit ticket');
    } finally {
      setSubmitting(false);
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
    return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const filteredTickets = tickets.filter((ticket) => 
    ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ticket.employee_name && ticket.employee_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">Helpdesk</h1>
          <p className="text-surface-500 dark:text-surface-400">
            {isAdmin() 
              ? 'Manage and resolve support tickets raised by employees.' 
              : 'Create support tickets and check their resolution status.'}
          </p>
        </div>
        <Button onClick={() => setIsOpen(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Raise Ticket
        </Button>
      </div>

      {/* Filters & Search */}
      <Card className="border border-surface-100 dark:border-surface-800 p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              placeholder="Search by ticket subject or employee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div className="flex items-center gap-2 min-w-[200px]">
            <Filter className="w-4 h-4 text-surface-400" />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Ticket List */}
      <Card className="border border-surface-100 dark:border-surface-800">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-surface-800 dark:text-white font-medium">
            Support Tickets ({filteredTickets.length})
          </h3>
        </div>

        {loading ? (
          <Loader className="py-20" />
        ) : filteredTickets.length === 0 ? (
          <div className="text-center py-12 text-surface-500">No support tickets found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  {isAdmin() && <th>Raised By</th>}
                  <th>Assignee</th>
                  <th>Created Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr 
                    key={ticket.id} 
                    onClick={() => navigate(`/helpdesk/${ticket.id}`)}
                    className="hover:bg-surface-50 dark:hover:bg-surface-900 cursor-pointer transition-colors"
                  >
                    <td className="font-semibold text-primary-600">#{ticket.id}</td>
                    <td className="font-medium text-surface-900 dark:text-white max-w-xs truncate">
                      {ticket.subject}
                    </td>
                    <td>{ticket.category_name || '--'}</td>
                    <td>{getPriorityBadge(ticket.priority)}</td>
                    <td>{getStatusBadge(ticket.status)}</td>
                    {isAdmin() && <td>{ticket.employee_name}</td>}
                    <td>
                      <span className="flex items-center gap-1 text-sm text-surface-700 dark:text-surface-300">
                        <User className="w-3.5 h-3.5 text-surface-400" />
                        {ticket.assignee_name || 'Unassigned'}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1.5 text-sm text-surface-500">
                        <Calendar className="w-3.5 h-3.5 text-surface-400" />
                        {formatDate(ticket.created_at)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Raise Ticket Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Raise Support Ticket"
        size="md"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </Select>

          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            required
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>

          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief title of the issue"
            required
          />

          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain the issue in detail (minimum 10 characters)..."
            required
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100 dark:border-surface-800">
            <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Raise Ticket'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
