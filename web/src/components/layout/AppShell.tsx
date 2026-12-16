import { ReactNode, useMemo, useState } from 'react';
import { Box, Divider, InputBase, ListSubheader, Menu, MenuItem, Popover } from '@mui/material';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import CheckIcon from '@mui/icons-material/CheckRounded';
import ChevronDownIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import ArrowRightIcon from '@mui/icons-material/ArrowForwardRounded';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import SearchIcon from '@mui/icons-material/SearchRounded';
import PersonIcon from '@mui/icons-material/PersonOutlineRounded';
import OpenInNewIcon from '@mui/icons-material/OpenInNewRounded';
import { useAuth } from '@/app/AuthProvider';
import { OaProject, useOaProjects } from '@/api/oaApi';
import { useThemeMode } from '@/theme/ThemeModeContext';
import { APP_MIN, FONT_LOGO, FONT_MONO, T } from '@/theme/tokens';
import { SirenMark } from '@/components/common/SirenMark';
import { Footer } from './Footer';
import { ProjectDrawer } from './ProjectDrawer';
import {
  menuItemSx, menuListSx, menuPaperSx, menuRootSlotProps, NAV, NAV_BRAND_VARS, navButtonSx, navIconButtonSx, navOutlineButtonSx, navSepSx, navUtilitySx,
} from './appBarStyle';

const OA_WEB = import.meta.env.SIREN_OA_WEB || '';

/**
 * SIREN HPC app bar — OA SIREN(`SensorDesiginWorkflow/web` AppShell)과 같은 모양·같은 자리.
 *
 *   과제 밖:  [◆][SIREN][HPC]                                       [↗ SIREN OA] │ User Guide │ 👤 이름 ▾  CONFIDENTIAL
 *   과제 안:  [◆][SIREN][HPC] │ [과제 ▾] [⚙] │ Design Data            (오른쪽 같음)
 *
 * - 과제 목록은 OA에서 읽는다(OA가 정본 — HPC는 과제를 만들거나 고치지 않는다). 과제 드롭다운도 같은 목록이다.
 * - ⚙ = 이 과제의 Project Information(HPC 쪽 개요).
 * - Design Data = HPC에서 설계 data를 다루는 도구들(첫 번째: Liberty Generator). 왼쪽 메뉴가 도구 목록이다.
 * - `SIREN OA ↗` = 같은 과제를 OA SIREN에서 연다(새 탭). OA의 My Assignment 자리에 둔다.
 */
export function AppShell({ drawer, children }: { drawer?: false; children: ReactNode }) {
  const { projectId } = useParams<{ projectId?: string }>();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: projects } = useOaProjects();
  const current = projectId ? projects?.find((p) => p._id === projectId) : undefined;

  const seg = projectId ? (pathname.split('/')[3] ?? '') : null;
  const onInfo = seg === '';
  const onTools = seg === 'tools';
  const oaHref = OA_WEB ? `${OA_WEB}${current ? `/projects/${current._id}` : '/'}` : undefined;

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
          aria-label="SIREN HPC home"
          title="Projects"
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
              to={`/projects/${current._id}`}
              aria-label="Project Information"
              title="Project Information"
              aria-current={onInfo ? 'page' : undefined}
              sx={{ ...navIconButtonSx(onInfo), ml: '4px' }}
            >
              <SettingsIcon sx={{ fontSize: 16 }} aria-hidden />
            </Box>
            <Box sx={navSepSx} />
            <Box component={Link} to={`/projects/${current._id}/tools/liberty`} aria-current={onTools ? 'page' : undefined} sx={navButtonSx(onTools)}>
              Design Data
            </Box>
          </>
        )}

        <Box sx={{ flex: 1, minWidth: '12px' }} />

        <Box
          component="a"
          href={oaHref}
          target="_blank"
          rel="noopener noreferrer"
          title={current ? 'Open this project in SIREN OA' : 'Open SIREN OA'}
          sx={{ ...navOutlineButtonSx(false), mr: '4px' }}
        >
          <OpenInNewIcon sx={{ fontSize: 14 }} aria-hidden />
          SIREN OA
        </Box>
        <Box sx={navSepSx} />
        <Box component="button" type="button" sx={navUtilitySx} title="User Guide (coming soon)">User Guide</Box>
        <Box sx={navSepSx} />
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

/** app bar 과제 드롭다운 — OA와 같다: 검색 · 같은 제품의 revision들 · 그 밖의 과제 · All projects. */
function ProjectMenu({ current, options, onSelect }: { current: OaProject; options: OaProject[]; onSelect: (id: string) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [q, setQ] = useState('');
  const close = () => { setAnchor(null); setQ(''); };
  const { same, others } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = options.filter((p) => !needle || `${p.name} ${p.revision} ${p.code}`.toLowerCase().includes(needle));
    const byRev = (a: OaProject, b: OaProject) => (b.revision ?? '').localeCompare(a.revision ?? '');
    return {
      same: list.filter((p) => p.name === current.name).sort(byRev),
      others: list.filter((p) => p.name !== current.name).sort((a, b) => a.name.localeCompare(b.name) || byRev(a, b)),
    };
  }, [options, current.name, q]);
  const open = Boolean(anchor);
  const item = (p: OaProject) => {
    const selected = p._id === current._id;
    return (
      <MenuItem key={p._id} selected={selected} onClick={() => { close(); if (!selected) onSelect(p._id); }} sx={{ ...menuItemSx(selected), minWidth: 300 }}>
        <RevChip>{p.revision || '—'}</RevChip>
        <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</Box>
        <Box component="span" sx={{ fontSize: 10.5, color: T.dm2, fontFamily: FONT_MONO, fontWeight: 400 }}>{p.code}</Box>
        <Box component="span" sx={{ width: 12, flex: '0 0 12px', display: 'grid', placeItems: 'center' }}>{selected && <CheckIcon sx={{ fontSize: 13 }} />}</Box>
      </MenuItem>
    );
  };
  const head = (label: string) => (
    <ListSubheader key={`h-${label}`} sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', color: T.dm2, lineHeight: '26px', pl: '12px', background: T.sf }}>
      {label.toUpperCase()}
    </ListSubheader>
  );
  return (
    <>
      <Box
        component="button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Select project"
        onClick={(e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ ...navButtonSx(open), gap: '6px', flex: '0 1 auto', minWidth: 0, fontWeight: 700, color: NAV.white }}
      >
        <Box component="span" sx={{ minWidth: 0, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: '16px' }}>{current.name}</Box>
        {current.revision && <RevChip onNav>{current.revision}</RevChip>}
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
              placeholder="Search projects"
              sx={{ width: '100%', height: 28, fontSize: 12, pl: '28px', pr: '8px', border: `1px solid ${T.ln2}`, borderRadius: '4px', background: T.sf, '&.Mui-focused': { borderColor: T.pr } }}
            />
          </Box>
        </Box>
        {same.length > 0 && head(current.name)}
        {same.map(item)}
        {others.length > 0 && head('Other projects')}
        {others.map(item)}
        <Divider sx={{ my: '4px !important' }} />
        <MenuItem component={Link} to="/" onClick={close} sx={{ ...menuItemSx(), fontWeight: 600, color: T.pr }}>
          All projects
          <ArrowRightIcon sx={{ fontSize: 13 }} aria-hidden />
        </MenuItem>
      </Menu>
    </>
  );
}

/** 사용자 메뉴 — OA ProfileButton과 같은 모양. 초안은 Theme만 둔다(언어는 영어 UI 하나). */
function ProfileButton() {
  const user = useAuth();
  const { mode, setMode } = useThemeMode();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [sub, setSub] = useState(false);
  const open = Boolean(anchorEl);
  const close = () => { setAnchorEl(null); setSub(false); };
  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={(e: React.MouseEvent<HTMLElement>) => setAnchorEl(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={user.department}
        sx={{
          display: 'inline-flex', alignItems: 'center', gap: '6px', height: 32, px: '8px', flex: '0 0 auto', borderRadius: '4px', border: 'none', cursor: 'pointer',
          fontFamily: 'inherit', background: open ? NAV.activeBg : 'transparent', transition: 'background-color .15s', '&:hover': { background: open ? NAV.activeBg : NAV.hoverBg },
        }}
      >
        <Box component="span" aria-hidden sx={{ display: 'grid', color: NAV.icon }}><PersonIcon sx={{ fontSize: 16 }} /></Box>
        <Box component="span" sx={{ fontSize: 12, fontWeight: 500, color: NAV.userName, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user.name}
        </Box>
        <Box component="span" aria-hidden sx={{ display: 'grid', color: open ? NAV.active : NAV.userChevron }}><ChevronDownIcon sx={{ fontSize: 14 }} /></Box>
      </Box>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={close}
        transitionDuration={0}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ root: menuRootSlotProps, paper: { sx: { ...menuPaperSx, width: 170, py: '4px', overflow: 'visible' } } }}
      >
        <Box role="menu" sx={{ position: 'relative' }} onMouseLeave={() => setSub(false)}>
          <Box role="menuitem" onMouseEnter={() => setSub(true)} onClick={() => setSub((v) => !v)} sx={{ ...menuItemSx(sub), justifyContent: 'space-between' }}>
            Theme
            <ChevronRightIcon sx={{ fontSize: 14 }} />
          </Box>
          {sub && (
            <Box sx={{ position: 'absolute', right: '100%', top: 0, mr: '4px', width: 120, py: '4px', ...menuPaperSx, mt: 0 }}>
              {(['light', 'dark'] as const).map((m) => (
                <Box key={m} role="menuitem" onClick={() => { setMode(m); close(); }} sx={menuItemSx(mode === m)}>
                  {m === 'light' ? 'Light' : 'Dark'}
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Popover>
    </>
  );
}
