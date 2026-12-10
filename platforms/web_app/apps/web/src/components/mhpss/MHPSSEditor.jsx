import React, { useState, useEffect } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Button, Alert, Dialog, DialogContent, DialogTitle, TextField, Fab, Box as MuiBox, Chip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserMd, faLock, faHeart, faCalenderCheck, faTimes, faEye, faEyeSlash, faPlus } from '@fortawesome/free-solid-icons';
import { useDebounce } from '../../utils';

export default function MHPSSEditor() {
  const { t } = useTranslation(['mhpss', 'common']);
  const { state, actions } = useStore();
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState({
    patientId: state.currentPatient?.id || '',
    sessionDate: new Date().toISOString(),
    sessionType: 'Individual',
    focusArea: 'Trauma',
    notes: '',
    riskLevel: 'Low',
    isConfidential: true,
  });
  const [showNewNote, setShowNewNote] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Debounced search
  useEffect(() => {
    if (searchTerm.length >= 2) {
      actions.performFuzzySearch(searchTerm);
    }
  }, [searchTerm]);

  // Load MHPSS notes from local state
  useEffect(() => {
    // In real app, would sync from backend with proper encryption
    const sampleNotes = [
      {
        id: '1',
        patientId: 'KAK-2026-00123',
        patientName: 'Amina Abdi',
        clinicianId: 'CLIN-001',
        sessionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        sessionType: 'Individual',
        focusArea: 'GBV',
        riskLevel: 'High',
        isConfidential: true,
      },
      {
        id: '2',
        patientId: 'KAK-2026-00456',
        patientName: 'Omar Mohamed',
        clinicianId: 'CLIN-001',
        sessionDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
        sessionType: 'Group',
        focusArea: 'Trauma',
        riskLevel: 'Medium',
        isConfidential: true,
      },
    ];

    setNotes(sampleNotes);
  }, []);

  // Create new MHPSS note
  const handleCreateNote = () => {
    if (!newNote.patientId || !newNote.notes) {
      actions.addNotification({
        type: 'error',
        message: t('mhpss:fillRequiredFields'),
        duration: 3000,
      });
      return;
    }

    const newNoteData = {
      id: Date.now().toString(),
      patientId: newNote.patientId,
      patientName: state.currentPatient?.firstName + ' ' + state.currentPatient?.lastName || '',
      clinicianId: 'CLIN-001',
      sessionDate: newNote.sessionDate,
      sessionType: newNote.sessionType,
      focusArea: newNote.focusArea,
      notes: newNote.notes,
      riskLevel: newNote.riskLevel,
      isConfidential: newNote.isConfidential,
      createdAt: new Date().toISOString(),
    };

    setNotes(prev => [...prev, newNoteData]);

    // Add audit log (limited visibility)
    actions.addAuditLog('MHPSSNote', newNoteData.id, 'CREATE', {
      action: 'MHPSS note created',
      patientId: newNote.patientId,
      riskLevel: newNote.riskLevel,
      timestamp: new Date().toISOString(),
    });

    // Reset form
    setNewNote({
      patientId: state.currentPatient?.id || '',
      sessionDate: new Date().toISOString(),
      sessionType: 'Individual',
      focusArea: 'Trauma',
      notes: '',
      riskLevel: 'Low',
      isConfidential: true,
    });
    setShowNewNote(false);

    actions.addNotification({
      type: 'success',
      message: t('mhpss:noteCreated'),
      duration: 3000,
    });
  };

  // Update note
  const handleUpdateNote = (noteId, updatedData) => {
    setNotes(prev =>
      prev.map(note =>
        note.id === noteId ? { ...note, ...updatedData, updatedAt: new Date().toISOString() } : note
      )
    );

    actions.addAuditLog('MHPSSNote', noteId, 'UPDATE', {
      action: 'MHPSS note updated',
      riskLevel: updatedData.riskLevel,
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'success',
      message: t('mhpss:noteUpdated'),
      duration: 3000,
    });
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('mhpss:mhpssTitle')}
      </h2>

      {/* Note Stats */}
      <Card sx={{ p: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            {notes.length} {t('mhpss:notes')}
          </Box>
          <Box>
            {notes.filter(n => n.riskLevel === 'High').length} {t('mhpss:highRisk')}
          </Box>
        </Box>
      </Card>

      {/* Create New Note Form */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('mhpss:newNote')}
        </h3>

        <InputLabel>Patient</InputLabel>
        <Select
          defaultValue={newNote.patientId}
          inputLabelId="mhpss-patient-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="">
            {t('mhpss:selectPatient')}
          </MenuItem>
          {state.patients && state.patients.map((patient) => (
            <MenuItem key={patient.id} value={patient.id}>
              {patient.firstName && patient.lastName
                ? `${patient.firstName} ${patient.lastName}`
                : patient.uniqueHealthId}
            </MenuItem>
          ))}
        </Select>

        <InputLabel>Session Date</InputLabel>
        <Input
          label="Session Date"
          type="date"
          value={newNote.sessionDate ? new Date(newNote.sessionDate).toISOString().split('T')[0] : ''}
          onChange={(e) =>
            setNewNote({ ...newNote, sessionDate: e.target.value })
          }
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        />

        <InputLabel>Session Type</InputLabel>
        <Select
          defaultValue="Individual"
          inputLabelId="mhpss-session-type-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="Individual">Individual</MenuItem>
          <MenuItem value="Group">Group</MenuItem>
          <MenuItem value="Family">Family</MenuItem>
          <MenuItem value="Trauma">Trauma-focused</MenuItem>
        </Select>

        <InputLabel>Focus Area</InputLabel>
        <Select
          defaultValue="Trauma"
          inputLabelId="mhpss-focus-area-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="Trauma">Trauma</MenuItem>
          <MenuItem value="GBV">GBV (Gender-Based Violence)</MenuItem>
          <MenuItem value="Stress">Stress</MenuItem>
          <MenuItem value="Anxiety">Anxiety</MenuItem>
          <MenuItem value="Depression">Depression</MenuItem>
          <MenuItem value="Other">Other</MenuItem>
        </Select>

        <InputLabel>Notes</InputLabel>
        <TextField
          multiline
          rows={4}
          value={newNote.notes}
          onChange={(e) => setNewNote({ ...newNote, notes: e.target.value })}
          sx={{ width: '100%', mb: 3, minHeight: 150 }}
          className="input-field"
          placeholder={t('mhpss:notesPlaceholder')}
        />

        <InputLabel>Risk Level</InputLabel>
        <Select
          defaultValue="Low"
          inputLabelId="mhpss-risk-level-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="Low">Low</MenuItem>
          <MenuItem value="Medium">Medium</MenuItem>
          <MenuItem value="High">High</MenuItem>
          <MenuItem value="Critical">Critical</MenuItem>
        </Select>

        <InputLabel>Confidential</InputLabel>
        <Select
          defaultValue="Yes"
          inputLabelId="mhpss-confidential-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="Yes">Yes</MenuItem>
          <MenuItem value="No">No</MenuItem>
        </Select>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={() => setShowNewNote(false)}>{t('common:cancel')}</Button>
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)', ml: 2 }}
            onClick={handleCreateNote}
          >
            {t('mhpss:saveNote')}
          </Button>
        </Box>
      </Card>

      {/* Notes List */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('mhpss:notesList')}
          {notes.length > 0 ? ` (${notes.length})` : ''}
        </h3>

        {notes.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            {t('mhpss:noNotes')}
          </p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('mhpss:patient')}</TableCell>
                <TableCell>{t('mhpss:sessionDate')}</TableCell>
                <TableCell>{t('mhpss:sessionType')}</TableCell>
                <TableCell>{t('mhpss:focusArea')}</TableCell>
                <TableCell>{t('mhpss:riskLevel')}</TableCell>
                <TableCell>{t('mhpss:confidential')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {notes.map((note) => (
                <TableRow key={note.id}>
                  <TableCell>
                    <Chip
                      label={note.patientName}
                      sx={{ mr: 2, bgcolor: 'rgba(13, 60, 114, 0.1)', color: 'var(--mya)' }}
                    />
                    <span>{note.patientName}</span>
                  </TableCell>
                  <TableCell>
                    {note.sessionDate && formatDate(note.sessionDate)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      sx={{ bgcolor: 'background.paper', color: 'var(--mya)' }}
                    >
                      {note.sessionType}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Chip
                      sx={{ bgcolor: 'background.paper', color: 'var(--mya)' }}
                    >
                      {note.focusArea}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="contained"
                      sx={{
                        backgroundColor:
                          note.riskLevel === 'Critical'
                            ? 'rgba(198, 40, 40, 0.1)'
                            : note.riskLevel === 'High'
                              ? 'rgba(239, 68, 68, 0.1)'
                              : note.riskLevel === 'Medium'
                                ? 'rgba(251, 191, 36, 0.1)'
                                : 'rgba(34, 197, 94, 0.1)',
                        color:
                          note.riskLevel === 'Critical'
                            ? 'red'
                            : note.riskLevel === 'High'
                              ? 'red'
                              : note.riskLevel === 'Medium'
                                ? 'orange'
                                : 'green',
                      }}
                    >
                      {note.riskLevel}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Chip
                      sx={{
                        backgroundColor: note.isConfidential
                          ? 'rgba(13, 60, 114, 0.1)'
                          : 'rgba(251, 191, 36, 0.1)',
                        color: note.isConfidential ? 'var(--mya)' : '#FBBF24',
                      }}
                    >
                      {note.isConfidential ? 'Yes' : 'No'}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      sx={{ mr: 2 }}
                      onClick={() => actions.addNotification({
                        type: 'info',
                        message: t('mhpss:viewNote', { patient: note.patientName }),
                        duration: 3000,
                      })}
                    >
                      {t('mhpss:view')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* FAB for new note */}
      <Fab
        aria-label="New MHPSS note"
        sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }}
        onClick={() => setShowNewNote(true)}
      >
        <FontAwesomeIcon icon={faPlus} />
      </Fab>
    </Box>
  );
}