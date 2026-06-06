import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Mail, Phone, MapPin, Calendar, Building2, Briefcase, User, Shield } from 'lucide-react';
import { employeeAPI } from '../../api';
import { Card, Badge, Avatar, Button, PageLoader } from '../../components/ui';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

export default function EmployeeDetail() {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const navigate = useNavigate();
  const { isAdmin } = useAuthStore();

  useEffect(() => {
    fetchEmployee();
  }, [id]);

  const fetchEmployee = async () => {
    try {
      const { data } = await employeeAPI.get(id);
      setEmployee(data);
    } catch (err) {
      toast.error('Employee not found');
      navigate('/employees');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!employee) return null;

  const tabs = ['overview', 'personal', 'employment'];
  const statusColors = { active: 'success', on_notice: 'warning', terminated: 'danger', resigned: 'danger' };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button onClick={() => navigate('/employees')} className="flex items-center gap-2 text-sm text-surface-500 hover:text-surface-700 dark:hover:text-surface-300 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Directory
      </button>

      {/* Profile header */}
      <Card className="!p-0 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-primary-500 via-primary-600 to-accent-500 relative">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,...')] opacity-10"></div>
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12">
            <Avatar name={employee.full_name} size="xl" className="ring-4 ring-white dark:ring-surface-800 shadow-lg" />
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <h1 className="text-2xl font-bold text-surface-800 dark:text-white">{employee.full_name}</h1>
                <Badge variant={statusColors[employee.employment_status] || 'neutral'}>
                  {employee.employment_status?.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-surface-500 mt-1">
                {employee.designation_title || 'No Designation'} · {employee.department_name || 'No Department'}
              </p>
              <p className="text-xs text-surface-400 font-mono mt-1">{employee.employee_id}</p>
            </div>
            {isAdmin() && (
              <Button onClick={() => navigate(`/employees/${id}/edit`)} variant="outline" className="gap-2">
                <Edit className="w-4 h-4" /> Edit
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-100 dark:bg-surface-800 rounded-lg p-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all capitalize ${
              activeTab === tab
                ? 'bg-white dark:bg-surface-700 text-surface-800 dark:text-white shadow-sm'
                : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <User className="w-4 h-4" /> Contact Info
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-surface-400" />
                <span className="text-sm">{employee.email}</span>
              </div>
              {employee.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-surface-400" />
                  <span className="text-sm">{employee.phone}</span>
                </div>
              )}
              {employee.city && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-surface-400" />
                  <span className="text-sm">
                    {[employee.city, employee.state, employee.country].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Employment Info
            </h3>
            <div className="space-y-3">
              <InfoRow label="Department" value={employee.department_name} />
              <InfoRow label="Designation" value={employee.designation_title} />
              <InfoRow label="Reports to" value={employee.reporting_manager_name} />
              <InfoRow label="Type" value={employee.employment_type?.replace('_', ' ')} />
              <InfoRow label="Joined" value={new Date(employee.date_of_joining).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'personal' && (
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Personal Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoRow label="Date of Birth" value={employee.date_of_birth ? new Date(employee.date_of_birth).toLocaleDateString('en-IN') : '—'} />
            <InfoRow label="Gender" value={employee.gender || '—'} />
            <InfoRow label="Blood Group" value={employee.blood_group || '—'} />
            <InfoRow label="Marital Status" value={employee.marital_status || '—'} />
          </div>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4 mt-6">Address</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoRow label="Address Line 1" value={employee.address_line1 || '—'} />
            <InfoRow label="Address Line 2" value={employee.address_line2 || '—'} />
            <InfoRow label="City" value={employee.city || '—'} />
            <InfoRow label="State" value={employee.state || '—'} />
            <InfoRow label="Country" value={employee.country || '—'} />
            <InfoRow label="ZIP Code" value={employee.zip_code || '—'} />
          </div>
        </Card>
      )}

      {activeTab === 'employment' && (
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Employment Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoRow label="Employee ID" value={employee.employee_id} />
            <InfoRow label="Employment Type" value={employee.employment_type?.replace('_', ' ')} />
            <InfoRow label="Employment Status" value={employee.employment_status?.replace('_', ' ')} />
            <InfoRow label="Date of Joining" value={new Date(employee.date_of_joining).toLocaleDateString('en-IN')} />
            <InfoRow label="Department" value={employee.department_name || '—'} />
            <InfoRow label="Designation" value={employee.designation_title || '—'} />
            <InfoRow label="Reporting Manager" value={employee.reporting_manager_name || '—'} />
          </div>
        </Card>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-surface-400">{label}</span>
      <span className="text-sm font-medium text-surface-800 dark:text-surface-200 capitalize mt-0.5">{value || '—'}</span>
    </div>
  );
}
