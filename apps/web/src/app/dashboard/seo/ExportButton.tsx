'use client';

import React from 'react';
import Papa from 'papaparse';
import { Download } from 'lucide-react';

export interface KeywordExportData {
  keyword: string;
  targetUrl: string;
  country: string;
  currentPosition: number | null;
  change7d: number | null;
  lastChecked: string;
}

interface ExportButtonProps {
  data: KeywordExportData[];
  className?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({ data, className = '' }) => {
  const handleExport = () => {
    // Format data for CSV
    const csvData = data.map(item => ({
      'Keyword': item.keyword,
      'Target URL': item.targetUrl,
      'Country': item.country,
      'Current Position': item.currentPosition !== null ? item.currentPosition : 'N/A',
      'Change (7d)': item.change7d !== null ? (item.change7d > 0 ? `+${item.change7d}` : item.change7d) : 'N/A',
      'Last Checked': new Date(item.lastChecked).toLocaleString(),
    }));

    // Generate CSV using papaparse
    const csv = Papa.unparse(csvData);

    // Create a Blob and trigger download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `localpulse-seo-${dateStr}.csv`;

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button
      onClick={handleExport}
      disabled={!data || data.length === 0}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700 ${className}`}
    >
      <Download className="w-4 h-4" />
      Export CSV
    </button>
  );
};
