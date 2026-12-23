import React from 'react';
import { HospitalProvider, useHospital } from './context/HospitalContext';
import { Navbar } from './components/Navbar';
import { DashboardModule } from './modules/DashboardModule';
import { SchedulingModule } from './modules/SchedulingModule';
import { ImagingModule } from './modules/ImagingModule';
import { ReportsModule } from './modules/ReportsModule';
import { PatientsModule } from './modules/PatientsModule';
import { AnalyticsModule } from './modules/AnalyticsModule';
import { PatientSelectionPage } from './components/PatientSelectionPage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full text-center space-y-3 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Something went wrong</h2>
            <p className="text-xs text-slate-500">{this.state.message}</p>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              Reset Demo Data &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const MainShell: React.FC = () => {
  const { activeModule, activePatientToken } = useHospital();

  if (activePatientToken) {
    return <PatientSelectionPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Navbar />
      <main className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-6">
        {activeModule === 'dashboard' && <DashboardModule />}
        {activeModule === 'scheduling' && <SchedulingModule />}
        {activeModule === 'imaging' && <ImagingModule />}
        {activeModule === 'reports' && <ReportsModule />}
        {activeModule === 'patients' && <PatientsModule />}
        {activeModule === 'analytics' && <AnalyticsModule />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <HospitalProvider>
        <MainShell />
      </HospitalProvider>
    </ErrorBoundary>
  );
}

export default App;
