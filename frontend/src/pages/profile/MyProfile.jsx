import { useState, useEffect } from 'react';
import { User, Phone, MapPin, Calendar, Heart, Shield, Lock, Save, Loader2 } from 'lucide-react';
import { employeeAPI, authAPI } from '../../api';
import useAuthStore from '../../store/authStore';
import { Card, Button, Input, Select, Loader } from '../../components/ui';
import toast from 'react-hot-toast';

export default function MyProfile() {
  const { user, updateUser } = useAuthStore();
  const [employee, setEmployee] = useState(null);
  
  // Loading States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  // Edit Form State
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [zipCode, setZipCode] = useState('');

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const fetchProfile = async () => {
    if (!user?.employee_id) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await employeeAPI.get(user.employee_id);
      setEmployee(data);
      // Initialize states
      setPhone(data.phone || '');
      setDob(data.date_of_birth || '');
      setGender(data.gender || '');
      setBloodGroup(data.blood_group || '');
      setMaritalStatus(data.marital_status || '');
      setAddressLine1(data.address_line1 || '');
      setAddressLine2(data.address_line2 || '');
      setCity(data.city || '');
      setState(data.state || '');
      setCountry(data.country || 'India');
      setZipCode(data.zip_code || '');
    } catch (err) {
      toast.error('Failed to load employee profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        phone,
        date_of_birth: dob || null,
        gender: gender || null,
        blood_group: bloodGroup || null,
        marital_status: maritalStatus || null,
        address_line1: addressLine1 || null,
        address_line2: addressLine2 || null,
        city: city || null,
        state: state || null,
        country: country || null,
        zip_code: zipCode || null,
      };
      
      const { data } = await employeeAPI.update(user.employee_id, payload);
      setEmployee(data);
      updateUser({ employee_name: `${data.first_name} ${data.last_name}` });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return toast.error('Passwords do not match');
    }
    setChangingPass(true);
    try {
      await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to change password');
    } finally {
      setChangingPass(false);
    }
  };

  if (loading) return <Loader className="py-20" />;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-surface-900 dark:text-white">My Profile</h1>
        <p className="text-surface-500 dark:text-surface-400">View and update your personal info, address, and manage security settings.</p>
      </div>

      {employee && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card Left - User summary info */}
          <div className="md:col-span-1 space-y-6">
            <Card className="text-center p-6 border border-surface-100 dark:border-surface-800 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-r from-primary-400 to-accent-500"></div>
              <div className="relative z-10 flex flex-col items-center mt-6">
                <div className="avatar w-20 h-20 text-2xl font-bold border-4 border-white dark:border-surface-950 shadow-md">
                  {employee.first_name[0]}{employee.last_name[0]}
                </div>
                <h2 className="font-bold text-xl text-surface-900 dark:text-white mt-4">{employee.full_name}</h2>
                <p className="text-sm text-primary-500 font-semibold">{employee.designation_title || 'No Designation'}</p>
                <p className="text-xs text-surface-400 mt-1">{employee.department_name || 'No Department'}</p>
              </div>

              <div className="mt-6 border-t border-surface-100 dark:border-surface-800 pt-4 text-left space-y-3 text-sm">
                <div>
                  <div className="text-xs text-surface-400">Employee ID</div>
                  <div className="font-medium text-surface-800 dark:text-white">{employee.employee_id}</div>
                </div>
                <div>
                  <div className="text-xs text-surface-400">Reporting Manager</div>
                  <div className="font-medium text-surface-800 dark:text-white">{employee.reporting_manager_name || 'None'}</div>
                </div>
                <div>
                  <div className="text-xs text-surface-400">Date of Joining</div>
                  <div className="font-medium text-surface-800 dark:text-white">
                    {new Date(employee.date_of_joining).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                  </div>
                </div>
              </div>
            </Card>

            {/* Change Password Card */}
            <Card className="border border-surface-100 dark:border-surface-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-100 dark:border-surface-800 pb-3">
                <Lock className="w-5 h-5 text-primary-500" />
                <h3 className="font-semibold text-surface-800 dark:text-white">Change Password</h3>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input
                  type="password"
                  label="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
                <Input
                  type="password"
                  label="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Input
                  type="password"
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full flex items-center justify-center gap-2" disabled={changingPass}>
                  {changingPass ? 'Changing...' : 'Update Password'}
                </Button>
              </form>
            </Card>
          </div>

          {/* Form details right */}
          <div className="md:col-span-2">
            <Card className="border border-surface-100 dark:border-surface-800">
              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="flex items-center gap-2 border-b border-surface-100 dark:border-surface-800 pb-3">
                  <User className="w-5 h-5 text-primary-500" />
                  <h3 className="font-semibold text-lg text-surface-800 dark:text-white">Personal Information</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="First Name"
                    value={employee.first_name}
                    disabled
                  />
                  <Input
                    label="Last Name"
                    value={employee.last_name}
                    disabled
                  />
                  <Input
                    label="Email Address"
                    value={employee.email}
                    disabled
                  />
                  <Input
                    label="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-0100"
                  />
                  <Input
                    type="date"
                    label="Date of Birth"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                  <Select
                    label="Gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </Select>
                  <Select
                    label="Blood Group"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                  >
                    <option value="">Select Blood Group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </Select>
                  <Select
                    label="Marital Status"
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value)}
                  >
                    <option value="">Select Status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </Select>
                </div>

                <div className="flex items-center gap-2 border-b border-surface-100 dark:border-surface-800 pb-3 pt-4">
                  <MapPin className="w-5 h-5 text-primary-500" />
                  <h3 className="font-semibold text-lg text-surface-800 dark:text-white">Address Details</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Address Line 1"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Street, appt number"
                  />
                  <Input
                    label="Address Line 2"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Area, landmark"
                  />
                  <Input
                    label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City name"
                  />
                  <Input
                    label="State"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State / Region"
                  />
                  <Input
                    label="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                  />
                  <Input
                    label="Zip Code"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    placeholder="Postal code"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-surface-100 dark:border-surface-800">
                  <Button type="submit" disabled={saving} className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Profile Details'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
