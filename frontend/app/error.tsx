'use client';

import React, { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Frontend error caught:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-12 h-12 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-lg mb-4">
        !
      </div>
      <h2 className="text-lg font-semibold text-gray-900">Application Error</h2>
      <p className="text-xs text-gray-500 mt-1 max-w-md">
        {error.message || 'An unexpected error occurred while loading this view.'}
      </p>
      <button
        onClick={() => reset()}
        className="mt-6 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
      >
        Try Again
      </button>
    </div>
  );
}
