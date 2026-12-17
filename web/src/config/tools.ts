import type { SvgIconComponent } from '@mui/icons-material';
import LibraryBooksOutlined from '@mui/icons-material/LibraryBooksOutlined';

/**
 * HPC Design Data 도구 목록 — 왼쪽 메뉴·과제 정보 카드가 이 목록을 그린다.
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
  /** 도구 화면의 "가이드" 버튼이 새 창으로 여는 사용자 가이드(web/public 아래) */
  guide?: string;
  ready: boolean;
}

export const HPC_TOOLS: HpcTool[] = [
  {
    key: 'liberty',
    name: 'Liberty Generator',
    description: 'PDK/DK, DBS 시뮬레이션 결과, Port List로 analog IP의 liberty(.lib)를 만들고 .db로 변환합니다.',
    inputs: 'PDK/DK .lib* · DBS .mt0 · Port List .xlsx',
    outputs: '.lib · .db',
    Icon: LibraryBooksOutlined,
    guide: '/guides/liberty-generator.html',
    ready: true,
  },
];
