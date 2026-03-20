import React from 'react';
import { useDevicePreference } from '../context/DevicePreferenceContext';

/**
 * Shown once on first visit until user chooses Desktop or Mobile layout.
 */
export default function DevicePreferencePrompt() {
  const { hasChosenDevice, setDeviceMode } = useDevicePreference();

  if (hasChosenDevice) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/95 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-gradient-to-r from-blue-800 to-blue-900 px-6 py-5 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-400 rounded-full mb-3 text-2xl">
            ⚡
          </div>
          <h1 className="text-white text-xl font-bold">Welcome to Jhalawar WMS</h1>
          <p className="text-blue-200 text-sm mt-1">
            How will you use this app? We’ll adjust the layout for you.
          </p>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-center text-slate-600 text-sm">
            Choose the option that matches your device. You can change this later from the menu.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setDeviceMode('desktop')}
              className="group flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-slate-200 hover:border-blue-600 hover:bg-blue-50 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <span className="text-5xl" aria-hidden>🖥️</span>
              <span className="font-bold text-slate-800 text-lg">Desktop / Laptop</span>
              <span className="text-xs text-slate-500 text-center">
                Sidebar navigation, compact tables, keyboard-friendly
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDeviceMode('mobile')}
              className="group flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-slate-200 hover:border-blue-600 hover:bg-blue-50 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <span className="text-5xl" aria-hidden>📱</span>
              <span className="font-bold text-slate-800 text-lg">Mobile / Tablet</span>
              <span className="text-xs text-slate-500 text-center">
                Larger tap targets, slide-out menu, bottom shortcuts
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
