import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Chip, Button, Alert, Dialog, DialogContent, DialogTitle, TextField, Fab, Box as MuiBox, Progress } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserMd, faTemperatureHigh, faChartLine, faCalenderCheck, faTimes, faMapMarker, faPlus } from '@fortawesome/free-solid-icons';
import { MUAC_THRESHOLDS, formatDate, AGE_GROUPS, CHILD_MUAC_CATEGORIES } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function NutritionDashboard() {
  const { t } = useTranslation(['nutrition', 'patient', 'common']);
  const { state, actions } = useStore();
  const [muac, setMuac] = useState(state.currentPatient?.muac || '');
  const [muacColor, setMuacColor] = useState(state.currentPatient?.muacColor || 'Green');
  const [weight, setWeight] = useState(state.currentPatient?.weight || '');
  const [age, setAge] = useState(state.currentPatient?.age || 0);
  const [mamStatus, setMamStatus] = useState(state.currentPatient?.samMamStatus || 'None');
  const [rutfDispensed, setRUTF] = useState(state.currentPatient?.rutfDispensed || false);
  const [defaulterList, setDefaulterList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newMuac, setNewMuac] = useState('');
  const [newWeight, setNewWeight] = useState('');

  // Debounced search
  useEffect(() => {
    if (searchTerm.length >= 2) {
      actions.performFuzzySearch(searchTerm);
    }
  }, [searchTerm]);

  // Calculate MUAC color
  useEffect(() => {
    if (muac !== '') {
      const muacNum = parseFloat(muac);
      if (muacNum < MUAC_THRESHOLDS.RED) {
        setMuacColor('Red');
      } else if (muacNum < MUAC_THRESHOLDS.YELLOW) {
        setMuacColor('Yellow');
      } else {
        setMuacColor('Green');
      }
    }
  }, [muac]);

  // Load defaulter list from local state
  useEffect(() => {
    // In real app, would fetch from API
    const sampleDefaulters = [
      { id: '1', firstName: 'Amina', lastName: 'Abdi', uniqueHealthId: 'KAK-2026-00123', lastVisit: '2026-02-10', daysMissed: 5, muac: '110' },
      { id: '2', firstName: 'Omar', lastName: 'Mohamed', uniqueHealthId: 'KAK-2026-00456', lastVisit: '2026-01-28', daysMissed: 8, muac: '105' },
      { id: '3', firstName: 'Fatuma', lastName: 'Ahmed', uniqueHealthId: 'KAK-2026-00789', lastVisit: '2026-02-05', daysMissed: 12, muac: '118' },
    ];
    setDefaulterList(sampleDefaulters);
  }, []);

  // Add nutrition record
  const addNutritionRecord = () => {
    if (!muac || !weight || !age) {
      actions.addNotification({
        type: 'error',
        message: t('nutrition:fillAllFields'),
        duration: 3000,
      });
      return;
    }

    const muacNum = parseFloat(muac);
    let color = 'Green';
    if (muacNum < MUAC_THRESHOLDS.RED) color = 'Red';
    else if (muacNum < MUAC_THRESHOLDS.YELLOW) color = 'Yellow';

    const newRecord = {
      id: Date.now().toString(),
      muac: parseFloat(muac),
      muacColor: color,
      weight: parseFloat(weight),
      measurementDate: new Date().toISOString(),
      daysSinceLastVisit: Math.floor((new Date().getTime() - new Date(state.currentPatient?.lastVisitDate || Date.now()).getTime()) / (1000 * 60 * 60 * 24)),
    };

    // Save to local DB
    actions.addNutritionRecord({
      ...state.currentPatient!,
      muac: muacNum,
      muacColor: color,
      weight: parseFloat(weight),
    });

    // Add to defaulter tracking if needed
    if (muacNum < MUAC_THRESHOLDS.YELLOW && newRecord.daysSinceLastVisit > 0) {
      setDefaulterList(prev => [...prev, {
        id: newRecord.id,
        firstName: state.currentPatient?.firstName || 'Unknown',
        lastName: state.currentPatient?.lastName || '',
        uniqueHealthId: state.currentPatient?.uniqueHealthId || '',
        lastVisit: formatDate(new Date()),
        daysMissed: newRecord.daysSinceLastVisit,
        muac: muacNum,
      }]);
    }

    // Reset form
    setMuac('');
    setWeight('');
    setAge('');

    actions.addNotification({
      type: 'success',
      message: t('nutrition:recordAdded'),
      duration: 3000,
    });
  };

  // RUTF dispensing
  const dispatchRUTF = () => {
    if (!state.currentPatient) return;

    setRUTF(true);
    actions.addAuditLog('NutritionRecord', state.currentPatient.id, 'UPDATE', {
      action: 'RUTF dispensed',
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'success',
      message: t('nutrition:RUTFDispensed'),
      duration: 3000,
    });

    setTimeout(() => setRUTF(false), 2000);
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('nutrition:nutritionDashboardTitle')}
      </h2>

      {/* MUAC Screening Section */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('nutrition:MUACScreening')}
        </h3>

        <div sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
          <TextField
            label={t('nutrition:MUAC')}
            type="number"
            value={muac}
            onChange={(e) => setMuac(e.target.value)}
            inputLabel={t('nutrition:MUAC')}
            sx={{ width: '100%' }}
            min="80"
            max="210"
            step="1"
            className="input-field"
          />
          <TextField
            label={t('nutrition:weight')}
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            sx={{ width: '100%' }}
            min="1"
            step="0.1"
            className="input-field"
          />
          <Select
            value={age > 0 ? `${age}` : ''}
            label={t('nutrition:age')}
            sx={{ width: '100%' }}
            inputLabelId="nutrition-age-select"
            className="input-field"
          >
            <MenuItem value="">
              {t('nutrition:selectAge')}
            </MenuItem>
            {AGE_GROUPS.map((group, idx) => (
              <MenuItem key={idx} value={group.value}>
                {group.label}
              </MenuItem>
            ))}
          </Select>
        </div>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)' }}
            onClick={addNutritionRecord}
          >
            {t('nutrition:recordMUAC')}
          </Button>
        </Box>

        {/* Result display */}
        {muac !== '' && (
          <Chip
            label={`MUAC: ${muac}{t('utils:mm')} - ${muacColor}`}
            sx={{
              backgroundColor: muacColor === 'Red' ? 'rgba(234, 173, 132, 0.1)' : muacColor === 'Yellow' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(34, 197, 94, 0.1)',
              color: muacColor === 'Red' ? 'red' : muacColor === 'Yellow' ? 'orange' : 'green',
            }}
          />
        )}

        {/* MUAC Color Interpretation */}
        {muac !== '' && (
          <Box sx={{ mt: 3 }}>
            <Chip
              label={muacColor === 'Red' 
                ? t('nutrition:SAM') 
                : muacColor === 'Yellow' 
                  ? t('nutrition:MAM') 
                  : t('nutrition:Normal')}
              sx={{
                backgroundColor: muacColor === 'Red' ? 'rgba(239, 68, 68, 0.1)' : muacColor === 'Yellow' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                color: muacColor === 'Red' ? 'red' : muacColor === 'Yellow' ? 'orange' : 'green',
              }}
            />
            <Chip
              sx={{ ml: 4, bgcolor: 'background.paper' }}
            >
              {muacColor === 'Red' 
                ? t('nutrition:SAMDescription') 
                : muacColor === 'Yellow' 
                  ? t('nutrition:MAMDescription') 
                  : t('nutrition:NormalDescription')}
            </Chip>
          </Box>
        )}
      </Card>

      {/* SAM/MAM Management */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('nutrition:SAMMAMManagement')}
        </h3>

        <Select
          value={mamStatus}
          onChange={(e) => setMamStatus(e.target.value)}
          inputLabelId="nutrition-sam-select"
          sx={{ width: '100%' }}
          className="input-field"
        >
          <MenuItem value="None">
            {t('nutrition:none')}
          </MenuItem>
          <MenuItem value="SAM">
            {t('nutrition:SAM')}
            <span className="text-red-500">
              {t('nutrition:SAMSevere')}
            </span>
          </MenuItem>
          <MenuItem value="MAM">
            {t('nutrition:MAM')}
            <span className="text-orange-500">
              {t('nutrition:MAMModerate')}
            </span>
          </MenuItem>
        </Select>

        {mamStatus === 'SAM' && (
          <Alert severity="error">
            {t('nutrition:SAMUrgentFollowUp')}
          </Alert>
        )}

        {mamStatus === 'MAM' && (
          <Alert severity="warning">
            {t('nutrition:MAMMonthlyFollowUp')}
          </Alert>
        )}
      </Card>

      {/* RUTF Dispensing */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('nutrition:RUTFDispensing')}
        </h3>

        <Button
          variant="outlined"
          onClick={dispatchRUTF}
          sx={{ width: '100%', marginBottom: 4 }}
        >
          {rutfDispensed ? t('nutrition:RUTFAlreadyDispensed') : t('nutrition: dispenseRUTF')}
        </Button>

        {(!rutfDispensed || rutfDispensed) && (
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)', width: '100%', mb: 4 }}
            disabled={rutfDispensed}
          >
            {t('nutrition:dispenseRUTFNow')}
          </Button>
        )}

        {rutfDispensed && (
          <Chip
            label={t('nutrition:RUTFDispensedToday')}
            sx={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' }}
          />
        )}
      </Card>

      {/* Defaulter Tracking */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('nutrition:defaulterTracking')} {defaulterList.length}
        </h3>

        {defaulterList.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            {t('nutrition:noDefaulters')}
          </p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('nutrition:patient')}</TableCell>
                <TableCell>{t('nutrition:lastVisit')}</TableCell>
                <TableCell>{t('nutrition:daysMissed')}</TableCell>
                <TableCell>{t('nutrition:MUAC')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {defaulterList.map((patient, idx) => (
                <TableRow key={patient.id}>
                  <TableCell>
                    <Chip
                      label={`${patient.firstName} ${patient.lastName}`}
                      sx={{ mr: 4 }}
                    />
                    <span>{`${patient.firstName} ${patient.lastName}`}</span>
                  </TableCell>
                  <TableCell>{formatDate patient.lastVisit}</TableCell>
                  <TableCell>
                    <Badge
                      variant="contained"
                      color="red"
                    >
                      {patient.daysMissed}+ {t('common:days')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={patient.muac}{t('utils:mm')}
                      sx={{
                        backgroundColor: patient.muac < MUAC_THRESHOLDS.RED ? 'rgba(239, 68, 68, 0.1)' : patient.muac < MUAC_THRESHOLDS.YELLOW ? 'rgba(251, 191, 36, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                        color: patient.muac < MUAC_THRESHOLDS.RED ? 'red' : patient.muac < MUAC_THRESHOLDS.YELLOW ? 'orange' : 'green',
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      onClick={() => actions.addNotification({
                        type: 'info',
                        message: t('nutrition:followUpScheduled', { patient: `${patient.firstName} ${patient.lastName}` }),
                        duration: 3000,
                      })}
                    >
                      {t('nutrition:followUp')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Action Buttons */}
      <Box sx={{ mt: 6 }}>
        <Fab
          aria-label "Add patient"
          sx={{ mt: 4, float: 'right' }}
          onClick={() => setDialogOpen(true)}
        >
          <FontAwesomeIcon icon={faPlus} />
        </Fab>

        {/* Dialog for new MUAC entry */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm">
          <DialogTitle>{t('nutrition:newMUACEntry')}</DialogTitle>
          <DialogContent>
            <TextField
              label={t('nutrition:MUAC')}
              type="number"
              value={newMuac}
              onChange={(e) => setNewMuac(e.target.value)}
              min="80"
              max="210"
              step="1"
              className="input-field"
            />
            <TextField
              label={t('nutrition:weight')}
              type="number"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              min="1"
              step="0.1"
              className="input-field"
            />
            <Select
              value={age > 0 ? `${age}` : ''}
              inputLabelId="nutrition-age-dialog"
              sx={{ width: '100%', mt: 3 }}
              className="input-field"
            >
              <MenuItem value="">
                {t('nutrition:selectAge')}
              </MenuItem>
              {AGE_GROUPS.map((group, idx) => (
                <MenuItem key={idx} value={group.value}>
                  {group.label}
                </MenuItem>
              ))}
            </Select>
          </DialogContent>
          <Box sx={{ p: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setDialogOpen(false)}>{t('common:cancel')}</Button>
            <Button
              variant="contained"
              sx={{ backgroundColor: 'var(--betta-blue)', ml: 2 }}
              onClick={() => {
                addNutritionRecord();
                setDialogOpen(false);
              }}
            >
              {t('nutrition:save')}
            </Button>
          </Box>
        </Dialog>
      </Box>
    </Box>
  );
}