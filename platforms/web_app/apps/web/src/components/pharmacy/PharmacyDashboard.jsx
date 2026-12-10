import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, InputLabel, Select, MenuItem, Chip, Button, Alert, Chip as MuiChip, Fab, Box as MuiBox } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxOpen, faBoxes, faTags, faArrowDownAA, faRefresh, faTimes } from '@fortawesome/free-solid-icons';
import { KEMLStatus, MUAC_THRESHOLDS, formatDate } from '../../utils/constants';
import { useDebounce } from '../../utils';

export default function PharmacyDashboard() {
  const { t } = useTranslation(['pharmacy', 'common']);
  const { state, actions } = useStore();
  const [stockLevel, setStockLevel] = useState(100);
  const [searchTerm, setSearchTerm] = useState('');
  const [lowStockItems, setLowStockItems] = useState([]);
  const [expiredItems, setExpiredItems] = useState([]);
  const [showLowStockAlert, setShowLowStockAlert] = useState(false);
  const [showExpiredAlert, setShowExpiredAlert] = useState(false);

  // Debounced search
  useEffect(() => {
    if (searchTerm.length >= 2) {
      // Search drugs
      console.log('Searching drugs for:', searchTerm);
    }
  }, [searchTerm]);

  // Simulate fetching drug inventory from backend
  useEffect(() => {
    // In real app, would fetch from /api/pharmacy/inventory
    // For now, use sample data
    const sampleDrugs = [
      { name: 'Artemether-Lumefantrine', quantity: 150, kelemCode: 'KEML-AL-001', status: 'IN_STOCK', batch: 'BATCH-2026-001', expiry: '2027-06-15' },
      { name: 'Amoxicillin', quantity: 85, kelemCode: 'KEML-AMX-001', status: 'LOW_STOCK', batch: 'BATCH-2026-002', expiry: '2026-03-20' },
      { name: 'Coartem', quantity: 200, kelemCode: 'KEML-ACT-001', status: 'IN_STOCK', batch: 'BATCH-2026-003', expiry: '2027-12-30' },
      { name: 'ORS', quantity: 500, kelemCode: 'KEML-ORS-001', status: 'IN_STOCK', batch: 'BATCH-2026-004', expiry: '2026-01-10' },
      { name: 'RUTF', quantity: 30, kelemCode: 'KEML-RUTF-001', status: 'LOW_STOCK', batch: 'BATCH-2026-005', expiry: '2026-02-15' },
      { name: 'Penicillin', quantity: 20, kelemCode: 'KEML-BEN-PEN-001', status: 'OUT_OF_STOCK', batch: 'BATCH-2026-006', expiry: '2025-12-01' },
      { name: 'Ceftriaxone', quantity: 67, kelemCode: 'KEML-CRO-001', status: 'IN_STOCK', batch: 'BATCH-2026-007', expiry: '2027-09-20' },
      { name: 'Vitamin A', quantity: 120, kelemCode: 'KEML-VA-001', status: 'IN_STOCK', batch: 'BATCH-2026-008', expiry: '2027-05-25' },
    ];

    setLowStockItems(sampleDrugs.filter(d => d.status === 'LOW_STOCK' || d.status === 'OUT_OF_STOCK'));
    setExpiredItems(sampleDrugs.filter(d => new Date(d.expiry) < new Date()));
    setStockLevel(sampleDrugs.reduce((sum, d) => sum + d.quantity, 0));
  }, []);

  // Restock medication
  const handleRestock = (drugName) => {
    actions.addNotification({
      type: 'success',
      message: `${t('pharmacy:restocking')} ${drugName}`,
      duration: 3000,
    });
  };

  // Dispatch medication
  const handleDispatch = (drugName, quantity) => {
    actions.addNotification({
      type: 'info',
      message: `${t('pharmacy:dispensed')} ${quantity}x ${drugName}`,
      duration: 3000,
    });
  };

  // FEFO dispense logic
  const handleFEFO = (drugName) => {
    // Find the batch with earliest expiry
    // In real app, would query database
    actions.addNotification({
      type: 'info',
      message: `${t('pharmacy:FEFO')} ${drugName}`,
      duration: 3000,
    });
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('pharmacy:pharmacyDashboardTitle')}
      </h2>

      {/* Stock Overview */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('pharmacy:totalStock')} {stockLevel}
        </h3>
        <Chip
          label={t('pharmacy:itemsInStock')}
          sx={{ marginLeft: 4 }}
        />
      </Card>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <Alert
          severity="warning"
          sx={{ margin: 4, p: 4 }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>
              {t('pharmacy:lowStockAlert')} {lowStockItems.length}
            </span>
            <Button
              size="small"
              variant="contained"
              onClick={() => setShowLowStockAlert(true)}
            >
              {t('pharmacy:viewDetails')}
            </Button>
          </Box>
        </Alert>
      )}

      {/* Low Stock Drawer */}
      {showLowStockAlert && (
        <Box sx={{ p: 4, mb: 4 }}>
          <h4 className="mya mb-3">{t('pharmacy:lowStockItems')}</h4>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('pharmacy:drug')}</TableCell>
                  <TableCell>{t('pharmacy:quantity')}</TableCell>
                  <TableCell>{t('pharmacy:batch')}</TableCell>
                  <TableCell>{t('pharmacy:expiry')}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lowStockItems.map((item, idx) => (
                  <TableRow key={item.kelemCode}>
                    <TableCell>
                      <Chip label={item.name} sx={{ marginRight: 4 }} />
                      <span>{item.name}</span>
                    </TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.batch}</TableCell>
                    <TableCell>{formatDate(item.expiry)}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="contained"
                        sx={{ backgroundColor: 'var(--mya)' }}
                        onClick={() => handleRestock(item.name)}
                      >
                        {t('pharmacy:restock')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Button
            sx={{ mt: 4, width: '100%', marginTop: 4 }}
            onClick={() => setShowLowStockAlert(false)}
          >
            {t('pharmacy:close')}
          </Button>
        </Box>
      )}

      {/* Expiry Alert */}
      {expiredItems.length > 0 && (
        <Alert
          severity="error"
          sx={{ margin: 4, p: 4 }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>
              {t('pharmacy:expiredItems')} {expiredItems.length}
            </span>
            <Button
              size="small"
              variant="contained"
              onClick={() => setShowExpiredAlert(true)}
            >
              {t('pharmacy:viewDetails')}
            </Button>
          </Box>
        </Alert>
      )}

      {/* Expired Drawer */}
      {showExpiredAlert && (
        <Box sx={{ p: 4, mb: 4 }}>
          <h4 className="mya mb-3">{t('pharmacy:expiredItemsList')}</h4>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('pharmacy:drug')}</TableCell>
                  <TableCell>{t('pharmacy:batch')}</TableCell>
                  <TableCell>{t('pharmacy:expiry')}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {expiredItems.map((item, idx) => (
                  <TableRow key={item.kelemCode}>
                    <TableCell>
                      <Chip
                        label={item.name}
                        sx={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF5350' }}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{item.batch}</TableCell>
                    <TableCell>
                      <span style={{ color: '#EF5350', fontWeight: 'bold' }}>
                        {formatDate(item.expiry)} <span style={{ fontWeight: 'normal', marginLeft: 4 }}>({t('pharmacy:expired')})</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="contained"
                        sx={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                        onClick={() => actions.addNotification({ type: 'warning', message: `Dispose of expired ${item.name}`, duration: 3000 })}
                      >
                        {t('pharmacy:dispose')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              </TableBody>
            </Table>
          </TableContainer>
          <Button
            sx={{ mt: 4, width: '100%', marginTop: 4 }}
            onClick={() => setShowExpiredAlert(false)}
          >
            {t('pharmacy:close')}
          </Button>
        </Box>
      )}

      {/* Drug Inventory Table */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('pharmacy:drugInventory')}
        </h3>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('pharmacy:drugName')}</TableCell>
                <TableCell>{t('pharmacy:quantity')}</TableCell>
                <TableCell>{t('pharmacy:status')}</TableCell>
                <TableCell>{t('pharmacy:batch')}</TableCell>
                <TableCell>{t('pharmacy:expiry')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* Sample drug rows - would come from API in real app */}
              <TableRow>
                <TableCell>
                  <Chip label="AL" sx={{ mr: 4 }} />
                  <span>Artemether-Lumefantrine</span>
                </TableCell>
                <TableCell>150</TableCell>
                <TableCell>
                  <Badge variant="outlined" sx={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' }}>IN STOCK</Badge>
                </TableCell>
                <TableCell>BATCH-2026-001</TableCell>
                <TableCell>2027-06-15</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={() => handleFEFO('Artemether-Lumefantrine')}
                  >
                    {t('pharmacy:dispense')}
                  </Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <Chip label="AMX" sx={{ mr: 4 }} />
                  <span>Amoxicillin</span>
                </TableCell>
                <TableCell>85</TableCell>
                <TableCell>
                  <Badge variant="outlined" sx={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', color: '#FBBF24' }}>LOW STOCK</Badge>
                </TableCell>
                <TableCell>BATCH-2026-002</TableCell>
                <TableCell>2026-03-20</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={() => handleRestock('Amoxicillin')}
                  >
                    {t('pharmacy:restock')}
                  </Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <Chip label="CORT" sx={{ mr: 4 }} />
                  <span>Ceftriaxone</span>
                </TableCell>
                <TableCell>67</TableCell>
                <TableCell>
                  <Badge variant="outlined" sx={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22C55E' }}>IN STOCK</Badge>
                </TableCell>
                <TableCell>BATCH-2026-007</TableCell>
                <TableCell>2027-09-20</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={() => handleFEFO('Ceftriaxone')}
                  >
                    {t('pharmacy:dispense')}
                  </Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <Chip label="RUTF" sx={{ mr: 4 }} />
                  <span>RUTF</span>
                </TableCell>
                <TableCell>30</TableCell>
                <TableCell>
                  <Badge variant="outlined" sx={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', color: '#FBBF24' }}>LOW STOCK</Badge>
                </TableCell>
                <TableCell>BATCH-2026-005</TableCell>
                <TableCell>2026-02-15</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={() => handleRestock('RUTF')}
                  >
                    {t('pharmacy:restock')}
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Action Buttons */}
      <Box sx={{ mt: 6 }}>
        <Button
          component="a"
          href="/registration"
          className="btn-secondary mr-3"
        >
          {t('common:backToRegistration')}
        </Button>
        <Fab
          aria-label="Refresh"
          sx={{ mt: 4, float: 'right' }}
          onClick={() => window.location.reload()}
        >
          <FontAwesomeIcon icon={faRefresh} />
        </Fab>
      </Box>
    </Box>
  );
}