import React from 'react';

export function FormField({ label, required, error, children, className = '' }) {
  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ className = '', error, ...props }) {
  return (
    <input
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${error ? 'border-red-400' : 'border-gray-300'} ${className}`}
      {...props}
    />
  );
}

export function Select({ className = '', error, children, ...props }) {
  return (
    <select
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors bg-white ${error ? 'border-red-400' : 'border-gray-300'} ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className = '', error, ...props }) {
  return (
    <textarea
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors resize-none ${error ? 'border-red-400' : 'border-gray-300'} ${className}`}
      rows={3}
      {...props}
    />
  );
}
