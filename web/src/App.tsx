import { Navigate, Route, Routes } from 'react-router-dom';
import { Box } from '@mui/material';
import { ProjectListPage } from '@/pages/ProjectListPage';
import { ProjectInfoPage } from '@/pages/ProjectInfoPage';
import { LibertyGeneratorPage } from '@/pages/liberty/LibertyGeneratorPage';
import { AppShell } from '@/components/layout/AppShell';
import { Toast } from '@/components/common/Toast';
import { ProjectGate } from '@/app/ProjectGate';
import { T } from '@/theme/tokens';

/**
 * SIREN HPC 라우트 — 과제 주소는 `/projects/:projectId`(HPC backend의 과제 slug).
 * 과제 안 화면은 전부 ProjectGate(멤버 확인)를 지난다. 도구는 `/projects/:projectId/tools/<tool key>`.
 */
export default function App() {
  return (
    <>
      <Toast />
      <Routes>
        <Route path="/" element={<ProjectListPage />} />
        <Route path="/projects" element={<Navigate to="/" replace />} />
        <Route path="/projects/:projectId" element={<ProjectGate />}>
          <Route index element={<ProjectInfoPage />} />
          <Route path="tools/liberty" element={<LibertyGeneratorPage />} />
        </Route>
        <Route path="*" element={<AppShell><Box sx={{ p: '40px', textAlign: 'center', color: T.dm }}>페이지를 찾을 수 없습니다.</Box></AppShell>} />
      </Routes>
    </>
  );
}
