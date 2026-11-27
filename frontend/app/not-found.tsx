'use client';

import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-12 h-12 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg mb-4">
        404
      </div>
      <h2 className="text-lg font-semibold text-gray-900">Page Not Found</h2>
      <p className="text-xs text-gray-500 mt-1 max-w-sm">
        The requested page or employee record does not exist or may have been relocated.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
