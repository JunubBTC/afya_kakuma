import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Image, InputLabel, Select, MenuItem, Icon, Badge, Box as MuiBox, Chip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserMd, faHeartbeat, faTemperatureHigh, faLeaf, faCalendarAlt, faExclamationTriangle, faFileMedical, faArrowRight } from '@fortawesome/free-solid-icons';
import { MuhcColor, MUAC_THRESHOLDS, formatDate, calculateAgeInMonths } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function PatientChart() {
  const { t } = useTranslation(['patient', 'common', 'triage', 'clinical']);
  const { state, actions } = useStore();
  const [patientId, setPatientId] = useState(state.currentPatient?.id || '');
  const [muacInput, setMuacInput] = useState(state.currentPatient?.muac || '');
  const [muacColor, setMuacColor] = useState(state.currentPatient?.muacColor || 'Green');

  useEffect(() => {
    // Load patient from local DB or state
    const current = state.currentPatient;
    if (current) {
      setPatientId(current.id);
      setMuacInput(current.muac || '');
      setMuacColor(current.muacColor || 'Green');
    }
  }, [state.currentPatient]);

  // Debounced search for patient list
  const debouncedSearch = useDebounce(patientId, 300);

  useEffect(() => {
    if (debouncedSearch.length >= 2) {
      actions.performFuzzySearch(debouncedSearch);
    } else {
      actions.clearSearchResults();
    }
  }, [debouncedSearch]);

  // Auto-calculate MUAC color when input changes
  useEffect(() => {
    if (muacInput !== '') {
      const muacNum = parseFloat(muacInput);
      if (muacNum < MUAC_THRESHOLDS.RED) {
        setMuacColor('Red');
      } else if (muacNum < MUAC_THRESHOLDS.YELLOW) {
        setMuacColor('Yellow');
      } else {
        setMuacColor('Green');
      }
    }
  }, [muacInput]);

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('patient:patientChartTitle')}
      </h2>

      {/* Patient Summary Card */}
      <Card sx={{ p: 4, mb: 4 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('patient:uniqueHealthId')}</TableCell>
                <TableCell>{state.currentPatient?.uniqueHealthId || '—'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('patient:fullName')}</TableCell>
                <TableCell>
                  <Chip label={state.currentPatient?.firstName && state.currentPatient?.lastName 
                    ? `${state.currentPatient.firstName} ${state.currentPatient.lastName}` 
                    : '—'} />
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('patient:age')}</TableCell>
                <TableCell>{state.currentPatient?.age !== undefined ? `${state.currentPatient.age} ${t('common:years')}` : '—'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('patient:sex')}</TableCell>
                <TableCell>
                  <Badge
                    variant="contained"
                    color={state.currentPatient?.sex === 'Male' ? 'primary' : 'secondary'}
                  >
                    {state.currentPatient?.sex || '—'}
                  </Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('patient:muac')}</TableCell>
                <TableCell>
                  <Badge
                    variant="contained"
                    sx={{ backgroundColor: muacColor === 'Red' ? 'rgba(234, 173, 132, 0.1)' : muacColor === 'Yellow' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(34, 197, 94, 0.1)' },
                    color: muacColor === 'Red' ? 'red' : muacColor === 'Yellow' ? 'orange' : 'green'
                  >
                    {muacInput}{t('utils:mm')}
                  </Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>{t('patient:nextOfKin')}</TableCell>
                <TableCell>{state.currentPatient?.nextOfKin || '—'}</TableCell>
              </TableRow>
            </Table>
          </TableContainer>
        </Card>

        {/* Vital Signs Summary */}
        <Card sx={{ p: 4, mb: 4 }}>
          <h3 className="text-semibold mya mb-3">{t('triage:vitalsSummary')}</h3>
          {state.currentPatient && state.currentPatient.encounters && state.currentPatient.encounters.length > 0 && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('triage:date')}</TableCell>
                    <TableCell>{t('triage:triageColor')}</TableCell>
                    <TableCell>{t('triage:temperature')}</TableCell>
                    <TableCell>{t('triage:heartRate')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {state.currentPatient.encounters.slice(-5).map((enc, idx) => (
                    <TableRow key={enc.id}>
                      <TableCell>
                        {formatDate(enc.encounterDateTime)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="contained"
                          sx={{ backgroundColor: ETAT_COLORS_MAP[enc.triageColor] || 'gray' }}
                        >
                          {ETAT_COLORS_MAP[enc.triageColor] || enc.triageColor}
                        </Badge>
                      </TableCell>
                      <TableCell>{enc.temperature ? `${enc.temperature}°C` : '—'}</TableCell>
                      <TableCell>{enc.heartRate ? `${enc.heartRate}bpm` : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableContainer>
            </Table>
          )}
        </Card>

        {/* MUAC Tracking Graph (simplified) */}
        <Card sx={{ p: 4 }}>
          <h3 className="text-semibold mya mb-3">{t('nutrition:muacTracking')}</h3>
          {state.currentPatient && state.currentPatient.nutritionRecords && state.currentPatient.nutritionRecords.length > 0 && (
            <div>
              {state.currentPatient.nutritionRecords.slice(-8).map((record, idx) => (
                <div
                  key={record.id}
                  sx={{ display: 'flex', justifyContent: 'space-between', py: 2, borderBottom: '1px solid #E0E0E0' }}
                >
                  <span className="text-sm">
                    {formatDate(record.measurementDate)}: {record.muac}{t('utils:mm')}
                  </span>
                  <Badge
                    variant="contained"
                    sx={{
                      backgroundColor: record.muacColor === 'Red' ? 'rgba(234, 173, 132, 0.1)' : record.muacColor === 'Yellow' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                      color: record.muacColor === 'Red' ? 'red' : record.muacColor === 'Yellow' ? 'orange' : 'green'
                    }}
                  >
                    {record.muacColor}
                  </Badge>
                </div>
              ))}
            </div>
          )}
          {/* Placeholder for when no data */}
          {(!state.currentPatient || !state.currentPatient.nutritionRecords || state.currentPatient.nutritionRecords.length === 0) && (
            <p className="text-gray-500 text-sm py-4">
              {t('nutrition:noMUACData')}
            </p>
          )}
        </Card>
      </Card>

      {/* Action Buttons / Navigation */}
      <Box sx={{ mt: 6 }}>
        <Button component="a" href="/registration" className="btn-secondary mr-3">
          {t('common:newRegistration')}
        </Button>
        <Button
          onClick={() => actions.setCurrentView('triage')}
          className="btn-primary"
        >
          {t('triage:newTriage')}
        </Button>
      </Box>
    </Box>
  );
}

// Map ETAT colors to CSS
const ETAT_COLORS_MAP = {
  Red: 'rgba(239, 68, 68, 0.1)',
  Yellow: 'rgba(251, 191, 36, 0.1)',
  Green: 'rgba(34, 197, 94, 0.1)'
};