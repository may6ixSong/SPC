import { ReactNode, useMemo, useState } from 'react';
import { Box, Divider, InputBase, Menu, MenuItem, Popover } from '@mui/material';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import CheckIcon from '@mui/icons-material/CheckRounded';
import ChevronDownIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ArrowRightIcon from '@mui/icons-material/ArrowForwardRounded';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import SearchIcon from '@mui/icons-material/SearchRounded';
import PersonIcon from '@mui/icons-material/PersonOutlineRounded';
import { useAuth } from '@/app/AuthProvider';
import { useProjects } from '@/api/projectApi';
import type { ProjectSummaryDto } from '@/api/types';
import { APP_MIN, FONT_LOGO, FONT_MONO, T } from '@/theme/tokens';
import { SirenMark } from '@/components/common/SirenMark';
import { Footer } from './Footer';
import { ProjectDrawer } from './ProjectDrawer';
import {
  menuItemSx, menuListSx, menuPaperSx, menuRootSlotProps, NAV, NAV_BRAND_VARS, navButtonSx, navIconButtonSx, navSepSx,
} from './appBarStyle';

/**
 * SIREN HPC app bar — OA SIREN(`SensorDesiginWorkflow/web` AppShell)과 같은 모양·같은 자리.
 *
 *   과제 밖:  [◆][SIREN][HPC]                                       👤 이름 ▾  CONFIDENTIAL
 *   과제 안:  [◆][SIREN][HPC] │ [과제 ▾] [⚙] │ Design Data            (오른쪽 같음)
 *
 * - 과제 목록은 HPC backend가 OA에서 읽어 준다(내가 멤버인 과제만). 과제 드롭다운도 같은 목록이다.
 * - ⚙ = 이 과제의 과제 정보. Design Data = HPC 도구들(왼쪽 메뉴가 도구 목록).
 * - OA로 가는 버튼은 두지 않는다 — HPC는 VM으로 접속하는 별도 망이라 OA 주소로 이동할 수 없다.
 * - 사용자 가이드는 app bar가 아니라 **도구 화면마다** 둔다(도구의 "가이드" 버튼).
 */
export function AppShell({ drawer, children }: { drawer?: false; children: ReactNode }) {
  const { projectId } = useParams<{ projectId?: string }>();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: projects } = useProjects();
  const current = projectId ? projects?.find((p) => p.slug === projectId) : undefined;

  const seg = projectId ? (pathname.split('/')[3] ?? '') : null;
  const onInfo = seg === '';
  const onTools = seg === 'tools';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: APP_MIN.width, minHeight: APP_MIN.height, overflow: 'hidden' }}>
      <Box
        component="header"
        sx={{
          ...NAV_BRAND_VARS,
          height: NAV.height, flex: `0 0 ${NAV.height}px`, display: 'flex', alignItems: 'center', gap: '2px', px: '16px',
          color: NAV.text, background: NAV.bg, borderBottom: `1px solid ${NAV.border}`, boxShadow: NAV.shadow, zIndex: 50,
          overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        <Box
          component={Link}
          to="/"
          aria-label="SIREN HPC 홈"
          title="과제 목록"
          sx={{
            display: 'flex', alignItems: 'center', gap: '7px', height: '100%', px: '8px', borderRadius: '4px', flex: '0 0 auto',
            textDecoration: 'none', color: 'inherit', transition: 'background-color .15s', '&:hover': { background: NAV.hoverBg },
          }}
        >
          <SirenMark size={22} />
          <Box component="span" sx={{ fontFamily: FONT_LOGO, fontSize: 18, fontWeight: 700, lineHeight: 1, color: NAV.white, letterSpacing: '1px', whiteSpace: 'nowrap' }}>
            SIREN
          </Box>
          {/* HPC 표시 — OA와 같은 화면이지만 어느 망의 SIREN인지 한눈에 구분되게 */}
          <Box component="span" sx={{
            fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700, letterSpacing: '.08em', lineHeight: '16px', px: '6px', borderRadius: '4px',
            color: '#8f86ff', background: 'rgba(108,107,255,0.14)', border: '1px solid rgba(108,107,255,0.45)',
          }}
          >
            HPC
          </Box>
        </Box>

        {current && (
          <>
            <Box sx={navSepSx} />
            <ProjectMenu current={current} options={projects ?? []} onSelect={(id) => navigate(`/projects/${id}`)} />
            <Box
              component={Link}
              to={`/projects/${current.slug}`}
              aria-label="과제 정보"
              title="과제 정보"
              aria-current={onInfo ? 'page' : undefined}
              sx={{ ...navIconButtonSx(onInfo), ml: '4px' }}
            >
              <SettingsIcon sx={{ fontSize: 16 }} aria-hidden />
            </Box>
            <Box sx={navSepSx} />
            <Box component={Link} to={`/projects/${current.slug}/tools/liberty`} aria-current={onTools ? 'page' : undefined} sx={navButtonSx(onTools)}>
              Design Data
            </Box>
          </>
        )}

        <Box sx={{ flex: 1, minWidth: '12px' }} />

        <ProfileButton />
        <Box sx={{
          ml: '6px', px: '6px', py: '2px', flex: '0 0 auto', borderRadius: '2px', border: `1px solid ${NAV.sep}`, background: NAV.confBg,
          fontSize: 9, fontWeight: 700, letterSpacing: '1px', lineHeight: '12px', color: NAV.confText,
        }}
        >
          CONFIDENTIAL
        </Box>
      </Box>

      <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {drawer === false || !projectId ? null : <ProjectDrawer />}
        <Box component="main" sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 }}>
          {children}
        </Box>
      </Box>
      <Footer />
    </Box>
  );
}

function RevChip({ children, onNav = false }: { children: ReactNode; onNav?: boolean }) {
  return (
    <Box component="span" sx={{
      fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600, lineHeight: '16px', padding: '0 6px', borderRadius: '4px', whiteSpace: 'nowrap', flex: '0 0 auto',
      ...(onNav ? { color: NAV.chipText, background: NAV.chipBg, border: `1px solid ${NAV.chipBorder}` } : { color: T.pr, background: T.prSoft, border: `1px solid ${T.prLine}` }),
    }}
    >
      {children}
    </Box>
  );
}

/** app bar 과제 드롭다운 — 검색 · 내 과제(멤버인 과제만) · 과제 목록으로. */
function ProjectMenu({ current, options, onSelect }: { current: ProjectSummaryDto; options: ProjectSummaryDto[]; onSelect: (slug: string) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState('');
  const close = () => { setAnchor(null); setQ(''); };
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return options.filter((p) => !needle || `${p.name} ${p.code}`.toLowerCase().includes(needle)).sort((a, b) => a.name.localeCompare(b.name));
  }, [options, q]);
  const open = Boolean(anchor);
  return (
    <>
      <Box
        component="button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="과제 선택"
        onClick={(e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ ...navButtonSx(open), gap: '6px', flex: '0 1 auto', minWidth: 0, fontWeight: 700, color: NAV.white }}
      >
        <Box component="span" sx={{ minWidth: 0, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: '16px' }}>{current.name}</Box>
        <RevChip onNav>{current.code}</RevChip>
        <Box component="span" aria-hidden sx={{ display: 'grid', color: open ? NAV.active : NAV.chevron, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>
          <ChevronDownIcon sx={{ fontSize: 15 }} />
        </Box>
      </Box>
      <Menu
        anchorEl={anchor}
        open={open}
        onClose={close}
        autoFocus={false}
        transitionDuration={0}
        slotProps={{ root: menuRootSlotProps, paper: { sx: { ...menuPaperSx, maxHeight: 480 } } }}
        MenuListProps={{ sx: menuListSx }}
      >
        <Box sx={{ px: '4px', pb: '4px', mb: '4px', borderBottom: `1px solid ${T.ln}` }} onKeyDown={(e) => e.stopPropagation()}>
          <Box sx={{ position: 'relative' }}>
            <Box component="span" aria-hidden sx={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', zIndex: 1, display: 'grid', color: T.dm2, pointerEvents: 'none' }}>
              <SearchIcon sx={{ fontSize: 14 }} />
            </Box>
            <InputBase
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="과제 검색"
              sx={{ width: '100%', height: 28, fontSize: 12, pl: '28px', pr: '8px', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, '&.Mui-focused': { borderColor: T.pr } }}
            />
          </Box>
        </Box>
        {list.map((p) => {
          const selected = p.slug === current.slug;
          return (
            <MenuItem key={p.slug} selected={selected} onClick={() => { close(); if (!selected) onSelect(p.slug); }} sx={{ ...menuItemSx(selected), minWidth: 320 }}>
              <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</Box>
              <Box component="span" sx={{ fontSize: 10.5, color: T.dm2, fontFamily: FONT_MONO, fontWeight: 400 }}>{p.code}</Box>
              <Box component="span" sx={{ width: 12, flex: '0 0 12px', display: 'grid', placeItems: 'center' }}>{selected && <CheckIcon sx={{ fontSize: 13 }} />}</Box>
            </MenuItem>
          );
        })}
        <Divider sx={{ my: '4px !important' }} />
        <MenuItem component={Link} to="/" onClick={close} sx={{ ...menuItemSx(), fontWeight: 600, color: T.pr }}>
          과제 목록
          <ArrowRightIcon sx={{ fontSize: 13 }} aria-hidden />
        </MenuItem>
      </Menu>
    </>
  );
}

/** 사용자 — 이름과 로그인 정보만 보여 준다(HPC는 사용자 설정을 저장하지 않으므로 테마·언어 메뉴가 없다). */
function ProfileButton() {
  const user = useAuth();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={(e: React.MouseEvent<HTMLElement>) => setAnchorEl(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={open}
        sx={{
          display: 'inline-flex', alignItems: 'center', gap: '6px', height: 32, px: '8px', flex: '0 0 auto', borderRadius: '4px', border: 'none', cursor: 'pointer',
          fontFamily: 'inherit', background: open ? NAV.activeBg : 'transparent', transition: 'background-color .15s', '&:hover': { background: open ? NAV.activeBg : NAV.hoverBg },
        }}
      >
        <Box component="span" aria-hidden sx={{ display: 'grid', color: NAV.icon }}><PersonIcon sx={{ fontSize: 16 }} /></Box>
        <Box component="span" sx={{ fontSize: 12, fontWeight: 500, color: NAV.userName, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user.name}
        </Box>
        <Box component="span" aria-hidden sx={{ display: 'grid', color: open ? NAV.active : NAV.userChevron }}><ChevronDownIcon sx={{ fontSize: 14 }} /></Box>
      </Box>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        transitionDuration={0}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ root: menuRootSlotProps, paper: { sx: { ...menuPaperSx, width: 220, p: '10px 12px' } } }}
      >
        <Box sx={{ fontSize: 13, fontWeight: 700, color: T.tx }}>{user.name}</Box>
        <Box sx={{ fontSize: 11.5, color: T.dm, fontFamily: FONT_MONO, mt: '2px' }}>{user.unixId}</Box>
        {user.dept && <Box sx={{ fontSize: 11.5, color: T.dm, mt: '2px' }}>{user.dept}</Box>}
      </Popover>
    </>
  );
}
