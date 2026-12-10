import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store';
import { useSync } from '../../sync/queue';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

export default function PatientRegistration() {
  const { t } = useTranslation(['patient', 'common']);
  const navigate = useNavigate();
  const { state, actions } = useStore();
  const { queueSyncMutation, isOnline } = useSync();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    preferredName: '',
    sex: 'Male',
    dateOfBirth: '',
    age: '',
    phoneNumber: '',
    nextOfKin: '',
    nextOfKinPhone: '',
    householdCode: '',
    identitySource: 'FacilityID',
    identityNumber: '',
    photoUrl: '',
  });

  const [searchResults, setSearchResults] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = () => {
    if (searchTerm.length >= 2) {
      performFuzzySearch(searchTerm);
    } else {
      setSearchResults([]);
    }
  };

  useEffect(() => {
    const timer = setTimeout(debouncedSearch, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const performFuzzySearch = async (term) => {
    try {
      const response = await queueSyncMutation('GET', `/api/patients/fuzzy-search?term=${term}`);
      setSearchResults(response.data || []);
    } catch (error) {
      console.error('Fuzzy search error:', error);
      setSearchResults([]);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const patientId = await queueSyncMutation('POST', '/api/patients', {
        ...form,
        id: uuidv4(),
        uniqueHealthId: generateUniqueHealthId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'Active',
      });

      actions.addNotification({
        type: 'success',
        message: `${t('patient:successfullyRegistered')} ${form.firstName} ${form.lastName}`,
        duration: 5000,
      });

      navigate(`/patient/${patientId}`);
    } catch (error) {
      actions.addNotification({
        type: 'error',
        message: t('patient:registrationFailed'),
        duration: 5000,
      });
      console.error('Registration error:', error);
    }
  };

  const generateUniqueHealthId = () => {
    const year = new Date().getFullYear();
    const sequence = Math.floor(Math.random() * 90000) + 1000;
    return `KAK-${year}-${sequence.toString().padStart(5, '0')}`;
  };

  const calculateAge = (dob) => {
    if (!dob) return '';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold mya mb-6 text-center">
          {t('patient:registrationTitle')}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="firstName" className="label-field">
              {t('patient:firstName')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              className="input-field"
              placeholder="e.g., Amina"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="lastName" className="label-field">
                {t('patient:lastName')}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g., Abdi"
                required
              />
            </div>

            <div>
              <label htmlFor="preferredName" className="label-field">
                {t('patient:preferredName')}
              </label>
              <input
                type="text"
                name="preferredName"
                value={form.preferredName}
                onChange={handleChange}
                className="input-field"
                placeholder="Nickname (optional)"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sex" className="label-field">
              {t('patient:sex')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                value="Male"
                onClick={(e) => handleChange({ target: { name: 'sex', value: 'Male', type: 'radio' } } as any)}
                className={`btn ${form.sex === 'Male' ? 'btn-success' : 'btn-secondary'}`}
              >
                Male
              </button>
              <button
                type="button"
                value="Female"
                onClick={(e) => handleChange({ target: { name: 'sex', value: 'Female', type: 'radio' } } as any)}
                className={`btn ${form.sex === 'Female' ? 'btn-success' : 'btn-secondary'}`}
              >
                Female
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="dateOfBirth" className="label-field">
              {t('patient:dateOfBirth')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="dateOfBirth"
              value={form.dateOfBirth}
              onChange={handleChange}
              className="input-field"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Auto-calculated age: <span id="age-display">{form.age || '---'}</span>
            </p>
          </div>

          <div>
            <label htmlFor="age" className="label-field">
              {t('patient:age')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="age"
              value={form.age || calculateAge(form.dateOfBirth)}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              className="input-field"
              min="0"
              readonly
            />
          </div>

          <div>
            <label htmlFor="phoneNumber" className="label-field">
              {t('patient:phoneNumber')}
            </label>
            <input
              type="tel"
              name="phoneNumber"
              value={form.phoneNumber}
              onChange={handleChange}
              className="input-field"
              placeholder="+2547XXXXXXXX (optional)"
            />
          </div>

          <div>
            <label htmlFor="nextOfKin" className="label-field">
              {t('patient:nextOfKin')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nextOfKin"
              value={form.nextOfKin}
              onChange={handleChange}
              className="input-field"
              required
              placeholder="e.g., Spouse or Parent name"
            />
          </div>

          <div>
            <label htmlFor="nextOfKinPhone" className="label-field">
              {t('patient:nextOfKinPhone')}
            </label>
            <input
              type="tel"
              name="nextOfKinPhone"
              value={form.nextOfKinPhone}
              onChange={handleChange}
              className="input-field"
              placeholder="+2547XXXXXXXX (optional)"
            />
          </div>

          <div>
            <label htmlFor="identitySource" className="label-field">
              {t('patient:identitySource')}
            </label>
            <select
              name="identitySource"
              value={form.identitySource}
              onChange={handleChange}
              className="input-field"
            >
              <option value="FacilityID">Facility-generated Health ID</option>
              <option value="UNHCR_BHA">UNHCR BHA Number</option>
              <option value="SelfReport">Self-reported</option>
            </select>
          </div>

          <div>
            <label htmlFor="identityNumber" className="label-field">
              {t('patient:identityNumber')}
              {form.identitySource === 'UNHCR_BHA' && (
                <span className="text-xs text-gray-500">
                  e.g., BHA1234567
                </span>
              )}
            </label>
            <input
              type="text"
              name="identityNumber"
              value={form.identityNumber}
              onChange={handleChange}
              className="input-field"
              placeholder="UNHCR BHA number (if available)"
            />
          </div>

          <div>
            <label htmlFor="householdCode" className="label-field">
              {t('patient:householdCode')}
              {form.identitySource !== 'UNHCR_BHA' && (
                <span className="text-xs text-gray-500">
                  e.g., Block 4, Plot 12
                </span>
              )}
            </label>
            <input
              type="text"
              name="householdCode"
              value={form.householdCode}
              onChange={handleChange}
              className="input-field"
              placeholder="Block & Plot (optional)"
            />
          </div>

          <div>
            <label className="label-field">
              {t('patient:photoCapture')}
              <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              {form.photoUrl ? (
                <img
                  src={form.photoUrl}
                  alt="Patient photo"
                  className="w-24 h-24 rounded-full object-cover mr-4 mt-2"
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-border border-2 border-dashed border-myya flex items-center justify-center text-gray-400"
                  onClick={() => alert('Photo capture feature - select image from gallery')}
                >
                  <svg
                    className="w-6 h-6 text-myya"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M20 21v2h-2v-2h-4v2H8v-2H5v2H3v-2H1l5-16 5 16zM7 10l5 5 5-5H7z" />
                  </svg>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      setForm({ ...form, photoUrl: event.target?.result as string });
                      queueSyncMutation('POST', '/api/photos', {
                        patientId: state.currentPatient?.id,
                        imageData: event.target.result as string,
                      });
                    };
                    reader.readAsDataURL(e.target.files[0]);
                  }
                }}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="label-field">
              {t('patient:fuzzySearch')} {t('patient:forCommonNames')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field flex-1"
                placeholder="Search for Amina/Aminah..."
                disabled={!isOnline}
                aria-label="Fuzzy search for patients with similar names"
              />
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="btn btn-warning px-3 py-1 text-sm"
                disabled={!isOnline}
                title="Clear search">
                Clear
              </button>
            </div>
            {searchResults.length > 0 && (
              <div className="mt-3 max-h-40 overflow-y-auto">
                {searchResults.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => {
                      setForm({
                        firstName: patient.firstName,
                        lastName: patient.lastName,
                        sex: patient.sex || 'Male',
                        dateOfBirth: patient.dateOfBirth,
                        nextOfKin: patient.nextOfKin || '',
                        householdCode: patient.householdCode || '',
                        identityNumber: patient.identityNumber || '',
                      });
                      setSearchResults([]);
                      navigate('/patient/' + patient.id);
                    }}
                    className="py-2 px-3 text-sm hover:text-myya cursor-pointer"
                  >
                    <span className="font-medium">{patient.firstName} {patient.lastName}</span>
                    <span className="text-xs text-gray-500">
                      {patient.uniqueHealthId} | {patient.householdCode || 'No household'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              className={`btn-primary w-full py-3 px-4 font-medium ${isOnline ? '' : 'opacity-50 cursor-not-allowed'}`}
              disabled={isOnline}
            >
              {isOnline ? t('patient:register') : 'Saving offline...'}
            </button>
          </div>
        </form>

        <p className="mt-4 text-sm">
          {isOnline ? t('common:online') : t('common:offline')}
        </p>
      </div>
    </div>
  );
}