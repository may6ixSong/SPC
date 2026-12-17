import type { ProjectDto } from '../types';

/**
 * 목업 과제 — HPC backend가 OA에서 읽어 와 주는 모양. 이름·코드는 가명이다.
 * 멤버 판정은 backend 몫이라 화면 DTO에는 없다. 목업은 `members`를 따로 들고 판정만 흉내 낸다:
 * 로그인 사용자(VITE_DEV_USER, 기본 sdp.op)는 앞의 세 과제의 멤버이고, 마지막 과제는 멤버가 아니다
 * (목록에 안 보이고, 주소로 들어오면 403 화면).
 */
const at = '2026-09-01T09:00:00Z';
export interface MockProject extends ProjectDto { members: string[] }

export function mockProjects(me: string): MockProject[] {
  const P = (slug: string, code: string, name: string, members: string[]): MockProject => ({ slug, code, name, createdAt: at, updatedAt: at, members });
  return [
    P('s5kjmbsp03-evt1', 'S5KJMBSP03', '50MP Mobile CIS EVT1', [me, 'jh.park', 'sy.lee']),
    P('s5kjmbsp03-evt0', 'S5KJMBSP03', '50MP Mobile CIS EVT0', [me, 'jh.park', 'mk.choi']),
    P('s5kgn5xa01-evt0', 'S5KGN5XA01', '200MP Flagship CIS EVT0', [me, 'mk.choi']),
    P('s5kat8vb02-cs', 'S5KAT8VB02', '8MP Automotive CIS CS', ['mk.choi', 'sy.lee']),
  ];
}
