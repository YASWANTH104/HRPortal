import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { employeeAPI, departmentAPI, designationAPI } from '../../api';
import { Card, Button, Input, Select } from '../../components/ui';
import toast from 'react-hot-toast';

export default function EmployeeForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    date_of_birth: '', gender: '', blood_group: '', marital_status: '',
    department_id: '', designation_id: '', reporting_manager_id: '',
    date_of_joining: new Date().toISOString().split('T')[0],
    employment_type: 'full_time',
    address_line1: '', address_line2: '', city: '', state: '', country: 'India', zip_code: '',
    password: 'Welcome@123',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deptRes, desigRes] = await Promise.all([
        departmentAPI.list(),
        designationAPI.list(),
      ]);
      setDepartments(deptRes.data || []);
      setDesignations(desigRes.data || []);

      if (isEdit) {
        const { data } = await employeeAPI.get(id);
        setForm({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          email: data.email || '',
          phone: data.phone || '',
          date_of_birth: data.date_of_birth || '',
          gender: data.gender || '',
          blood_group: data.blood_group || '',
          marital_status: data.marital_status || '',
          department_id: data.department_id || '',
          designation_id: data.designation_id || '',
          reporting_manager_id: data.reporting_manager_id || '',
          date_of_joining: data.date_of_joining || '',
          employment_type: data.employment_type || 'full_time',
          address_line1: data.address_line1 || '',
          address_line2: data.address_line2 || '',
          city: data.city || '',
          state: data.state || '',
          country: data.country || 'India',
          zip_code: data.zip_code || '',
        });
      }
    } catch (err) {
      toast.error('Failed to load data');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = { ...form };
      // Convert empty strings to null for optional int fields
      ['department_id', 'designation_id', 'reporting_manager_id'].forEach(k => {
        payload[k] = payload[k] ? parseInt(payload[k]) : null;
      });

      if (isEdit) {
        delete payload.password;
        delete payload.email;
        await employeeAPI.update(id, payload);
        toast.success('Employee updated successfully');
      } else {
        await employeeAPI.create(payload);
        toast.success('Employee created successfully');
      }
      navigate('/employees');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <button onClick={() => navigate('/employees')} className="flex items-center gap-2 text-sm text-surface-500 hover:text-surface-700 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Directory
      </button>

      <h1 className="text-2xl font-bold text-surface-800 dark:text-white">
        {isEdit ? 'Edit Employee' : 'Add New Employee'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="First Name *" name="first_name" value={form.first_name} onChange={handleChange} required id="emp-first-name" />
            <Input label="Last Name *" name="last_name" value={form.last_name} onChange={handleChange} required id="emp-last-name" />
            <Input label="Email *" name="email" type="email" value={form.email} onChange={handleChange} required disabled={isEdit} id="emp-email" />
            <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} id="emp-phone" />
            {!isEdit && (
              <Input label="Initial Password" name="password" value={form.password} onChange={handleChange} id="emp-password" />
            )}
          </div>
        </Card>

        {/* Employment Details */}
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Employment Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Department" name="department_id" value={form.department_id} onChange={handleChange} id="emp-dept">
              <option value="">Select Department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
            <Select label="Designation" name="designation_id" value={form.designation_id} onChange={handleChange} id="emp-desig">
              <option value="">Select Designation</option>
              {designations.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
            </Select>
            <Input label="Date of Joining *" name="date_of_joining" type="date" value={form.date_of_joining} onChange={handleChange} required id="emp-doj" />
            <Select label="Employment Type" name="employment_type" value={form.employment_type} onChange={handleChange} id="emp-type">
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </Select>
          </div>
        </Card>

        {/* Personal Details */}
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Personal Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Date of Birth" name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} id="emp-dob" />
            <Select label="Gender" name="gender" value={form.gender} onChange={handleChange} id="emp-gender">
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
            <Input label="Blood Group" name="blood_group" value={form.blood_group} onChange={handleChange} id="emp-blood" />
            <Select label="Marital Status" name="marital_status" value={form.marital_status} onChange={handleChange} id="emp-marital">
              <option value="">Select</option>
              <option value="single">Single</option>
              <option value="married">Married</option>
            </Select>
          </div>
        </Card>

        {/* Address */}
        <Card>
          <h3 className="text-sm font-semibold text-surface-500 uppercase tracking-wider mb-4">Address</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Address Line 1" name="address_line1" value={form.address_line1} onChange={handleChange} id="emp-addr1" className="sm:col-span-2" />
            <Input label="City" name="city" value={form.city} onChange={handleChange} id="emp-city" />
            <Input label="State" name="state" value={form.state} onChange={handleChange} id="emp-state" />
            <Input label="Country" name="country" value={form.country} onChange={handleChange} id="emp-country" />
            <Input label="ZIP Code" name="zip_code" value={form.zip_code} onChange={handleChange} id="emp-zip" />
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate('/employees')}>Cancel</Button>
          <Button type="submit" disabled={loading} className="gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Update Employee' : 'Create Employee'}
          </Button>
        </div>
      </form>
    </div>
  );
}
