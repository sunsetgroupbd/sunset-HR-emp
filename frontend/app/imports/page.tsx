'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { apiFetch, ApiError } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle,
  AlertTriangle,
  Download,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export default function ImportsPage() {
  const { hasRole } = useAuth();
  const [importType, setImportType] = useState<'employees' | 'separations'>('employees');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Flow State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1: Upload, 2: Preview, 3: Success
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preview Data
  const [batchId, setBatchId] = useState<string | null>(null);
  const [totalRows, setTotalRows] = useState(0);
  const [validRows, setValidRows] = useState(0);
  const [rowErrors, setRowErrors] = useState<Array<{ row: number; column: string; message: string }>>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [commitMode, setCommitMode] = useState<'ALL_OR_NOTHING' | 'VALID_ONLY'>('ALL_OR_NOTHING');
  const [committedCount, setCommittedCount] = useState(0);

  const handleDownloadTemplate = (type: string) => {
    const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050'}/imports/templates/${type}`;
    window.open(url, '_blank');
  };

  const handleDownloadSampleCsv = () => {
    const sampleCsvContent = `Employee_ID,Name,Designation,Department,Joining_Date,Corporate_Mobile,Alternate_Mobile,Blood_Group,Status,Exit_Date,Remarks
20240001,Md. Monjurul Hassan Khan,Chairman & CEO,Management,2024-10-01,01325074531,01335114190,AB+,Active,,Extra SIM info: 444
20240002,S.M Shahjahan,MD,Management,2024-10-01,01325074530,,,Active,,Extra SIM info: 24
20240004,Emdadul Haque,AMD,Management,2024-10-01,01325074536,,B+,Active,,
20240060,Md. Ashekul Islam Emon,Sr. Executive (Business Development),Admin,2024-05-15,01325074521,,O+,Inactive,2026-10-01,Resigned for better opportunity
20240065,Tania Hossain,Receptionist,Admin,2024-06-01,01325074522,,A-,Settled,2026-10-15,All dues settled
`;
    const blob = new Blob([sampleCsvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample_employees_import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const handlePreviewUpload = async () => {
    if (!selectedFile) {
      setError('Please choose a CSV (.csv) or Excel (.xlsx) file to upload');
      return;
    }

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await apiFetch<any>(`/imports/${importType}/preview`, {
        method: 'POST',
        body: formData,
      });

      setBatchId(res.batchId);
      setTotalRows(res.totalRows);
      setValidRows(res.validRows);
      setRowErrors(res.errors || []);
      setMapping(res.mapping || {});
      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Could not read the file');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!batchId) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch<any>(`/imports/${batchId}/commit`, {
        method: 'POST',
        body: JSON.stringify({ mode: commitMode }),
      });

      setCommittedCount(res.committedCount);
      setStep(3);
    } catch (err: any) {
      setError(err.message || 'Could not save the import');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadErrorReport = () => {
    if (!batchId) return;
    const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4050'}/imports/${batchId}/errors`;
    window.open(url, '_blank');
  };

  const handleReset = () => {
    setSelectedFile(null);
    setBatchId(null);
    setRowErrors([]);
    setStep(1);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Import from Excel"
        description="Upload old employee and exit records from a CSV or Excel file. We check each row and show any problems before saving."
      />

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Upload & Template */}
      {step === 1 && (
        <div className="bg-white rounded-md border border-gray-200 p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">
              Step 1: Choose what to import
            </h3>
            <p className="text-xs text-gray-500">
              Download the template with the right column names. Import employees first, then their
              exits.
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setImportType('employees')}
                className={`px-4 py-2 text-xs font-medium rounded-md border transition-colors ${
                  importType === 'employees'
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Employees
              </button>
              <button
                type="button"
                onClick={() => setImportType('separations')}
                className={`px-4 py-2 text-xs font-medium rounded-md border transition-colors ${
                  importType === 'separations'
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Exit Records
              </button>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 ml-auto"
              >
                <Download className="w-3.5 h-3.5 text-indigo-600" />
                Download Sample CSV (.csv)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate(importType)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
              >
                <Download className="w-3.5 h-3.5 text-gray-500" />
                Excel Template (.xlsx)
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">
              Step 2: Upload your file
            </h3>

            <div className="mt-2 border-2 border-dashed border-gray-200 rounded-md p-6 text-center hover:border-gray-300 transition-colors">
              <FileSpreadsheet className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
              <p className="text-xs text-gray-600 font-medium mb-1">
                {selectedFile ? selectedFile.name : 'Click to select or drag and drop CSV or Excel spreadsheet'}
              </p>
              <p className="text-[11px] text-gray-400">Supports .csv and .xlsx up to 20MB</p>
              <input
                type="file"
                accept=".csv, .xlsx, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                className="mt-3 text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handlePreviewUpload}
                disabled={!selectedFile || isLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {isLoading ? 'Checking...' : 'Upload & Check'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sample CSV Format Explanation Box */}
          <div className="p-4 rounded-md bg-gray-50 border border-gray-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-900">Column order for CSV:</span>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="text-indigo-600 hover:text-indigo-800 font-semibold underline text-[11px]"
              >
                Get Sample .csv file
              </button>
            </div>
            <div className="font-mono bg-white p-2.5 rounded border border-gray-200 text-[11px] overflow-x-auto text-gray-700">
              Employee_ID, Name, Designation, Department, Joining_Date, Corporate_Mobile, Alternate_Mobile, Blood_Group, Status, Exit_Date, Remarks
            </div>
            <p className="text-[11px] text-gray-500">
              • <strong>Employee_ID</strong>: Optional. Leave empty to auto-generate.<br />
              • <strong>Status</strong>: Active | Inactive | Settled.<br />
              • <strong>Exit_Date</strong>: YYYY-MM-DD (e.g. 2026-10-15). If left blank for Inactive/Settled staff, time worked will be marked as &quot;Not recorded&quot; instead of made-up days.
            </p>
          </div>
        </div>
      )}

      {/* STEP 2: Preview & Validation Table */}
      {step === 2 && (
        <div className="bg-white rounded-md border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                Step 3: Check the rows
              </h3>
              <p className="text-xs text-gray-500">
                Check the rows and any problems before saving.
              </p>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Start Over
            </button>
          </div>

          {/* Counts Card */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-gray-50 rounded-md border border-gray-100">
              <span className="text-[11px] text-gray-500 block">Rows found</span>
              <span className="text-xl font-semibold text-gray-900">{totalRows}</span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-md border border-emerald-100">
              <span className="text-[11px] text-emerald-700 block">Rows ready</span>
              <span className="text-xl font-semibold text-emerald-700">{validRows}</span>
            </div>
            <div className="p-3 bg-rose-50 rounded-md border border-rose-100">
              <span className="text-[11px] text-rose-700 block">Problems</span>
              <span className="text-xl font-semibold text-rose-700">{rowErrors.length}</span>
            </div>
          </div>

          {/* Per-row Errors */}
          {rowErrors.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
                  Problems found ({rowErrors.length})
                </h4>
                <button
                  onClick={handleDownloadErrorReport}
                  className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800"
                >
                  <Download className="w-3 h-3" /> Download problem report (.xlsx)
                </button>
              </div>
              <div className="border border-rose-200 rounded-md overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-rose-50 text-rose-800 font-medium">
                    <tr>
                      <th className="py-2 px-3">Row</th>
                      <th className="py-2 px-3">Column</th>
                      <th className="py-2 px-3">Problem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100">
                    {rowErrors.map((err, idx) => (
                      <tr key={idx} className="hover:bg-rose-50/50">
                        <td className="py-2 px-3 font-mono font-medium text-gray-900">
                          Row {err.row}
                        </td>
                        <td className="py-2 px-3 text-gray-700">{err.column}</td>
                        <td className="py-2 px-3 text-rose-600">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Commit Mode Options */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-gray-900 mb-2">
              Choose how to save
            </label>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 p-3 rounded-md border border-gray-200 cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="commitMode"
                  value="ALL_OR_NOTHING"
                  checked={commitMode === 'ALL_OR_NOTHING'}
                  onChange={() => setCommitMode('ALL_OR_NOTHING')}
                  className="mt-0.5 text-indigo-600"
                />
                <div>
                  <span className="text-xs font-semibold text-gray-900 block">
                    Save all or nothing
                  </span>
                  <span className="text-[11px] text-gray-500 block">
                    If any row has a problem, nothing is saved.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-md border border-gray-200 cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="commitMode"
                  value="VALID_ONLY"
                  checked={commitMode === 'VALID_ONLY'}
                  onChange={() => setCommitMode('VALID_ONLY')}
                  className="mt-0.5 text-indigo-600"
                />
                <div>
                  <span className="text-xs font-semibold text-gray-900 block">
                    Save only the rows that are ready
                  </span>
                  <span className="text-[11px] text-gray-500 block">
                    Saves {validRows} ready rows now. You can fix the {rowErrors.length} failed rows and upload them again later.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              onClick={handleReset}
              className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCommit}
              disabled={isLoading || (commitMode === 'ALL_OR_NOTHING' && rowErrors.length > 0)}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : `Save ${commitMode === 'VALID_ONLY' ? validRows : totalRows} rows`}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Success Screen */}
      {step === 3 && (
        <div className="bg-white rounded-md border border-gray-200 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-gray-900">
            Import saved
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            {committedCount} rows were saved.
          </p>

          <div className="pt-4 flex items-center justify-center gap-3">
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-md border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Import another file
            </button>
            {rowErrors.length > 0 && (
              <button
                onClick={handleDownloadErrorReport}
                className="px-4 py-2 rounded-md bg-white border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50"
              >
                Download Failed Rows Report
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
