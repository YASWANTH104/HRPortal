import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Grid3X3, List, ChevronDown } from 'lucide-react';
import { employeeAPI } from '../../api';
import { Button, Card, Badge, Avatar, PageLoader, EmptyState, Input } from '../../components/ui';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });
  const { isAdmin } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchEmployees();
  }, [pagination.page]);

  const fetchEmployees = async () => {
    try {
      const { data } = await employeeAPI.list({ page: pagination.page, per_page: 20, search: search || undefined });
      setEmployees(data.items || []);
      setPagination(prev => ({ ...prev, total: data.total, total_pages: data.total_pages }));
    } catch (err) {
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchEmployees();
  };

  const statusColors = {
    active: 'success',
    on_notice: 'warning',
    terminated: 'danger',
    resigned: 'danger',
    on_leave: 'primary',
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-800 dark:text-white">Employee Directory</h1>
          <p className="text-surface-500 mt-1">{pagination.total} employees found</p>
        </div>
        {isAdmin() && (
          <Button onClick={() => navigate('/employees/new')} className="gap-2">
            <Plus className="w-4 h-4" /> Add Employee
          </Button>
        )}
      </div>

      {/* Search and Filters */}
      <Card className="!p-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or ID..."
              className="input pl-10"
              id="employee-search"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="secondary">Search</Button>
            <div className="flex border border-surface-200 dark:border-surface-700 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={clsx('p-2.5 transition-colors', viewMode === 'grid' ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/30' : 'text-surface-400 hover:bg-surface-50')}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={clsx('p-2.5 transition-colors', viewMode === 'list' ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/30' : 'text-surface-400 hover:bg-surface-50')}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </Card>

      {/* Employee Grid/List */}
      {employees.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No employees found"
          description="Try adjusting your search or filters"
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {employees.map((emp) => (
            <Card
              key={emp.id}
              className="cursor-pointer hover:border-primary-200 dark:hover:border-primary-800 group"
              onClick={() => navigate(`/employees/${emp.id}`)}
            >
              <div className="flex flex-col items-center text-center">
                <Avatar name={emp.full_name} size="lg" className="mb-3 group-hover:scale-105 transition-transform" />
                <h3 className="font-semibold text-surface-800 dark:text-white">{emp.full_name}</h3>
                <p className="text-xs text-surface-500 mt-0.5">{emp.designation_title || 'No Designation'}</p>
                <p className="text-xs text-primary-600 dark:text-primary-400 mt-0.5">{emp.department_name || 'No Department'}</p>
                <div className="flex items-center gap-2 mt-3">
                  <Badge variant={statusColors[emp.employment_status] || 'neutral'}>
                    {emp.employment_status?.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-[11px] text-surface-400 mt-2 font-mono">{emp.employee_id}</p>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="table-container bg-white dark:bg-surface-800">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>ID</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} className="cursor-pointer" onClick={() => navigate(`/employees/${emp.id}`)}>
                  <td>
                    <div className="flex items-center gap-3">
                      <Avatar name={emp.full_name} size="sm" />
                      <div>
                        <p className="font-medium text-surface-800 dark:text-white">{emp.full_name}</p>
                        <p className="text-xs text-surface-500">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-mono text-xs">{emp.employee_id}</td>
                  <td>{emp.department_name || '—'}</td>
                  <td>{emp.designation_title || '—'}</td>
                  <td>
                    <Badge variant={statusColors[emp.employment_status] || 'neutral'}>
                      {emp.employment_status?.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="text-xs">{new Date(emp.date_of_joining).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={pagination.page <= 1}
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
          >
            Previous
          </Button>
          <span className="text-sm text-surface-500 px-4">
            Page {pagination.page} of {pagination.total_pages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
