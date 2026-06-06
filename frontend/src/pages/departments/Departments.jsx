import { useState, useEffect } from 'react';
import { Building2, Plus, Edit, Trash2, Shield, User, Award, RefreshCw } from 'lucide-react';
import { departmentAPI, designationAPI, employeeAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Modal, Input, Select, Textarea, Loader, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export default function Departments() {
  const { isAdmin } = useAuthStore();
  const [activeTab, setActiveTab] = useState('departments');
  
  // Data States
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [employees, setEmployees] = useState([]);
  
  // Loading States
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [loadingDesigs, setLoadingDesigs] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Modals States
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isDesigModalOpen, setIsDesigModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [editingDesig, setEditingDesig] = useState(null);

  // Form States (Dept)
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptHeadId, setDeptHeadId] = useState('');
  const [deptParentId, setDeptParentId] = useState('');

  // Form States (Desig)
  const [desigTitle, setDesigTitle] = useState('');
  const [desigLevel, setDesigLevel] = useState(1);
  const [desigDeptId, setDesigDeptId] = useState('');

  const fetchDepartments = async () => {
    setLoadingDepts(true);
    try {
      const { data } = await departmentAPI.list();
      setDepartments(data);
    } catch (err) {
      toast.error('Failed to load departments');
    } finally {
      setLoadingDepts(false);
    }
  };

  const fetchDesignations = async () => {
    setLoadingDesigs(true);
    try {
      const { data } = await designationAPI.list();
      setDesignations(data);
    } catch (err) {
      toast.error('Failed to load designations');
    } finally {
      setLoadingDesigs(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const { data } = await employeeAPI.list({ limit: 1000 });
      setEmployees(data.items || data || []);
    } catch (err) {
      console.error('Failed to load employees for dropdowns', err);
    }
  };

  useEffect(() => {
    fetchDepartments();
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (activeTab === 'designations') {
      fetchDesignations();
    }
  }, [activeTab]);

  const handleOpenDeptModal = (dept = null) => {
    if (dept) {
      setEditingDept(dept);
      setDeptName(dept.name);
      setDeptDesc(dept.description || '');
      setDeptHeadId(dept.head_id ? dept.head_id.toString() : '');
      setDeptParentId(dept.parent_id ? dept.parent_id.toString() : '');
    } else {
      setEditingDept(null);
      setDeptName('');
      setDeptDesc('');
      setDeptHeadId('');
      setDeptParentId('');
    }
    setIsDeptModalOpen(true);
  };

  const handleOpenDesigModal = (desig = null) => {
    if (desig) {
      setEditingDesig(desig);
      setDesigTitle(desig.title);
      setDesigLevel(desig.level);
      setDesigDeptId(desig.department_id ? desig.department_id.toString() : '');
    } else {
      setEditingDesig(null);
      setDesigTitle('');
      setDesigLevel(1);
      setDesigDeptId(departments[0]?.id?.toString() || '');
    }
    setIsDesigModalOpen(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!deptName.trim()) return toast.error('Department name is required');
    
    setSubmitting(true);
    const payload = {
      name: deptName,
      description: deptDesc || null,
      head_id: deptHeadId ? parseInt(deptHeadId) : null,
      parent_id: deptParentId ? parseInt(deptParentId) : null,
    };

    try {
      if (editingDept) {
        await departmentAPI.update(editingDept.id, payload);
        toast.success('Department updated successfully');
      } else {
        await departmentAPI.create(payload);
        toast.success('Department created successfully');
      }
      setIsDeptModalOpen(false);
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save department');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDesig = async (e) => {
    e.preventDefault();
    if (!desigTitle.trim()) return toast.error('Designation title is required');

    setSubmitting(true);
    const payload = {
      title: desigTitle,
      level: parseInt(desigLevel),
      department_id: desigDeptId ? parseInt(desigDeptId) : null,
    };

    try {
      if (editingDesig) {
        await designationAPI.update(editingDesig.id, payload);
        toast.success('Designation updated successfully');
      } else {
        await designationAPI.create(payload);
        toast.success('Designation created successfully');
      }
      setIsDesigModalOpen(false);
      fetchDesignations();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save designation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDept = async (id) => {
    if (!confirm('Are you sure you want to delete this department? Employees linked to it might need reassignment.')) return;
    try {
      await departmentAPI.delete(id);
      toast.success('Department deleted successfully');
      fetchDepartments();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete department');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">Organization Structure</h1>
          <p className="text-surface-500 dark:text-surface-400">Manage your company's departments, hierarchy, and job levels/designations.</p>
        </div>
        {isAdmin() && (
          <div>
            {activeTab === 'departments' ? (
              <Button onClick={() => handleOpenDeptModal(null)} className="flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add Department
              </Button>
            ) : (
              <Button onClick={() => handleOpenDesigModal(null)} className="flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add Designation
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-surface-200 dark:border-surface-800">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('departments')}
            className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'departments'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-surface-500 hover:text-surface-700'
            }`}
          >
            Departments
          </button>
          <button
            onClick={() => setActiveTab('designations')}
            className={`pb-4 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'designations'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-surface-500 hover:text-surface-700'
            }`}
          >
            Designations
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          {loadingDepts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse space-y-3">
                  <div className="h-5 bg-surface-200 dark:bg-surface-800 rounded w-1/2"></div>
                  <div className="h-4 bg-surface-200 dark:bg-surface-800 rounded w-3/4"></div>
                  <div className="h-4 bg-surface-200 dark:bg-surface-800 rounded w-1/3"></div>
                </Card>
              ))}
            </div>
          ) : departments.length === 0 ? (
            <Card className="p-8 text-center text-surface-500">No departments configured yet.</Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
              {departments.map((dept) => (
                <Card key={dept.id} className="relative overflow-hidden border border-surface-100 dark:border-surface-800 flex flex-col justify-between group hover:shadow-md transition-all duration-300">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-primary-500/5 rounded-full translate-x-6 -translate-y-6 group-hover:scale-125 transition-transform duration-300"></div>
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-primary-500 flex-shrink-0" />
                        <h3 className="font-semibold text-surface-900 dark:text-white text-lg">{dept.name}</h3>
                      </div>
                      {isAdmin() && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleOpenDeptModal(dept)}
                            className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 hover:text-primary-500"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDept(dept.id)}
                            className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 hover:text-red-500"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-surface-500 mt-2 line-clamp-2 min-h-[40px] leading-relaxed">
                      {dept.description || 'No description provided.'}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-surface-100 dark:border-surface-800 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-surface-400 flex items-center gap-1"><User className="w-3.5 h-3.5" /> Dept Head:</span>
                        <span className="font-medium text-surface-700 dark:text-surface-300">
                          {dept.head_name || 'Not Assigned'}
                        </span>
                      </div>
                      {dept.parent_name && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-surface-400 flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> Parent Dept:</span>
                          <span className="font-medium text-surface-700 dark:text-surface-300">{dept.parent_name}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex justify-between items-center bg-surface-50 dark:bg-surface-900/50 -mx-5 -mb-5 px-5 py-3 rounded-b-xl border-t border-surface-100 dark:border-surface-800">
                    <span className="text-xs text-surface-400 font-medium">Headcount</span>
                    <Badge variant="info">{dept.employee_count} employees</Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'designations' && (
        <Card className="border border-surface-100 dark:border-surface-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-surface-800 dark:text-white">Role Designations</h3>
            <button 
              onClick={fetchDesignations}
              className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loadingDesigs ? (
            <Loader className="py-20" />
          ) : designations.length === 0 ? (
            <div className="text-center py-12 text-surface-500">No designations configured yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Department</th>
                    <th>Level</th>
                    {isAdmin() && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {designations.map((desig) => (
                    <tr key={desig.id}>
                      <td className="font-semibold text-surface-800 dark:text-white">{desig.title}</td>
                      <td>
                        <span className="flex items-center gap-1 text-sm text-surface-700 dark:text-surface-300">
                          <Building2 className="w-4 h-4 text-surface-400" />
                          {desig.department_name || '--'}
                        </span>
                      </td>
                      <td>
                        <Badge variant="neutral">Level {desig.level}</Badge>
                      </td>
                      {isAdmin() && (
                        <td>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleOpenDesigModal(desig)}
                            >
                              <Edit className="w-4 h-4 text-surface-500" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Department Modal */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSaveDept} className="space-y-4">
          <Input
            label="Department Name"
            value={deptName}
            onChange={(e) => setDeptName(e.target.value)}
            placeholder="e.g. Engineering, Human Resources"
            required
          />

          <Textarea
            label="Description"
            value={deptDesc}
            onChange={(e) => setDeptDesc(e.target.value)}
            placeholder="Brief overview of department's purpose..."
          />

          <Select
            label="Department Head"
            value={deptHeadId}
            onChange={(e) => setDeptHeadId(e.target.value)}
          >
            <option value="">Select Employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name} ({emp.employee_id})
              </option>
            ))}
          </Select>

          <Select
            label="Parent Department (Optional)"
            value={deptParentId}
            onChange={(e) => setDeptParentId(e.target.value)}
          >
            <option value="">None (Top Level)</option>
            {departments
              .filter((d) => !editingDept || d.id !== editingDept.id)
              .map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
          </Select>

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100 dark:border-surface-800">
            <Button type="button" variant="ghost" onClick={() => setIsDeptModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Department'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Designation Modal */}
      <Modal
        isOpen={isDesigModalOpen}
        onClose={() => setIsDesigModalOpen(false)}
        title={editingDesig ? 'Edit Designation' : 'Create Designation'}
      >
        <form onSubmit={handleSaveDesig} className="space-y-4">
          <Input
            label="Designation Title"
            value={desigTitle}
            onChange={(e) => setDesigTitle(e.target.value)}
            placeholder="e.g. Software Engineer, HR Manager"
            required
          />

          <Input
            type="number"
            label="Job Level / Band (1-10)"
            value={desigLevel}
            onChange={(e) => setDesigLevel(e.target.value)}
            min="1"
            max="20"
            required
          />

          <Select
            label="Department"
            value={desigDeptId}
            onChange={(e) => setDesigDeptId(e.target.value)}
            required
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-100 dark:border-surface-800">
            <Button type="button" variant="ghost" onClick={() => setIsDesigModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Designation'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
