import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { useTranslation } from 'react-i18next';
import { Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, Alert, Select, MenuItem, Chip, Fab, Box as MuiBox, Progress } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileCsv, faFileJson, faChartBar, faTags, faCalenderCheck, faArrowDown, faSync } from '@fortawesome/free-solid-icons';
import { useDebounce } from '../../utils';
import { formatDate } from '../../utils/constants';

export default function ReportingDashboard() {
  const { t } = useTranslation(['reporting', 'common']);
  const { state, actions } = useStore();
  const [reportType, setReportType] = useState('MOH705');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [reportsGenerated, setReportsGenerated] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle');

  // Generate report
  const handleGenerateReport = () => {
    actions.addNotification({
      type: 'info',
      message: t('reporting:generatingReport', { type: reportType }),
      duration: 3000,
    });

    // Simulate report generation
    const generatedReport = {
      id: Date.now().toString(),
      type: reportType,
      dateRange: dateRange,
      generatedAt: new Date().toISOString(),
      dataSummary: {
        totalPatients: state.patients ? state.patients.length : 0,
        totalEncounters: state.patients ? state.patients.reduce((sum, p) => sum + (p.encounters ? p.encounters.length : 0), 0) : 0,
        topDiagnoses: ['Malaria', 'URI', 'Diarrhea'],
        vitalStats: {
          avgTemperature: 37.2,
          commonPresentingComplaints: ['Fever', 'Cough', 'Pain'],
        },
      };

    setReportsGenerated(prev => [...prev, generatedReport]);

    // Add audit log
    actions.addAuditLog('Report', generatedReport.id, 'CREATE', {
      action: 'Report generated',
      type: reportType,
      dateRange,
      timestamp: new Date().toISOString(),
    });

    actions.addNotification({
      type: 'success',
      message: t('reporting:reportGenerated'),
      duration: 3000,
    });
  };

  // Export to DHIS2
  const handleExportDHIS2 = () => {
    actions.addNotification({
      type: 'info',
      message: t('reporting:exportingDHIS2'),
      duration: 3000,
    });

    // In real app, would generate CSV/JSON mapped to Kenya MOH/DHIS2 data elements
    const dhis2Export = {
      id: Date.now().toString(),
      type: 'DHIS2',
      format: 'CSV/JSON',
      dateRange: dateRange,
      exportedAt: new Date().toISOString(),
      dataElements: [
        ' malaria cases',
        ' under5 deaths',
        ' ANC attendance',
        ' Immunization coverage',
        ' OPD attendance',
      ],
      recordCount: state.patients ? state.patients.length : 0,
    };

    setReportsGenerated(prev => [...prev, dhis2Export]);

    actions.addNotification({
      type: 'success',
      message: t('reporting:dhis2Exported'),
      duration: 3000,
    });
  };

  // Generate MOH 705 report
  const handleGenerateMOH705 = () => {
    handleGenerateReport();
    // Additional MOH 705-specific logic
  };

  // Generate MOH 711 report
  const handleGenerateMOH711 = () => {
    handleGenerateReport();
    // Additional MOH 711-specific logic
  };

  return (
    <Box sx={{ p: 6 }}>
      <h2 className="text-2xl font-bold mya mb-6">
        {t('reporting:reportingDashboardTitle')}
      </h2>

      {/* Report Type Selector */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('reporting:reportType')}
        </h3>

        <Select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          inputLabelId="reporting-report-type-select"
          sx={{ width: '100%', mb: 3 }}
          className="input-field"
        >
          <MenuItem value="MOH705">
            {t('reporting:MOH705')}
          </MenuItem>
          <MenuItem value="MOH711">
            {t('reporting:MOH711')}
          </MenuItem>
          <MenuItem value="DHIS2">
            {t('reporting:DHIS2')}
          </MenuItem>
          <MenuItem value="Custom">
            {t('reporting:Custom')}
          </MenuItem>
        </Select>

        <Box sx={{ mb: 3 }}>
          <InputLabel>Date Range</InputLabel>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
            <Input
              label="Start Date"
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              sx={{ width: '100%' }}
              className="input-field"
            />
            <Input
              label="End Date"
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              sx={{ width: '100%' }}
              className="input-field"
            />
          </Box>
        </Box>
      </Card>

      {/* Report Actions */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('reporting:generateReport')}
        </h3>

        <Box sx={{ mb: 3, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)' }}
            onClick={handleGenerateReport}
          >
            {t('reporting:generate')}
          </Button>
          <Button
            variant="contained"
            sx={{ backgroundColor: 'var(--betta-blue)' }}
            onClick={handleExportDHIS2}
          >
            {t('reporting:exportDHIS2')}
          </Button>
        </Box>

        {/* Report type specific buttons */}
        {reportType === 'MOH705' && (
          <Button
            variant="outlined"
            sx={{ width: '100%', mt: 3 }}
            onClick={handleGenerateMOH705}
          >
            {t('reporting:MOH705Report')}
          </Button>
        )}

        {reportType === 'MOH711' && (
          <Button
            variant="outlined"
            sx={{ width: '100%', mt: 3 }}
            onClick={handleGenerateMOH711}
          >
            {t('reporting:MOH711Report')}
          </Button>
        )}
      </Card>

      {/* Generated Reports */}
      <Card sx={{ p: 4, mb: 4 }}>
        <h3 className="text-semibold mya mb-3">
          {t('reporting:generatedReports')}
          {reportsGenerated.length > 0 ? ` (${reportsGenerated.length})` : ''}
        </h3>

        {reportsGenerated.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            {t('reporting:noReports')}
          </p>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('reporting:reportType')}</TableCell>
                <TableCell>{t('reporting:dateRange')}</TableCell>
                <TableCell>{t('reporting:generated')}</TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reportsGenerated.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>
                    <Chip
                      label={report.type}
                      sx={{ mr: 2, bgcolor: 'rgba(13, 60, 114, 0.1)', color: 'var(--mya)' }}
                    />
                    <span>{t(`reporting:${report.type}`)}</span>
                  </TableCell>
                  <TableCell>
                    {report.dateRange && formatDate(report.dateRange.start)} - {report.dateRange && formatDate(report.dateRange.end)}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      sx={{ backgroundColor: 'var(--mya)', color: 'white' }}
                    >
                      {t('reporting:download')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* FAB */}
      <Fab
        aria-label="Generate report"
        sx={{ mt: 6, float: 'right', backgroundColor: 'var(--betta-blue)' }}
        onClick={() => setReportType('MOH705')}
      >
        <FontAwesomeIcon icon={faFileCsv} />
      </Fab>
    </Box>
  );
}