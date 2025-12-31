import React from 'react';

interface CircularProgressProps {
  value: number;
  label: string;
  subLabel: string;
  color: string;
  size?: number;
  strokeWidth?: number;
}

const CircularProgress: React.FC<CircularProgressProps> = ({
  value,
  label,
  subLabel,
  color,
  size = 120,
  strokeWidth = 10,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  let colorClass = 'text-green-500';
  if (color === 'warning') colorClass = 'text-amber-500';
  if (color === 'critical') colorClass = 'text-red-500';

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90 w-full h-full">
          <circle
            className="text-gray-200"
            strokeWidth={strokeWidth}
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          <circle
            className={`${colorClass} transition-all duration-1000 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
        </svg>
        <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-800">{value}{label === '%' ? '%' : ''}</span>
          {label !== '%' && <span className="text-xs text-gray-500">{label}</span>}
        </div>
      </div>
      <div className={`mt-2 text-sm font-medium ${colorClass}`}>
        {subLabel}
      </div>
    </div>
  );
};

export default CircularProgress;