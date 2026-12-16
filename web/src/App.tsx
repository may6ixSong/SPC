import { Navigate, Route, Routes } from 'react-router-dom';
import { Box } from '@mui/material';
import { ProjectListPage } from '@/pages/ProjectListPage';
import { ProjectInfoPage } from '@/pages/ProjectInfoPage';
import { LibertyGeneratorPage } from '@/pages/liberty/LibertyGeneratorPage';
import { AppShell } from '@/components/layout/AppShell';
import { Toast } from '@/components/common/Toast';
import { T } from '@/theme/tokens';

/**
 * SIREN HPC 라우트 — 과제 주소는 OA와 같은 `/projects/:projectId`(id도 OA 과제 id).
 * 도구는 `/projects/:projectId/tools/<tool key>` 아래에 둔다(config/tools.ts).
 */
export default function App() {
  return (
    <>
      <Toast />
      <Routes>
        <Route path="/" element={<ProjectListPage />} />
        <Route path="/projects" element={<Navigate to="/" replace />} />
        <Route path="/projects/:projectId" element={<ProjectInfoPage />} />
        <Route path="/projects/:projectId/tools/liberty" element={<LibertyGeneratorPage />} />
        <Route path="*" element={<AppShell><Box sx={{ p: '40px', textAlign: 'center', color: T.dm }}>Page not found.</Box></AppShell>} />
      </Routes>
    </>
  );
}
