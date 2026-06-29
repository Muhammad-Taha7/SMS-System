import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function StudentAdmissionForm() {
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', dob: '', gender: '', cnicBForm: '',
    className: '', address: '', guardianName: '', relation: '',
    guardianPhone: '', admissionDate: '', previousSchool: ''
  });
  
  // File states ke liye alag state
  const [studentImage, setStudentImage] = useState(null);
  const [guardianImage, setGuardianImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [classFee, setClassFee] = useState(null);
  const [feeLoading, setFeeLoading] = useState(false);

  const classesList = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Metric', 'Inter'];

  const handleChange = async (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (name === 'className' && value) {
      setFeeLoading(true);
      try {
        const response = await fetch(`/api/fees/structure/${encodeURIComponent(value)}`);
        const result = await response.json();
        if (result.success) {
          setClassFee(result.data.currentFee);
        } else {
          setClassFee(null);
        }
      } catch (err) {
        setClassFee(null);
      } finally {
        setFeeLoading(false);
      }
    } else if (name === 'className' && !value) {
      setClassFee(null);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.name === 'studentImage') {
      setStudentImage(e.target.files[0]);
    } else if (e.target.name === 'guardianImage') {
      setGuardianImage(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // JSON ki jagah FormData use karenge taake files upload ho sakein
      const data = new FormData();
      
      // Tamam text fields ko append karein
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
      });

      // Files ko append karein agar upload ki gayi hain
      if (studentImage) data.append('studentImage', studentImage);
      if (guardianImage) data.append('guardianImage', guardianImage);

      const response = await fetch('/api/students/admission', {
        method: 'POST',
        // Note: FormData ke sath 'Content-Type' header khud set nahi karte, browser automatically set karega
        body: data,
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success("🎉 Student Admitted and Stored in MongoDB Successfully!");
        // Form reset karein
        setFormData({
          firstName: '', lastName: '', dob: '', gender: '', cnicBForm: '',
          className: '', address: '', guardianName: '', relation: '',
          guardianPhone: '', admissionDate: '', previousSchool: ''
        });
        setStudentImage(null);
        setGuardianImage(null);
        setClassFee(null);
        // File inputs ko domestic level par reset karne ke liye form element ko reset kar sakte hain
        e.target.reset();
      } else {
        toast.error("⚠️ Error: " + result.message);
      }
    } catch (error) {
      toast.error("Error connecting to backend server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Complete Student Admission Form</h2>
      <form onSubmit={handleSubmit} className="space-y-6" encType="multipart/form-data">
        
        {/* Student Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium dark:text-slate-300">First Name</label>
            <input type="text" name="firstName" required value={formData.firstName} onChange={handleChange} pattern="[A-Za-z\s]+" title="Only letters and spaces allowed" className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Last Name</label>
            <input type="text" name="lastName" required value={formData.lastName} onChange={handleChange} pattern="[A-Za-z\s]+" title="Only letters and spaces allowed" className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Class Selection</label>
            <select name="className" required value={formData.className} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-800 dark:text-white dark:border-slate-700 focus:outline-indigo-600">
              <option value="">Select Class</option>
              {classesList.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
            </select>
            {/* Fee Display Block */}
            {formData.className && (
              <div className="mt-2 text-sm">
                {feeLoading ? (
                  <span className="text-slate-500">Loading fee...</span>
                ) : classFee !== null ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Monthly Fee: Rs. {classFee.toLocaleString()}</span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">⚠️ Fee not configured for this class yet.</span>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">B-Form / CNIC Number</label>
            <input type="text" name="cnicBForm" required placeholder="e.g. 42101-XXXXXXX-X" pattern="^\d{5}-\d{7}-\d{1}$" title="Format: 12345-1234567-1" value={formData.cnicBForm} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Date of Birth</label>
            <input type="date" name="dob" required max={new Date().toISOString().split("T")[0]} value={formData.dob} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Gender</label>
            <select name="gender" required value={formData.gender} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-800 dark:text-white dark:border-slate-700 focus:outline-indigo-600">
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium dark:text-slate-300">Residential Address</label>
          <input type="text" name="address" required value={formData.address} onChange={handleChange} placeholder="Full Address Details" className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
        </div>

        {/* Guardian Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4 dark:border-slate-800">
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Guardian Name</label>
            <input type="text" name="guardianName" required value={formData.guardianName} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Relation</label>
            <input type="text" name="relation" required placeholder="e.g. Father" value={formData.relation} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Guardian Contact Phone</label>
            <input type="tel" name="guardianPhone" required pattern="[\+0-9\-\s]+" title="Valid phone number characters only" value={formData.guardianPhone} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
        </div>

        {/* Admission & Previous School */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4 dark:border-slate-800">
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Admission Date</label>
            <input type="date" name="admissionDate" required value={formData.admissionDate} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Previous School (Optional)</label>
            <input type="text" name="previousSchool" value={formData.previousSchool} onChange={handleChange} className="w-full mt-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-indigo-600" />
          </div>
        </div>

        {/* Image Upload Fields (Constraints Added) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4 dark:border-slate-800">
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Student Photo (Optional)</label>
            <input 
              type="file" 
              name="studentImage" 
              accept="image/*" 
              onChange={handleFileChange} 
              className="w-full mt-1 px-4 py-2 text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-800 dark:file:text-indigo-400"
            />
          </div>
          <div>
            <label className="text-sm font-medium dark:text-slate-300">Guardian Photo (Optional)</label>
            <input 
              type="file" 
              name="guardianImage" 
              accept="image/*" 
              onChange={handleFileChange} 
              className="w-full mt-1 px-4 py-2 text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-800 dark:file:text-indigo-400"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={loading} className="px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:bg-slate-400 transition">
            {loading ? 'Submitting...' : 'Register Student'}
          </button>
        </div>
      </form>
    </div>
  );
}