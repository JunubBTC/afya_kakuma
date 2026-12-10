import React, { useState, useEffect } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Button, Alert, Progress, Fab, Box as MuiBox, Draggable } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBed, faUserMd, faSync, faPlus, faTimes, faArrowUp, faArrowDown } from '@fortawesome/free-solid-icons';
import { MUAC_THRESHOLDS, formatDate } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function WardManagement() {
  const { t } = useTranslation(['inpatient', 'common']);
  const { state, actions } = useStore();
  const [beds, setBeds] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [newAdmission, setNewAdmission] = useState({
    patientId: '',
    bedNumber: '',
    admissionType: 'General',
    expectedStay: '',
  });
  const [showNewAdmission, setShowNewAdmission] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');

  // Load beds and admissions from local state/sync
  useEffect(() => {
    // In real app, would sync from backend
    const sampleBeds = [
      { id: '1', bedNumber: 'Ward 3 - Bed 1', status: 'Occupied', patientId: 'KAK-2026-00123', patientName: 'Amina Abdi', admitted: '2026-02-10', diagnosis: 'Malaria', color: 'red' },
      { id: '2', bedNumber: 'Ward 3 - Bed 2', status: 'Occupied', patientId: 'KAK-2026-00456', patientName: 'Omar Mohamed', admitted: '2026-02-12', diagnosis: 'Pneumonia', color: 'yellow' },
      { id: '3', bedNumber: 'Ward 3 - Bed 3', status: 'Occupied', patientId: 'KAK-2026-00789', patientName: 'Fatuma Ahmed', admitted: '2026-02-14', diagnosis: 'Gastroenteritis', color: 'green' },
      { id: '4', bedNumber: 'Ward 3 - Bed 4', status: 'Available', patientId: null, patientName: null, admitted: null, diagnosis: null, color: 'gray' },
      { id: '5', bedNumber: 'Ward 3 - Bed 5', status: 'Available', patientId: null, patientName: null, admitted: null, diagnosis: null, color: 'gray' },
      { id: '6', bedNumber: 'Ward 3 - Bed 6', status: 'Available', patientId: null, patientName: null, admitted: null, diagnosis: null, color: 'gray' },
      { id: '7', bedNumber: 'Ward 3 - Bed 7', status: 'Available', patientId: null, patientName: null, admitted: null, diagnosis: null, color: 'gray' },
      { id: '8', bedNumber: 'Ward 3 - Bed 8', status: 'Available', patientId: null, patientName: null, admitted: null, diagnosis: null, color: 'gray' },
    ];

    const sampleAdmissions = [
      {
        id: '1',
        patientId: 'KAK-2026-00123',
        patientName: 'Amina Abdi',
        bedNumber: 'Ward 3 - Bed 1',
        admissionType: 'General',
        admissionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        expectedStay: '7 days',
        diagnosis: 'Malaria',
        attendingClinician: 'Dr. Smith',
        vitals: { temperature: 38.2, heartRate: 98, bloodPressure: '120/80' },
      },
      {
        id: '2',
        patientId: 'KAK-2026-00456',
        patientName: 'Omar Mohamed',
        bedNumber: 'Ward 3 - Bed 2',
        admissionType: 'General',
        admissionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        expectedStay: '5 days',
        diagnosis: 'Pneumonia',
        attendingClinician: 'Dr. Jones',
        vitals: { temperature: 37.8, heartRate: 92, bloodPressure: '110/70' },
      },
    ];

    setBeds(sampleBeds);
    setAdmissions(sampleAdmissions);
    setSyncStatus('synced');
  }, []);

  // Add new admission
  const handleAddAdmission = () => {
    if (!newAdmission.patientId || !newAdmission.bedNumber) {
      actions.addNotification({
        type: 'error',
        message: t('inpatient:fillRequiredFields'),
        duration: 3000,
      });
      return;
    }

    // Find available bed
    const availableBed = beds.find(bed => bed.status === 'Available');
    if (!availableBed) {
      actions.addNotification({
        type: 'error',
        message: t('inpatient:noAvailableBeds'),
        duration: 3000,
      });
      return;
    }

    const newAdmissionData = {
      id: Date.now().toString(),
      patientId: newAdmission.patientId,
      patientName: state.currentPatient?.firstName + ' ' + state.currentPatient?.lastName || '',
      bedNumber: newAdmission.bedNumber,
      admissionType: newAdmission.admissionType || 'General',
      admissionDate: new Date().toISOString(),
      expectedStay: newAdmission.expectedStay || 'Unknown',
      diagnosis: state.currentPatient?.primaryDiagnosis || 'Unknown',
      attendingClinician: 'TBD',
      vitals: {
        temperature: '',
        heartRate: '',
        bloodPressure: '',
      },
    };

    // Update bed status to Occupied
    const updatedBeds = beds.map(bed =>
      bed.id === availableBed.id ? { ...bed, status: 'Occupied' } : bed
    );

    setBeds(updatedBeds);
    setAdmissions(prev => [...prev, newAdmissionData]);

    // Add audit log
    actions.addAuditLog('Encounter', newAdmission.patientId, 'CREATE', {
      action: 'Ward admission',
      bedNumber: newAdmission.bedNumber,
      admissionType: newAdmission.admissionType,
      timestamp: new Date().toISOString(),
    });

    // Reset form
    setNewAdmission({ patientId: '', bedNumber: '', admissionType: 'General', expectedStay: '' });
    setShowNewAdmission(false);

    actions.addNotification({
      type: 'success',
      message: t('inpatient:admissionSuccessful'),
      duration: 3000,
    });
  };

  // Discharge patient
  const handleDischarge = (bedId) => {
    const bed = beds.find(b => b.id === bedId);
    if (!bed) return;

    // Update bed status to Available
    const updatedBeds = beds.map(b =>
      b.id === bedId ? { ...b, status: 'Available' } : b
    );

    setBeds(updatedBeds);

    // Remove from admissions
    const updatedAdmissions = admissions.filter(a => a.bedNumber !== bed.bedNumber);
    setAdmissions(updatedAdmissions);

    // Add audit log
    actions.addAuditLog('Encounter', bed.patientId, 'UPDATE', {
      action: 'Patient discharged',
      bedNumber: bed.bedNumber,
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'success',
      message: t('inpatient:dischargeSuccessful'),
      duration: 3000,
    });
  };

  // Admission form
  const handleShowAdmission = () => {
    // Populate bed number from available beds
    const availableBed = beds.find(bed => bed.status === 'Available');
    setNewAdmission({
      ...newAdmission,
      bedNumber: availableBed ? availableBed.bedNumber : '',
    });
    setShowNewAdmission(true);
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('inpatient:wardManagementTitle')}
      </h2>

      {/* Bed Management Grid */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('inpatient:bedManagement')}
        </h3>

        {/* Bed Status Legend */}
        <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>
          <Chip
            label="Available"
            sx={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' }}
          />
          <Chip
            label="Occupied - Red"
            sx={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF5350' }}
          />
          <Chip
            label="Occupied - Yellow"
            sx={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', color: '#FBBF24' }}
          />
          <Chip
            label="Occupied - Green"
            sx={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' }}
          />
        </Box>

        {/* Bed Grid */}
        <Box sx={{ display: 'grid', gridTemplateColumns: repeat(4, 1fr), gap: 2 }}>
          {beds.map((bed) => (
            <Card
              key={bed.id}
              sx={{
                p: 3,
                bgcolor: bed.color === 'gray' ? 'background.paper' : `rgba${bed.color.slice(5)}`,
                color: bed.color === 'gray' ? 'var(--mya)' : bed.color === 'red' ? 'red' : bed.color === 'yellow' ? 'orange' : 'green',
                textAlign: 'center',
              }}
            >
              <Chip
                label={bed.bedNumber}
                sx={{ fontWeight: 'bold', mr: 2 }}
              />
              {bed.patientName && (
                <Box sx={{ mt: 2 }}>
                  <span className="font-medium truncate" title={bed.patientName}>
                    {bed.patientName.split(' ')[0]}
                  </span>
                  <span className="text-xs">{bed.diagnosis || ''}</span>
                </Box>
              )}
              {bed.status === 'Available' && (
                <Button
                  size="small"
                  variant="outlined"
                  sx={{ mt: 2, width: '100%' }}
                  onClick={() => handleShowAdmission()}
                >
                  {t('inpatient:admit')}
                </Button>
              )}
              {bed.status !== 'Available' && (
                <Button
                  size="small"
                  variant="contained"
                  sx={{ mt: 2, width: '100%', backgroundColor: 'var(--mya)' }}
                >
                  {t('inpatient:ward')}
                </Button>
              )}
            </Card>
          ))}
        </Box>
      </Card>

      {/* Admissions List */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('inpatient:currentAdmissions')}
          {admissions.length > 0 ? ` (${admissions.length})` : ''}
        </h3>

        {admissions.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            {t('inpatient:noAdmissions')}
          </p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('inpatient:patient')}</TableCell>
                <TableCell>{t('inpatient:bed')}</TableCell>
                <TableCell>{t('inpatient:admissionType')}</TableCell>
                <TableCell>{t('inpatient:admissionDate')}</TableCell>
                <TableCell>{t('inpatient:expectedStay')}</TableCell>
                <TableCell>{t('inpatient:diagnosis')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {admissions.map((admission) => (
                <TableRow key={admission.id}>
                  <TableCell>
                    <Chip
                      label={admission.patientName}
                      sx={{ mr: 2, bgcolor: 'rgba(13, 60, 114, 0.1)', color: 'var(--mya)' }}
                    />
                    <span>{admission.patientName}</span>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={admission.bedNumber}
                      sx={{
                        backgroundColor: 'rgba(13, 60, 114, 0.1)',
                        color: 'var(--mya)',
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      sx={{ bgcolor: 'background.paper', color: 'var(--mya)' }}
                    >
                      {admission.admissionType}
                    </Chip>
                  </TableCell>
                  <TableCell>{formatDate(admission.admissionDate)}</TableCell>
                  <TableCell>{admission.expectedStay}</TableCell>
                  <TableCell>{admission.diagnosis || '—'}</TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      onClick={() => handleDischarge(admission.id)}
                      sx={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                    >
                      {t('inpatient:discharge')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* New Admission Form */}
      {showNewAdmission && (
        <Dialog open={true} onClose={() => setShowNewAdmission(false)} maxWidth="sm">
          <DialogTitle>{t('inpatient:newAdmission')}</DialogTitle>
          <DialogContent>
            <InputLabel>Patient</InputLabel>
            <Select
              defaultValue=""
              inputLabelId="inpatient-patient-select"
              sx={{ width: '100%', mb: 3 }}
              className="input-field"
            >
              <MenuItem value="">
                {t('inpatient:selectPatient')}
              </MenuItem>
              {state.patients && state.patients.map((patient) => (
                <MenuItem key={patient.id} value={patient.id}>
                  {patient.firstName && patient.lastName
                    ? `${patient.firstName} ${patient.lastName}`
                    : patient.uniqueHealthId}
                </MenuItem>
              ))}
            </Select>

            <InputLabel>Bed Number</InputLabel>
            <Input
              label="Bed Number"
              type="text"
              value={newAdmission.bedNumber}
              onChange={(e) => setNewAdmission({ ...newAdmission, bedNumber: e.target.value })}
              sx={{ width: '100%', mb: 3 }}
              className="input-field"
            />

            <InputLabel>Admission Type</InputLabel>
            <Select
              defaultValue="General"
              inputLabelId="inpatient-admission-type-select"
              sx={{ width: '100%', mb: 3 }}
              className="input-field"
            >
              <MenuItem value="General">General</MenuItem>
              <MenuItem value="Isolation">Isolation</MenuItem>
              <MenuItem value="ICU">ICU</MenuItem>
            </Select>

            <InputLabel>Expected Stay (days)</InputLabel>
            <Input
              label="Expected Stay"
              type="number"
              value={newAdmission.expectedStay}
              onChange={(e) =>
                setNewAdmission({ ...newAdmission, expectedStay: e.target.value || '' })
              }
              sx={{ width: '100%', mb: 3 }}
              className="input-field"
              min={1}
            />

            <InputLabel>Diagnosis</InputLabel>
            <Input
              label="Diagnosis"
              type="text"
              value={newAdmission.diagnosis || ''}
              onChange={(e) =>
                setNewAdmission({ ...newAdmission, diagnosis: e.target.value })
              }
              sx={{ width: '100%', mb: 3 }}
              className="input-field"
            />
          </DialogContent>
          <Box sx={{ p: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setShowNewAdmission(false)}>{t('common:cancel')}</Button>
            <Button
              variant="contained"
              sx={{ backgroundColor: 'var(--betta-blue)', ml: 2 }}
              onClick={handleAddAdmission}
            >
              {t('inpatient:admitPatient')}
            </Button>
          </Box>
        </Dialog>
      )}

      {/* FAB for new admission */}
      <Fab
        aria-label="New admission"
        sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }}
        onClick={() => handleShowAdmission()}
      >
        <FontAwesomeIcon icon={faPlus} />
      </Fab>
    </Box>
  );
}