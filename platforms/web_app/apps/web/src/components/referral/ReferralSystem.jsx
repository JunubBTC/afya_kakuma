import React, { useState, useEffect } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Button, Alert, Dialog, DialogContent, DialogTitle, TextField, Fab, Box as MuiBox, Chip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faMap, faPaperPlane, faTimes, faSync } from '@fortawesome/free-solid-icons';
import { formatDate } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function ReferralSystem() {
  const { t } = useTranslation(['referral', 'common']);
  const { state, actions } = useStore();
  const [referrals, setReferrals] = useState([]);
  const [newReferral, setNewReferral] = useState({
    fromFacility: 'Kakuma Primary',
    toFacility: '',
    patientId: state.currentPatient?.id || '',
    referralType: 'Internal',
    urgency: 'Routine',
    reason: '',
  });
  const [showNewReferral, setShowNewReferral] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');

  // Load referrals from local state/sync
  useEffect(() => {
    // In real app, would sync from backend
    const sampleReferrals = [
      {
        id: '1',
        fromFacility: 'Kakuma Primary Clinic',
        toFacility: 'Kakuma County Hospital',
        patientId: 'KAK-2026-00123',
        patientName: 'Amina Abdi',
        referralType: 'Internal',
        urgency: 'Urgent',
        reason: 'Severe malaria, not responding to treatment',
        status: 'Received',
        dateCreated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        dateUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        returnedBy: 'Kakuma County Hospital',
        returnReason: 'Transferred to isolation ward',
      },
      {
        id: '2',
        fromFacility: 'Kakuma Primary Clinic',
        toFacility: 'Lodwar County Referral Hospital',
        patientId: 'KAK-2026-00456',
        patientName: 'Omar Mohamed',
        referralType: 'External',
        urgency: 'Routine',
        reason: 'Complex fracture requiring orthopedic surgery',
        status: 'Pending',
        dateCreated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        dateUpdated: null,
        returnedBy: null,
        returnReason: null,
      },
    ];

    setReferrals(sampleReferrals);
    setSyncStatus('synced');
  }, []);

  // Create new referral
  const handleCreateReferral = () => {
    if (!newReferral.toFacility || !newReferral.patientId) {
      actions.addNotification({
        type: 'error',
        message: t('referral:fillRequiredFields'),
        duration: 3000,
      });
      return;
    }

    const newReferralData = {
      id: Date.now().toString(),
      fromFacility: newReferral.fromFacility || 'Kakuma Primary',
      toFacility: newReferral.toFacility,
      patientId: newReferral.patientId,
      patientName: state.currentPatient?.firstName + ' ' + state.currentPatient?.lastName || '',
      referralType: newReferral.referralType || 'Internal',
      urgency: newReferral.urgency || 'Routine',
      reason: newReferral.reason || '',
      status: 'Pending',
      dateCreated: new Date().toISOString(),
      dateUpdated: null,
      returnedBy: null,
      returnReason: null,
    };

    setReferrals(prev => [...prev, newReferralData]);

    // Add audit log
    actions.addAuditLog('Referral', newReferralData.id, 'CREATE', {
      action: 'Referral created',
      toFacility: newReferral.toFacility,
      urgency: newReferral.urgency,
      patientId: newReferral.patientId,
      timestamp: new Date().toISOString(),
    });

    // Add notification
    actions.addNotification({
      type: 'success',
      message: `${t('referral:referralCreated')} to ${newReferral.toFacility}`,
      duration: 3000,
    });

    // Reset form
    setNewReferral({
      fromFacility: 'Kakuma Primary',
      toFacility: '',
      patientId: state.currentPatient?.id || '',
      referralType: 'Internal',
      urgency: 'Routine',
      reason: '',
    });
    setShowNewReferral(false);
  };

  // Update referral status
  const handleUpdateStatus = (referralId, newStatus) => {
    setReferrals(prev =>
      prev.map(referral =>
        referral.id === referralId ? { ...referral, status: newStatus, dateUpdated: new Date().toISOString() } : referral
      )
    );

    // Add audit log
    const referral = referrals.find(r => r.id === referralId);
    actions.addAuditLog('Referral', referralId, 'UPDATE', {
      action: 'Referral status updated',
      newStatus,
      fromFacility: referral?.fromFacility,
      toFacility: referral?.toFacility,
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'info',
      message: t('referral:statusUpdated', { status: newStatus }),
      duration: 3000,
    });
  };

  // Return referral
  const handleReturnReferral = (referralId) => {
    const referral = referrals.find(r => r.id === referralId);
    if (!referral) return;

    setReferrals(prev =>
      prev.map(r =>
        r.id === referralId
          ? {
              ...r,
              status: 'Returned',
              returnedBy: 'Kakuma Primary Clinic',
              returnReason: 'Patient returned - referred facility could not treat',
              dateUpdated: new Date().toISOString(),
            }
          : r
      )
    );

    actions.addAuditLog('Referral', referralId, 'UPDATE', {
      action: 'Referral returned',
      returnedBy: 'Kakuma Primary Clinic',
      returnReason: 'Patient returned - referred facility could not treat',
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'warning',
      message: t('referral:referralReturned'),
      duration: 3000,
    });
  };

  // Debounced search for patient
  useEffect(() => {
    if (newReferral.patientId.length >= 2) {
      actions.performFuzzySearch(newReferral.patientId);
    }
  }, [newReferral.patientId]);

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('referral:referralSystemTitle')}
      </h2>

      {/* Create Referral Form */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('referral:createReferral')}
        </h3>

        <Box sx={{ mb: 3 }}>
          <InputLabel>Patient</InputLabel>
          <Select
            defaultValue=""
            inputLabelId="referral-patient-select"
            sx={{ width: '100%', mb: 3 }}
            className="input-field"
          >
            <MenuItem value="">
              {t('referral:selectPatient')}
            </MenuItem>
            {state.patients && state.patients.map((patient) => (
              <MenuItem key={patient.id} value={patient.id}>
                {patient.firstName && patient.lastName
                  ? `${patient.firstName} ${patient.lastName}`
                  : patient.uniqueHealthId}
              </MenuItem>
            ))}
          </Select>

          <InputLabel>From Facility</InputLabel>
          <Select
            defaultValue="Kakuma Primary"
            inputLabelId="referral-from-facility-select"
            sx={{ width: '100%', mb: 3 }}
            className="input-field"
          >
            <MenuItem value="Kakuma Primary">Kakuma Primary</MenuItem>
            <MenuItem value="Kakuma County Hospital">Kakuma County Hospital</MenuItem>
            <MenuItem value="Lodwar County Referral Hospital">Lodwar County Referral Hospital</MenuItem>
            <MenuItem value="External">External (NGO/Facility)</MenuItem>
          </Select>

          <InputLabel>Referral Type</InputLabel>
          <Select
            defaultValue="Internal"
            inputLabelId="referral-type-select"
            sx={{ width: '100%', mb: 3 }}
            className="input-field"
          >
            <MenuItem value="Internal">Internal</MenuItem>
            <MenuItem value="External">External</MenuItem>
          </Select>

          <InputLabel>Urgency</InputLabel>
          <Select
            defaultValue="Routine"
            inputLabelId="referral-urgency-select"
            sx={{ width: '100%', mb: 3 }}
            className="input-field"
          >
            <MenuItem value="Routine">Routine</MenuItem>
            <MenuItem value="Urgent">Urgent</MenuItem>
            <MenuItem value="Emergency">Emergency</MenuItem>
          </Select>
        </Box>

        <InputLabel>Reason for Referral</InputLabel>
        <TextField
          multiline
          rows={3}
          value={newReferral.reason}
          onChange={(e) => setNewReferral({ ...newReferral, reason: e.target.value })}
          sx={{ width: '100%', mb: 3, minHeight: 100 }}
          className="input-field"
          placeholder={t('referral:reasonPlaceholder')}
        />

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={() => setShowNewReferral(false)}>{t('common:cancel')}</Button>
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)', ml: 2 }}
            onClick={handleCreateReferral}
          >
            {t('referral:createReferral')}
          </Button>
        </Box>
      </Card>

      {/* Referrals List */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('referral:activeReferrals')}
          {referrals.length > 0 ? ` (${referrals.length})` : ''}
        </h3>

        {referrals.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            {t('referral:noReferrals')}
          </p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('referral:patient')}</TableCell>
                <TableCell>{t('referral:toFacility')}</TableCell>
                <TableCell>{t('referral:type')}</TableCell>
                <TableCell>{t('referral:urgency')}</TableCell>
                <TableCell>{t('referral:status')}</TableCell>
                <TableCell>{t('referral:dateCreated')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {referrals.map((referral) => (
                <TableRow key={referral.id}>
                  <TableCell>
                    <Chip
                      label={referral.patientName}
                      sx={{ mr: 2, bgcolor: 'rgba(13, 60, 114, 0.1)', color: 'var(--mya)' }}
                    />
                    <span>{referral.patientName}</span>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={referral.toFacility}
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
                      {referral.referralType}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="contained"
                      sx={{
                        backgroundColor:
                          referral.urgency === 'Emergency'
                            ? 'rgba(198, 40, 40, 0.1)'
                            : referral.urgency === 'Urgent'
                              ? 'rgba(245, 158, 11, 0.1)'
                              : 'rgba(34, 197, 94, 0.1)',
                        color:
                          referral.urgency === 'Emergency'
                            ? 'red'
                            : referral.urgency === 'Urgent'
                              ? 'orange'
                              : 'green',
                      }}
                    >
                      {referral.urgency}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="contained"
                      sx={{
                        backgroundColor:
                          referral.status === 'Received'
                            ? 'rgba(34, 197, 94, 0.1)'
                            : referral.status === 'Treated'
                              ? 'rgba(34, 197, 94, 0.1)'
                              : referral.status === 'Returned'
                                ? 'rgba(239, 68, 68, 0.1)'
                                : 'rgba(251, 191, 36, 0.1)',
                        color:
                          referral.status === 'Received'
                            ? '#22C55E'
                            : referral.status === 'Treated'
                              ? '#22C55E'
                              : referral.status === 'Returned'
                                ? 'red'
                                : '#FBBF24',
                      }}
                    >
                      {referral.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(referral.dateCreated)}</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      {referral.status === 'Pending' && (
                        <Button
                          size="small"
                          onClick={() => handleUpdateStatus(referral.id, 'Received')}
                        >
                          {t('referral:received')}
                        </Button>
                      )}
                      {referral.status === 'Received' && (
                        <Button
                          size="small"
                          onClick={() => handleUpdateStatus(referral.id, 'Treated')}
                        >
                          {t('referral:treated')}
                        </Button>
                      )}
                      {referral.status !== 'Returned' && (
                        <Button
                          size="small"
                          onClick={() => handleReturnReferral(referral.id)}
                        >
                          {t('referral:return')}
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* FAB for new referral */}
      <Fab
        aria-label="New referral"
        sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }}
        onClick={() => setShowNewReferral(true)}
      >
        <FontAwesomeIcon icon={faPaperPlane} />
      </Fab>
    </Box>
  );
}