import type { SvgIconComponent } from '@mui/icons-material';
import LibraryBooksOutlined from '@mui/icons-material/LibraryBooksOutlined';

/**
 * HPC Design Data 도구 목록 — 왼쪽 메뉴·Project Information 카드가 이 목록을 그린다.
 * 도구마다: frontend(화면, 이 저장소 web/) · backend(API) · CLI(실제 작업) 세 조각으로 만든다(docs/architecture.md).
 */
export interface HpcTool {
  key: string;
  name: string;
  description: string;
  /** 화면에서 보이는 짧은 입력·출력 요약 */
  inputs: string;
  outputs: string;
  Icon: SvgIconComponent;
  ready: boolean;
}

export const HPC_TOOLS: HpcTool[] = [
  {
    key: 'liberty',
    name: 'Liberty Generator',
    description: 'Generate liberty (.lib) files for an analog IP from PDK/DK, DBS simulation output and the Port List, then convert them to .db.',
    inputs: 'PDK/DK .lib* · DBS .mt0 · Port List .xlsx',
    outputs: '.lib · .db',
    Icon: LibraryBooksOutlined,
    ready: true,
  },
];
