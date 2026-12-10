import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Button, Alert, Progress, Fab, Box as MuiBox } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFlask, faMicrochip, faChartLine, faCalenderCheck, faTimes, faArrowRight, faSync } from '@fortawesome/free-solid-icons';
import { useDebounce } from '../../utils';

export default function LaboratoryDashboard() {
  const { t } = useTranslation(['laboratory', 'common']);
  const { state, actions } = useStore();
  const [testOrders, setTestOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [newTest, setNewTest] = useState({
    testName: '',
    priority: 'Routine',
    patientId: state.currentPatient?.id || '',
  });
  const [showNewTestForm, setShowNewTestForm] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');

  useEffect(() => {
    if (searchTerm.length >= 2) {
      actions.performFuzzySearch(searchTerm);
    }
  }, [searchTerm]);

  useEffect(() => {
    const sampleOrders = [
      {
        id: '1',
        testName: 'HIV Rapid Test',
        testType: 'Rapid',
        priority: 'Routine',
        patientId: 'KAK-2026-00123',
        patientName: 'Amina Abdi',
        orderDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        resultValue: 'Pending',
        resultDateTime: null,
        enteredBy: '',
        isCriticalValue: false,
        status: 'Ordered',
      },
      {
        id: '2',
        testName: 'Malaria RDT',
        testType: 'Rapid',
        priority: 'Urgent',
        patientId: 'KAK-2026-00456',
        patientName: 'Omar Mohamed',
        orderDateTime: new Date(Date.now() - 30 * 60 * 1000),
        resultValue: 'Positive',
        resultDateTime: new Date(Date.now() - 15 * 60 * 1000),
        enteredBy: 'Lab Tech A',
        isCriticalValue: false,
        status: 'Completed',
      },
      {
        id: '3',
        testName: 'Blood Smear microscopy',
        testType: 'Microscopy',
        priority: 'Urgent',
        patientId: 'KAK-2026-00789',
        patientName: 'Fatuma Ahmed',
        orderDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000),
        resultValue: 'Pending',
        resultDateTime: null,
        enteredBy: '',
        isCriticalValue: true,
        status: 'InProgress',
      },
    ];
    setTestOrders(sampleOrders);
    setSyncStatus('synced');
  }, []);

  const handleAddTest = () => {
    if (!newTest.testName) {
      actions.addNotification({
        type: 'error',
        message: 'Enter test name',
        duration: 3000,
      });
      return;
    }

    const newOrder = {
      id: Date.now().toString(),
      testName: newTest.testName,
      testType: newTest.testType || 'Rapid',
      priority: newTest.priority || 'Routine',
      patientId: newTest.patientId,
      patientName: state.currentPatient?.firstName + ' ' + state.currentPatient?.lastName || '',
      orderDateTime: new Date().toISOString(),
      resultValue: 'Pending',
      resultDateTime: null,
      enteredBy: state.currentPatient ? state.currentPatient.name || 'Clinician' : 'Clinician',
      isCriticalValue: false,
      status: 'Ordered',
    };

    setTestOrders(prev => [...prev, newOrder]);

    actions.addAuditLog('LabOrder', newOrder.id, 'CREATE', {
      action: 'Lab test ordered',
      testName: newTest.testName,
      priority: newTest.priority,
      patientId: newTest.patientId,
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'success',
      message: 'Test ordered: ' + newTest.testName,
      duration: 3000,
    });

    setNewTest({ testName: '', priority: 'Routine', patientId: state.currentPatient?.id || '' });
    setShowNewTestForm(false);
  };

  const handleUpdateResult = (orderId, resultValue, isCritical) => {
    setTestOrders(prev =>
      prev.map(order =>
        order.id === orderId
          ? { ...order, resultValue, resultDateTime: new Date().toISOString(), status: isCritical ? 'Critical' : 'Completed' }
          : order
      )
    );

    actions.addAuditLog('LabOrder', orderId, 'UPDATE', {
      action: 'Lab result entered',
      resultValue,
      isCritical,
      timestamp: new Date().toISOString(),
    });

    if (isCritical) {
      actions.addNotification({
        type: 'error',
        message: 'Critical value alert',
        duration: 10000,
      });
    } else {
      actions.addNotification({
        type: 'success',
        message: 'Result entered',
        duration: 3000,
      });
    }
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className='text-2xl font-bold mya mb-6'>
        Laboratory Dashboard
      </h2>

      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className='text-semibold mya mb-3'>Order New Test</h3>

        <Button variant='outlined' sx={{ width: '100%', mb: 3 }} onClick={() => setShowNewTestForm(true)}>
          Order Test
        </Button>

        {showNewTestForm && (
          <Dialog open={true} onClose={() => setShowNewTestForm(false)} maxWidth='sm'>
            <DialogTitle>Order Test</DialogTitle>
            <DialogContent>
              <InputLabel>Test Name</InputLabel>
              <Select defaultValue='' inputLabelId='lab-test-select' sx={{ width: '100%', mb: 3 }} className='input-field'>
                <MenuItem value=''>-- Select --</MenuItem>
                <MenuItem value='HIV Rapid Test'>HIV Rapid Test</MenuItem>
                <MenuItem value='Malaria RDT'>Malaria RDT</MenuItem>
                <MenuItem value='Blood Smear microscopy'>Blood Smear microscopy</MenuItem>
                <MenuItem value='CBC (Complete Blood Count)'>CBC</MenuItem>
                <MenuItem value='Urinalysis'>Urinalysis</MenuItem>
              </Select>

              <InputLabel>Priority</InputLabel>
              <Select defaultValue='Routine' inputLabelId='lab-priority-select' sx={{ width: '100%', mb: 3 }} className='input-field'>
                <MenuItem value='Routine'>Routine</MenuItem>
                <MenuItem value='Urgent'>Urgent</MenuItem>
                <MenuItem value='Critical'>Critical</MenuItem>
              </Select>

              <InputLabel>Patient</InputLabel>
              <Select defaultValue={state.currentPatient?.id || ''} inputLabelId='lab-patient-select' sx={{ width: '100%' }} className='input-field'>
                <MenuItem value=''>-- Select Patient --</MenuItem>
                {state.patients && state.patients.map((patient) => (
                  <MenuItem key={patient.id} value={patient.id}>
                    {patient.firstName + ' ' + patient.lastName}
                  </MenuItem>
                ))}
              </Select>
            </DialogContent>
            <Box sx={{ p: 3, display: 'flex', justifyContent: 'flex-end' }}>
              <Button onClick={() => setShowNewTestForm(false)}>Cancel</Button>
              <Button variant='contained' sx={{ backgroundColor: 'var(--betta-blue)', ml: 2 }} onClick={handleAddTest}>
                Order
              </Button>
            </Box>
          </Dialog>
        )}

        <Box sx={{ mt: 4, display: 'grid', gridTemplateColumns: 'repeat(auto-fill', gap: 3) }}>
          <Button variant='outlined' sx={{ width: '100%', mb: 2 }} onClick={() => { setNewTest({ testName: 'HIV Rapid Test', priority: 'Routine', patientId: state.currentPatient?.id || '' }); setShowNewTestForm(true); }}>
            HIV Rapid
          </Button>
          <Button variant='outlined' sx={{ width: '100%', mb: 2 }} onClick={() => { setNewTest({ testName: 'Malaria RDT', priority: 'Urgent', patientId: state.currentPatient?.id || '' }); setShowNewTestForm(true); }}>
            Malaria RDT
          </Button>
          <Button variant='outlined' sx={{ width: '100%', mb: 2 }} onClick={() => { setNewTest({ testName: 'Blood Smear', priority: 'Urgent', patientId: state.currentPatient?.id || '' }); setShowNewTestForm(true); }}>
            Blood Smear
          </Button>
        </Box>
      </Card>

      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className='text-semibold mya mb-3'>Test Orders {testOrders.length > 0 ? '(' + testOrders.length + ')' : ''}</h3>

        {testOrders.length === 0 && (
          <p className='text-gray-500 text-sm py-4'>No orders</p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{'Test'}</TableCell>
                <TableCell>{'Patient'}</TableCell>
                <TableCell>{'Priority'}</TableCell>
                <TableCell>{'Status'}</TableCell>
                <TableCell>{'Result'}</TableCell>
                <TableCell>{'Ordered'}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {testOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <Chip label={order.testName} sx={{ mr: 2 }} />
                  </TableCell>
                  <TableCell>
                    <Chip label={order.patientName} sx={{ backgroundColor: 'rgba(13, 60, 114, 0.1)', color: 'var(--mya)' }} />
                  </TableCell>
                  <TableCell>
                    <Chip
                      sx={{ backgroundColor:
                        order.priority === 'Critical'
                          ? 'rgba(198, 40, 40, 0.1)'
                          : order.priority === 'Urgent'
                            ? 'rgba(245, 158, 11, 0.1)'
                            : 'rgba(34, 197, 94, 0.1)',
                        color:
                          order.priority === 'Critical'
                            ? 'red'
                            : order.priority === 'Urgent'
                              ? 'orange'
                              : 'green' }}>
                        {order.priority}
                      </Chip>
                  </TableCell>
                  <TableCell>
                    {order.resultValue === 'Pending' && (<Alert severity='warning'>Pending</Alert>)}
                    {order.resultValue &&
                      order.resultValue !== 'Pending' && (
                        <span style={{ color: '#22C55E' }}>
                          {order.resultValue}{order.isCriticalValue && <span style={{ color: 'red', marginLeft: 4 }>**CRITICAL**</span>}</span>
                        </span>
                      )}
                    {order.resultValue === 'Pending' && !order.isCriticalValue && (
                      <span style={{ color: '#FBBF24' }}>{'Pending'}</span>
                    )}
                  </TableCell>
                  <TableCell>{order.orderDateTime ? new Date(order.orderDateTime).toLocaleDateString() : ''}</TableCell>
                  <TableCell>
                    <Button size='small' onClick={() => handleUpdateResult(order.id, order.resultValue, order.isCriticalValue)}>
                      Update
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {testOrders.some(o => o.isCriticalValue) && (
        <Alert severity='error' sx={{ position: 'fixed', top: 20, left: 20, right: 20, zIndex: 1000, p: 3, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#EF5350' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Critical values</span>
            <Button size='small' onClick={() => actions.addNotification({ type: 'info', message: 'Acknowledged', duration: 3000 })}>
              ✓
            </Button>
          </Box>
        </Alert>
      )}

      <Fab aria-label='New test order' sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }} onClick={() => setShowNewTestForm(true)}>
        <FontAwesomeIcon icon={faFlask} />
      </Fab>
    </Box>
  );
}
"""
with open('apps/web/src/components/laboratory/LaboratoryDashboard.jsx', 'w') as f:
    f.write(content)
print('LaboratoryDashboard.jsx created successfully')