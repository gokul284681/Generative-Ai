import React, { Suspense, lazy } from 'react';
import { AppShell } from './components/AppShell';
import { UniverseProvider, useUniverse } from './context/UniverseContext';

const DashboardScreen = lazy(() =>
  import('./screens/DashboardScreen').then((m) => ({ default: m.DashboardScreen })),
);
const BatchCommandScreen = lazy(() =>
  import('./screens/BatchCommandScreen').then((m) => ({ default: m.BatchCommandScreen })),
);
const AIDocWorkspaceScreen = lazy(() =>
  import('./screens/AIDocWorkspaceScreen').then((m) => ({ default: m.AIDocWorkspaceScreen })),
);
const QCReviewScreen = lazy(() =>
  import('./screens/QCReviewScreen').then((m) => ({ default: m.QCReviewScreen })),
);
const AIAssistantAndAchievementsScreen = lazy(() =>
  import('./screens/AIAssistantAndAchievementsScreen').then((m) => ({
    default: m.AIAssistantAndAchievementsScreen,
  })),
);
const SubmissionsScreen = lazy(() =>
  import('./screens/SubmissionAndUploadScreens').then((m) => ({ default: m.SubmissionsScreen })),
);
const CreateSubmissionScreen = lazy(() =>
  import('./screens/SubmissionAndUploadScreens').then((m) => ({ default: m.CreateSubmissionScreen })),
);
const UploadCentreScreen = lazy(() =>
  import('./screens/SubmissionAndUploadScreens').then((m) => ({ default: m.UploadCentreScreen })),
);
const ExceptionsScreen = lazy(() =>
  import('./screens/OperationsAndUnderwritingScreens').then((m) => ({ default: m.ExceptionsScreen })),
);
const UnderwritingScreen = lazy(() =>
  import('./screens/OperationsAndUnderwritingScreens').then((m) => ({ default: m.UnderwritingScreen })),
);
const ApprovalCentreScreen = lazy(() =>
  import('./screens/OperationsAndUnderwritingScreens').then((m) => ({ default: m.ApprovalCentreScreen })),
);
const WorkflowDesignerScreen = lazy(() =>
  import('./screens/WorkflowAnalyticsAdminScreens').then((m) => ({ default: m.WorkflowDesignerScreen })),
);
const AnalyticsScreen = lazy(() =>
  import('./screens/WorkflowAnalyticsAdminScreens').then((m) => ({ default: m.AnalyticsScreen })),
);
const AdminAuditScreen = lazy(() =>
  import('./screens/WorkflowAnalyticsAdminScreens').then((m) => ({ default: m.AdminAuditScreen })),
);

const ScreenRouter: React.FC = () => {
  const { activeScreen } = useUniverse();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'batch_centre':
        return <BatchCommandScreen />;
      case 'ai_workspace':
        return <AIDocWorkspaceScreen />;
      case 'qc_review':
        return <QCReviewScreen />;
      case 'ai_assistant':
        return <AIAssistantAndAchievementsScreen initialTab="assistant" />;
      case 'achievements':
        return <AIAssistantAndAchievementsScreen initialTab="achievements" />;
      case 'submissions':
        return <SubmissionsScreen />;
      case 'create_submission':
        return <CreateSubmissionScreen />;
      case 'upload_centre':
        return <UploadCentreScreen />;
      case 'exceptions':
        return <ExceptionsScreen />;
      case 'underwriting':
        return <UnderwritingScreen />;
      case 'approval_centre':
        return <ApprovalCentreScreen />;
      case 'workflow_designer':
        return <WorkflowDesignerScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'admin_audit':
        return <AdminAuditScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  return (
    <Suspense
      fallback={
        <div className="bento-card p-8 text-center text-xs font-semibold text-[var(--text-muted)]">
          Loading workspace module...
        </div>
      }
    >
      {renderScreen()}
    </Suspense>
  );
};

export function App() {
  return (
    <UniverseProvider>
      <AppShell>
        <ScreenRouter />
      </AppShell>
    </UniverseProvider>
  );
}

export default App;
