import { Box } from '@mui/material';
import { useLocation, useParams } from 'react-router-dom';
import { Empty, NavItem, Section, SideNavFrame } from './SideNav';
import { T } from '@/theme/tokens';
import { HPC_TOOLS } from '@/config/tools';

/**
 * 과제 안 왼쪽 메뉴 — OA Workspace 왼쪽 메뉴(SideNav 공용 부품)와 같은 규격.
 *
 *   Design Data  [⊟]
 *   Overview
 *   Tools             ← 묶음 제목 줄
 *     Liberty Generator
 *     (앞으로 HPC에서 설계 data를 다루는 도구가 여기에 늘어난다 — config/tools.ts)
 */
export function ProjectDrawer() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { pathname } = useLocation();
  const base = `/projects/${projectId}`;
  return (
    <SideNavFrame label="Design Data menu" title="Design Data">
      <NavItem to={base} on={pathname === base}>Overview</NavItem>
      <Section count={HPC_TOOLS.filter((t) => t.ready).length}>Tools</Section>
      {HPC_TOOLS.filter((t) => t.ready).map((t) => (
        <NavItem
          key={t.key}
          to={`${base}/tools/${t.key}`}
          on={pathname.startsWith(`${base}/tools/${t.key}`)}
          lead={<Box component="span" sx={{ display: 'grid', color: T.dm }}><t.Icon sx={{ fontSize: 15 }} /></Box>}
        >
          {t.name}
        </NavItem>
      ))}
      <Empty>More design-data tools will be added here.</Empty>
    </SideNavFrame>
  );
}
