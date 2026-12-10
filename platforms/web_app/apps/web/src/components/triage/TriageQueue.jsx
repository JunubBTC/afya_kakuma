import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Button, Badge, Alert, Fab, Box as MuiBox } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserMd, faHeartbeat, faTemperatureHigh, faCalenderCheck, faTimes, faArrowRight, faSync } from '@fortawesome/free-solid-icons';
import { ETAT_COLORS, MUAC_THRESHOLDS, formatDate } from '../../utils/constants';

export default function TriageQueue() {
  const { t } = useTranslation(['triage', 'common']);
  const { state, actions } = useStore();
  const [newTriage, setNewTriage] = useState({
    patientId: '',
    triageColor: 'Green',
    temperature: '',
    heartRate: '',
    respiratoryRate: '',
    muac: '',
  });
  const [queueLoading, setQueueLoading] = useState(false);

  // Load triage queue from local state/DB
  useEffect(() => {
    // In real app, would sync from backend
    // For now, use sample queue data
    const sampleQueue = [
      {
        id: '1',
        patientId: 'KAK-2026-00123',
        firstName: 'Amina',
        lastName: 'Abdi',
        triageColor: 'Red',
        temperature: 38.5,
        heartRate: 120,
        muac: '108',
        enteredAt: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
      },
      {
        id: '2',
        patientId: 'KAK-2026-00456',
        firstName: 'Omar',
        lastName: 'Mohamed',
        triageColor: 'Yellow',
        temperature: 37.8,
        heartRate: 98,
        muac: '115',
        enteredAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
      },
      {
        id: '3',
        patientId: 'KAK-2026-00789',
        firstName: 'Fatuma',
        lastName: 'Ahmed',
        triageColor: 'Green',
        temperature: 36.8,
        heartRate: 88,
        muac: '132',
        enteredAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
      },
    ];

    setQueueLoading(false);
    // Store in state for other components to use
    actions.setCurrentView('triage');
  }, []);

  // Add new triage entry
  const handleAddTriage = async () => {
    if (!newTriage.patientId || newTriage.triageColor === '') {
      actions.addNotification({
        type: 'error',
        message: t('triage:fillRequiredFields'),
        duration: 3000,
      });
      return;
    }

    setQueueLoading(true);
    try {
      // Save to local DB via mutation queue
      await actions.addAuditLog('Encounter', newTriage.patientId, 'CREATE', {
        action: 'Triage entry',
        triageColor: newTriage.triageColor,
        temperature: newTriage.temperature,
        heartRate: newTriage.heartRate,
        muac: newTriage.muac,
        timestamp: new Date().toISOString(),
      });

      // Add patient with triage data
      await actions.addPatient({
        ...state.currentPatient,
        // Merge triage data
      });

      // Reset form
      setNewTriage({
        patientId: '',
        triageColor: 'Green',
        temperature: '',
        heartRate: '',
        respiratoryRate: '',
        muac: '',
      });

      actions.addNotification({
        type: 'success',
        message: t('triage:triageAdded'),
        duration: 5000,
      });
    } catch (error) {
      actions.addNotification({
        type: 'error',
        message: t('triage:triageFailed'),
        duration: 5000,
      });
      console.error('Triage error:', error);
    } finally {
      setQueueLoading(false);
    }
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('triage:triageQueueTitle')}
      </h2>

      {/* Quick Triage Form */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('triage:quickTriage')}
        </h3>

        <div sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, mb: 4 }}>
          <InputLabel>Patient</InputLabel>
          <Select
            value={newTriage.patientId}
            onChange={(e) => setNewTriage({ ...newTriage, patientId: e.target.value })}
            inputLabelId="triage-patient-select"
            className="input-field"
            style={{ width: '100%' }}
          >
            <MenuItem value="">
              {t('triage:selectPatient')}
            </MenuItem>
            {/* Patients would be populated from search */}
            <MenuItem value="KAK-2026-00123">
              Amina Abdi
            </MenuItem>
            <MenuItem value="KAK-2026-00456">
              Omar Mohamed
            </MenuItem>
          </Select>

          <InputLabel>Triage Color</InputLabel>
          <div>
            <Button
              type="button"
              value="Red"
              onClick={(e) => setNewTriage({ ...newTriage, triageColor: 'Red' })}
              sx={{ width: '33%', mr: 2, mb: 2 }}
            >
              Red
            </Button>
            <Button
              type="button"
              value="Yellow"
              onClick={(e) => setNewTriage({ ...newTriage, triageColor: 'Yellow' })}
              sx={{ width: '33%', mr: 2, mb: 2 }}
            >
              Yellow
            </Button>
            <Button
              type="button"
              value="Green"
              onClick={(e) => setNewTriage({ ...newTriage, triageColor: 'Green' })}
              sx={{ width: '33%', mb: 2 }}
            >
              Green
            </Button>
          </div>
        </div>

        <div sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          <InputLabel>Temperature (°C)</InputLabel>
          <input
            type="number"
            value={newTriage.temperature}
            onChange={(e) => setNewTriage({ ...newTriage, temperature: parseFloat(e.target.value) })}
            min="35.0"
            max="42.0"
            step="0.1"
            className="input-field"
          />

          <InputLabel>Heart Rate (bpm)</InputLabel>
          <input
            type="number"
            value={newTriage.heartRate}
            onChange={(e) => setNewTriage({ ...newTriage, heartRate: parseInt(e.target.value) }})
            min="20"
            max="200"
            className="input-field"
          />
        </div>

        <div sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3 }}>
          <InputLabel>MUAC (mm)</InputLabel>
          <input
            type="number"
            value={newTriage.muac}
            onChange={(e) => setNewTriage({ ...newTriage, muac: e.target.value })}
            min="80"
            max="210"
            step="1"
            className="input-field"
            onInput={(e) => {
              const muacNum = parseFloat(e.target.value);
              let color = 'Green';
              if (muacNum < MUAC_THRESHOLDS.RED) color = 'Red';
              else if (muacNum < MUAC_THRESHOLDS.YELLOW) color = 'Yellow';
              setNewTriage({ ...newTriage, muac: muacNum, triageColor: color });
            }}
          />
          <span className="text-xs text-gray-500">
            {t('triage:muacColorGuide')}
            {MUAC_THRESHOLDS.RED}<{MUAC_THRESHOLDS.RED} {t('triage:red')},
            {MUAC_THRESHOLDS.RED}-{MUAC_THRESHOLDS.YELLOW} {t('triage:yellow')},
            >={MUAC_THRESHOLDS.YELLOW} {t('triage:green')}
          </span>
        </div>

        <Button
          variant="contained"
          sx={{ backgroundColor: 'var(--betta-blue)', width: '100%', mt: 4 }}
          onClick={handleAddTriage}
          disabled={queueLoading}
        >
          {queueLoading ? 'Saving...' : t('triage:completeTriage')}
        </Button>
      </Card>

      {/* Triage Queue List */}
      {state.currentView === 'triage' && (
        <Card sx={{ p: 4, mb: 4 }}>
          <h3 className="text-semibold mya mb-3">
            {t('triage:activeQueue')} {state.patients?.length || 0}
          </h3>

          {state.patients && state.patients.length === 0 && (
            <p className="text-gray-500 text-sm py-4">
              {t('triage:noPatientsInQueue')}
            </p>
          )}

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('triage:patient')}</TableCell>
                  <TableCell>{t('triage:triageColor')}</TableCell>
                  <TableCell>{t('triage:entered')}</TableCell>
                  <TableCell>{t('triage:muac')}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {state.patients?.map((patient, idx) => (
                  <TableRow key={patient.uniqueHealthId || idx}>
                    <TableCell>
                      <div className="flex items-center">
                        <span className="font-medium">
                          {patient.firstName && patient.lastName
                            ? `${patient.firstName} ${patient.lastName}`
                            : patient.uniqueHealthId || '—'}
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {patient.uniqueHealthId || '—'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="contained"
                        sx={{
                          backgroundColor: ETAT_COLORS_MAP[patient.triageColor] || 'gray',
                        }}
                      >
                        {ETAT_COLORS_MAP[patient.triageColor] || patient.triageColor}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {patient.enteredAt && formatDate(patient.enteredAt)}
                    </TableCell>
                    <TableCell>
                      {patient.muac ? `${patient.muac}{t('utils:mm')}` : '—'}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => actions.addNotification({
                          type: 'info',
                          message: t('triage:viewChart', { patient: `${patient.firstName} ${patient.lastName}` }),
                          duration: 3000,
                        })}
                      >
                        {t('triage:view')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Priority Indicator */}
      <Alert
        severity="info"
        sx={{ position: 'fixed', top: 20, left: 20, zIndex: 1000, margin: 0 }}
        invisible={state.patients && state.patients.every(p => p.triageColor === 'Green')}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', p: 3 }}>
          <FontAwesomeIcon icon={faExclamationTriangle} sx={{ mr: 2, color: 'var(--juliette)' }} />
          <span>
            {t('triage:priorityAlert')} {state.patients?.filter(p => p.triageColor === 'Red').length} {t('triage:immediate')}
          </span>
        </Box>
      </Alert>

      {/* Floating Action Button for new triage */}
      <Fab
        aria-label="Add new triage"
        sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }}
        onClick={() => setNewTriage({
          patientId: '',
          triageColor: 'Green',
          temperature: '',
          heartRate: '',
          respiratoryRate: '',
          muac: '',
        })}
      >
        <FontAwesomeIcon icon={faPlus} />
      </Fab>
    </Box>
  );
}

// Map ETAT colors to CSS
const ETAT_COLORS_MAP = {
  Red: 'rgba(239, 68, 68, 0.1)',
  Yellow: 'rgba(251, 191, 36, 0.1)',
  Green: 'rgba(34, 197, 94, 0.1)'
};