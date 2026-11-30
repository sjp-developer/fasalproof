import React from 'react';

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 rounded-2xl border border-[#E4EAE3] bg-white p-5">
          <div className="h-3 w-24 rounded bg-[#E8F0E7]" />
          <div className="mt-4 h-7 w-14 rounded bg-[#E8F0E7]" />
        </div>
      ))}
    </div>
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <div key={i} className="h-24 rounded-2xl border border-[#E4EAE3] bg-white p-5">
          <div className="h-4 w-36 rounded bg-[#E8F0E7]" />
          <div className="mt-3 h-3 w-2/3 rounded bg-[#F6F7F1]" />
        </div>
      ))}
    </div>
  </div>
);
