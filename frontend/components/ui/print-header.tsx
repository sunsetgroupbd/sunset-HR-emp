'use client';

import React from 'react';
import Image from 'next/image';

interface PrintHeaderProps {
  title: string;
  subtitle?: string;
  meta?: { label: string; value: string | React.ReactNode }[];
}

export function PrintHeader({ title, subtitle, meta }: PrintHeaderProps) {
  const printDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="print-only mb-6 pb-4 border-b-2 border-black">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 shrink-0 relative">
            <Image
              src="/sunsetlogo.png"
              alt="SunsetHR"
              width={40}
              height={40}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-xl font-bold uppercase tracking-wider text-black">SunsetHR</h1>
            <p className="text-xs uppercase tracking-wide text-gray-700">Enterprise HR Information System</p>
          </div>
        </div>
        <div className="text-right text-xs text-gray-600">
          <div>Generated: {printDate}</div>
          <div className="font-semibold text-black">CONFIDENTIAL & OFFICIAL</div>
        </div>
      </div>

      <div className="mt-4 pt-2">
        <h2 className="text-base font-bold text-black uppercase">{title}</h2>
        {subtitle && <p className="text-xs text-gray-600">{subtitle}</p>}
      </div>

      {meta && meta.length > 0 && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border-t border-gray-300 pt-2">
          {meta.map((item, index) => (
            <div key={index}>
              <span className="font-semibold text-black">{item.label}: </span>
              <span className="text-gray-800">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
