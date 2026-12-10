import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store';
import { Button, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Icon, Box } from '@mui/material';
import { MuhcColor, MUAC_THRESHOLDS, ETAT_COLORS } from '../utils/constants';
import { useDebounce } from '../utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserMedicine, faTemperatureHigh, faHeartbeat, faScalers, faChartLine, faEye, faTimes } from '@fortawesome/free-solid-icons';

export default function TriageDashboard() {
  const { t } = useTranslation(['triage', 'common']);
  const { state, actions } = useStore();
  const [form, setForm] = useState({
    patientId: '',
    name: '',
    triageColor: 'Green' as 'Red' | 'Yellow' | 'Green',
    temperature: '',
    heartRate: '',
    respiratoryRate: '',
    bloodPressureSystolic: '',
    bloodPressureDiastolic: '',
    oxygenSaturation: '',
    painScore: '',
    weight: '',
    height: '',
    muac: '',
  });
  const debouncedSearch = useDebounce(form.patientId, 300);

  // Auto-calculate MUAC color
  useEffect(() => {
    if (form.muac !== '') {
      const muacNum = parseFloat(form.muac);
      if (muacNum < MUAC_THRESHOLDS.RED) {
        setForm({ ...form, muacColor: 'Red' });
      } else if (muacNum < MUAC_THRESHOLDS.YELLOW) {
        setForm({ ...form, muacColor: 'Yellow' });
      } else {
        setForm({ ...form, muacColor: 'Green' });
      }
    }
  }, [form.muac]);

  // Perform fuzzy search for patient
  useEffect(() => {
    if (debouncedSearch.length >= 2) {
      // Search local patients
      const allPatients = state.patients;
      const results = allPatients.filter(
        p =>
          p.firstName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          p.lastName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          p.uniqueHealthId.toLowerCase().includes(debouncedSearch.toLowerCase())
      );
      actions.setSearchResults(results);
    } else {
      actions.clearSearchResults();
    }
  }, [debouncedSearch, state.patients]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    actions.addNotification({
      type: 'success',
      message: `${t('triage:triageCompleted')} for ${form.name}`,
      duration: 5000,
    });

    // Save encounter with triage data
    await actions.addAuditLog('Encounter', form.patientId, 'CREATE', {
      action: 'Triage entry',
      triageColor: form.triageColor,
      timestamp: new Date().toISOString(),
    });

    // Queue for sync
    await actions.addAuditLog('Encounter', form.patientId, 'CREATE', {
      action: 'Sync triage data',
      timestamp: new Date().toISOString(),
    });

    // Reset form
    setForm({
      patientId: '',
      name: '',
      triageColor: 'Green',
      temperature: '',
      heartRate: '',
      respiratoryRate: '',
      bloodPressureSystolic: '',
      bloodPressureDiastolic: '',
      oxygenSaturation: '',
      painScore: '',
      weight: '',
      height: '',
      muac: '',
    });
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('triage:triageDashboardTitle')}
      </h2>

      {/* Patient Search */}
      <div className="mb-4">
        <InputLabel shrink>{t('triage:searchPatient')}</InputLabel>
        <select
          onChange={(e) => handleChange({ target: { name: 'patientId', value: e.target.value, type: 'select' } } as any)}
          className="input-field"
        >
          <option value="">-- Select Patient --</option>
          {state.patients.map((patient) => (
            <option key={patient.uniqueHealthId} value={patient.uniqueHealthId}>
              {`${patient.firstName} ${patient.lastName} (${patient.uniqueHealthId})`}
            </option>
          ))}
        </select>
      </div>

      {/* Vital Signs Form */}
      <Card sx={{ p: 4 }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Patient selector */}
          <div>
            <label className="label-field">
              {t('triage:patient')}
            </label>
            <select
              onChange={(e) => handleChange({ target: { name: 'patientId', value: e.target.value, type: 'select' } } as any)}
              className="input-field"
            >
              <option value="">-- Select or search above --</option>
            </select>
          </div>

          {/* Triage Color */}
          <div>
            <label className="label-field">
              {t('triage:triageColor')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                value="Red"
                onClick={(e) => handleChange({ target: { name: 'triageColor', value: 'Red', type: 'radio' } } as any)}
                className={`btn ${form.triageColor === 'Red' ? 'btn-success' : 'btn-secondary'}`}
                title="Immediate - Life threatening">
                Red
              </button>
              <button
                type="button"
                value="Yellow"
                onClick={(e) => handleChange({ target: { name: 'triageColor', value: 'Yellow', type: 'radio' } } as any)}
                className={`btn ${form.triageColor === 'Yellow' ? 'btn-success' : 'btn-secondary'}`}
                title="Delayed - Serious but stable">
                Yellow
              </button>
              <button
                type="button"
                value="Green"
                onClick={(e) => handleChange({ target: { name: 'triageColor', value: 'Green', type: 'radio' } } as any)}
                className={`btn ${form.triageColor === 'Green' ? 'btn-success' : 'btn-secondary'}`}
                title="Minor - Walking wounded">
                Green
              </button>
            </div>
          </div>

          {/* Vital Signs */}
          <div>
            <label className="label-field">
              {t('triage:temperature')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="temperature"
              value={form.temperature}
              onChange={handleChange}
              className="input-field"
              placeholder="e.g., 37.5"
              min="35.0"
              max="42.0"
              step="0.1"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                {t('triage:heartRate')}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="heartRate"
                value={form.heartRate}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g., 72"
                min="20"
                max="200"
                required
              />
            </div>

            <div>
              <label className="label-field">
                {t('triage:respiratoryRate')}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="respiratoryRate"
                value={form.respiratoryRate}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g., 16"
                min="10"
                max="40"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                {t('triage:bloodPressureSystolic')}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="bloodPressureSystolic"
                value={form.bloodPressureSystolic}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g., 120"
                min="50"
                max="250"
                required
              />
            </div>

            <div>
              <label className="label-field">
                {t('triage:bloodPressureDiastolic')}
                <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="bloodPressureDiastolic"
                value={form.bloodPressureDiastolic}
                onChange={handleChange}
                className="input-field"
                placeholder="e.g., 80"
                min="30"
                max="150"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-field">
              {t('triage:oxygenSaturation')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="oxygenSaturation"
              value={form.oxygenSaturation}
              onChange={handleChange}
              className="input-field"
              placeholder="e.g., 98"
              min="80"
              max="100"
              step="1"
              required
            />
          </div>

          <div>
            <label className="label-field">
              {t('triage:painScore')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="painScore"
              value={form.painScore}
              onChange={handleChange}
              className="input-field"
              min="0"
              max="10"
              step="1"
            />{t('triage:onScale0to10')}
          </div>

          {/* MUAC and Weight/Height (pediatric) */}
          <div>
            <label className="label-field">
              {t('triage:muac')}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="muac"
              value={form.muac}
              onChange={handleChange}
              className="input-field"
              min="80"
              max="210"
              step="1"
              onInput={(e) => {
                const muacNum = parseFloat(e.target.value);
                let color = 'Green';
                if (muacNum < MUAC_THRESHOLDS.RED) color = 'Red';
                else if (muacNum < MUAC_THRESHOLDS.YELLOW) color = 'Yellow';
                // Update the form state
                setForm({ ...form, muac: e.target.value, muacColor: color });
              }}
            />{t('triage:millimeters')}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                {t('triage:weight')}
              </label>
              <input
                type="number"
                name="weight"
                value={form.weight}
                onChange={handleChange}
                className="input-field"
                min="1"
                step="0.1"
                placeholder="kg"
              />
            </div>

            <div>
              <label className="label-field">
                {t('triage:height')}
              </label>
              <input
                type="number"
                name="height"
                value={form.height}
                onChange={handleChange}
                className="input-field"
                min="50"
                max="250"
                step="0.5"
                placeholder="cm"
              />
            </div>
          </div>

          {/* Buttons */}
          <div>
            <Button
              type="submit"
              className="btn-primary w-full py-3 px-4 font-medium"
            >
              {t('triage:completeTriage')}
            </Button>
            <Button
              type="button"
              onClick={() => {
        setForm({
                  patientId: '',
                  name: '',
                  triageColor: 'Green',
                  temperature: '',
                  heartRate: '',
                  respiratoryRate: '',
                  bloodPressureSystolic: '',
                  bloodPressureDiastolic: '',
                  oxygenSaturation: '',
                  painScore: '',
                  weight: '',
                  height: '',
                  muac: '',
                  muacColor: 'Green',
                });
              }}
              className="btn-warning w-full py-3 px-4 font-medium mt-2"
            >
              {t('triage:reset')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Recent Triage Queue */}
      <Card sx={{ mt: 4, p: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('triage:recentQueue')}
        </h3>
        {state.currentView === 'triage' && (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('triage:patient')}</TableCell>
                  <TableCell>{t('triage:triageColor')}</TableCell>
                  <TableCell>{t('triage:time')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {/* Queue would come from backend - showing placeholder */}
                {state.patients.slice(0, 5).map((patient) => (
                  <TableRow key={patient.uniqueHealthId}>
                    <TableCell>
                      <div className="flex items-center">
                        <span className="font-medium">{`${patient.firstName} ${patient.lastName}`}</span>
                        <span className="text-xs text-gray-500 ml-2">{patient.uniqueHealthId}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={ETAT_COLORS.GREEN === 'Green'
                        ? 'bg-green-100 text-green-800 px-2 py-1 rounded'
                        : ''}>
                        {ETAT_COLORS.GREEN}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-gray-500">Just now</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}