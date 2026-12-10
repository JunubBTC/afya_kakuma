import React, { useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Tab, Tabs, TabList, TabPanel, Button, Dialog, DialogContent, DialogTitle, TextareaAutosize, Alert } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStethoscope, faPills, faProjector, faClipboard, faCalenderCheck, faTimes, faSearch } from '@fortawesome/free-solid-icons';
import { ICD11_LOCAL_TERMS, ETAT_COLORS, MUAC_THRESHOLDS, formatDate } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function ClinicalWorkspace() {
  const { t } = useTranslation(['clinical', 'patient', 'common']);
  const { state, actions } = useStore();
  const [soap, setSoap] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDiagnosis, setSelectedDiagnosis] = useState('');
  const [medications, setMedications] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  // Debounced search
  useEffect(() => {
    if (searchTerm.length >= 2) {
      // Search ICD-11 or local terms
      const results = Object.values(ICD11_LOCAL_TERMS).flat().filter(term =>
        term.toLowerCase().includes(searchTerm.toLowerCase())
      );
      // In real app, would query API
      console.log('ICD-11 search results for:', searchTerm, results);
    }
  }, [searchTerm]);

  // Add medication
  const addMedication = (drugName, dosage, frequency) => {
    setMedications(prev => [...prev, { drugName, dosage, frequency, id: Date.now() + Math.random() }]);
  };

  // Remove medication
  const removeMedication = (id) => {
    setMedications(prev => prev.filter(m => m.id !== id));
  };

  // Save encounter
  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save to local DB via mutation queue
      await actions.addAuditLog('Encounter', state.currentPatient?.id, 'CREATE', {
        action: 'Clinical consultation',
        subjectiveLength: soap.subjective.length,
        assessment: soap.assessment,
        plan: soap.plan,
        medicationsPrescribed: medications.length,
        timestamp: new Date().toISOString(),
      });

      // Save encounter with SOAP notes
      await actions.addPatient({
        ...state.currentPatient!,
        // Merge encounter data
      });

      actions.addNotification({
        type: 'success',
        message: t('clinical:soapSaved'),
        duration: 5000,
      });

      setIsSaving(false);
    } catch (error) {
      actions.addNotification({
        type: 'error',
        message: t('clinical:saveFailed'),
        duration: 5000,
      });
      console.error('Save error:', error);
      setIsSaving(false);
    }
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('clinical:clinicalWorkspaceTitle')}
      </h2>

      {/* SOAP Notes Section */}
      <Card sx={{ p: 4, mb: 4 }}>
        <Dialog open={false} onClose={() => {}} maxWidth="lg" fullWidth>
          <DialogTitle>{t('clinical:soapNotes')}</DialogTitle>
          <DialogContent>
            <TextareaAutosize
              rows={4}
              placeholder={t('clinical:subjectivePlaceholder')}
              value={soap.subjective}
              onChange={(e) => setSoap({ ...soap, subjective: e.target.value })}
              style={{ height: '150px', width: '100%' }}
              InputLabelProps={{ shrink: true }}
              className="input-field"
            />
            <TextareaAutosize
              rows={4}
              placeholder={t('clinical:objectivePlaceholder')}
              value={soap.objective}
              onChange={(e) => setSoap({ ...soap, objective: e.target.value })}
              style={{ height: '150px', width: '100%' }}
              className="input-field"
            />
            <TextareaAutosize
              rows={4}
              placeholder={t('clinical:assessmentPlaceholder')}
              value={soap.assessment}
              onChange={(e) => setSoap({ ...soap, assessment: e.target.value })}
              style={{ height: '150px', width: '100%' }}
              className="input-field"
            />
            <TextareaAutosize
              rows={4}
              placeholder={t('clinical:planPlaceholder')}
              value={soap.plan}
              onChange={(e) => setSoap({ ...soap, plan: e.target.value })}
              style={{ height: '150px', width: '100%' }}
              className="input-field"
            />
          </DialogContent>
        </Dialog>

        {/* Quick SOAP buttons */}
        <Button variant="outlined" sx={{ width: '50%', marginBottom: 4 }}>
          {t('clinical:soapSubjective')}
        </Button>
        <Button variant="outlined" sx={{ width: '50%', marginBottom: 4, marginLeft: 2 }}>
          {t('clinical:soapObjective')}
        </Button>
      </Card>

      {/* Diagnosis Search */}
      <Card sx={{ p: 4, mb: 4 }}>
        <InputLabel shrink>{t('clinical:searchDiagnosis')}</InputLabel>
        <Select
          onChange={(e) => setSearchTerm(e.target.value)}
          labelWidth="20%"
          inputLabelId="search-diagnosis-input"
          className="input-field"
        >
          <MenuItem value="">
            {t('clinical:selectDiagnosis')}
          </MenuItem>
          <MenuItem value="malaria">
            {t('clinical:malaria')}
          </MenuItem>
          <MenuItem value="typhoid">
            {t('clinical:typhoid')}
          </MenuItem>
          <MenuItem value="pneumonia">
            {t('clinical:pneumonia')}
          </MenuItem>
          <MenuItem value="hiv">
            {t('clinical:hiv')}
          </MenuItem>
          <MenuItem value="tuberculosis">
            {t('clinical:tuberculosis')}
          </MenuItem>
          <MenuItem value="malnutrition">
            {t('clinical:malnutrition')}
          </MenuItem>
        </Select>

        {/* Search input */}
        <InputLabel shrink>Search local terms</InputLabel>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field"
          placeholder={t('clinical:searchPlaceholder')}
        />
        <Button size="small" onClick={() => setSearchTerm('')}>
          Clear
        </Button>

        {selectedDiagnosis && (
          <Chip
            label={selectedDiagnosis}
            onDelete={() => setSelectedDiagnosis('')}
            sx={{ marginTop: 8 }}
          />
        )}
      </Card>

      {/* Medications Section */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('clinical:medicationsPrescribed')}
          {medications.length > 0 ? ` (${medications.length})` : ''}
        </h3>

        {medications.length === 0 && (
          <p className="text-gray-500 text-sm">
            {t('clinical:noMedications')}
          </p>
        )}

        <div sx={{ mt: 4 }}>
          <InputLabel>Drug</InputLabel>
          <Select
            defaultValue=""
            inputLabelId="medication-drug-select"
            className="input-field"
            onChange={(e) => addMedication(e.target.value, '', '')}
          >
            <MenuItem value="">Select drug</MenuItem>
            <MenuItem value="Amoxicillin">
              Amoxicillin
            </MenuItem>
            <MenuItem value="Artemether-Lumefantrine">
              Artemether-Lumefantrine
            </MenuItem>
            <MenuItem value="Paracetamol">
              Paracetamol
            </MenuItem>
            <MenuItem value="Metronidazole">
              Metronidazole
            </MenuItem>
          </Select>

          <InputLabel>Dosage</InputLabel>
          <input
            type="text"
            placeholder={t('clinical:dosagePlaceholder')}
            onChange={(e) => {
              const idx = medications.length - 1;
              if (idx >= 0) {
                const updated = [...medications];
                updated[idx].dosage = e.target.value;
                setMedications(updated);
              }
            }}
          />

          <InputLabel>Frequency</InputLabel>
          <input
            type="text"
            placeholder={t('clinical:frequencyPlaceholder')}
            onChange={(e) => {
              const idx = medications.length - 1;
              if (idx >= 0) {
                const updated = [...medications];
                updated[idx].frequency = e.target.value;
                setMedications(updated);
              }
            }}
          />
        </div>

        {medications.length > 0 && (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('clinical:drug')}</TableCell>
                  <TableCell>{t('clinical:dosage')}</TableCell>
                  <TableCell>{t('clinical:frequency')}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {medications.map((med, idx) => (
                  <TableRow key={med.id}>
                    <TableCell>{med.drugName}</TableCell>
                    <TableCell>{med.dosage}</TableCell>
                    <TableCell>{med.frequency}</TableCell>
                    <TableCell>
                      <Button size="small" onClick={() => removeMedication(med.id)}>
                        {t('clinical:remove')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Button
          sx={{ mt: 4, width: '100%' }}
          onClick={handleSave}
          disabled={isSaving}
          variant="contained"
        >
          {isSaving ? 'Saving...' : t('clinical:saveAndDischarge')}
        </Button>
      </Card>
    </Box>
  );
}