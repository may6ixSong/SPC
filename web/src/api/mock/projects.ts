import type { OaProject } from '../oaApi';

const DAY = 86_400_000;
const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
function milestones(shiftDays = 0) {
  const t = Date.now() + shiftDays * DAY;
  const spans: [string, number, number][] = [['KO', -140, -112], ['ML1', -112, -84], ['AR', -84, -63], ['ML2', -63, -21], ['ML3', -21, 14],
    ['MDR', 14, 35], ['ML4', 35, 70], ['FDR', 70, 91], ['MTO', 91, 112], ['Fab out', 112, 175]];
  return spans.map(([name, a, b], i) => ({ id: `ms${i}`, name, start: iso(t + a * DAY), end: iso(t + b * DAY) }));
}
const depts = ['Analog', 'Digital', 'APS', 'PI/PD', 'Solution', 'PTE'].map((name, i) => ({ id: `d${i}`, name }));

/** OA 개발 DB의 가이드 시나리오와 같은 과제들(가명) */
export const MOCK_PROJECTS: OaProject[] = [
  { _id: 'p-evt1', name: '50MP Mobile CIS', code: 'S5KJMBSP03', projectCode: 'S5KJMBS', verOpt: 'P03', revision: 'EVT1', status: 'ACTIVE', milestones: milestones(), departments: depts, mine: true },
  { _id: 'p-evt0', name: '50MP Mobile CIS', code: 'S5KJMBSP03', projectCode: 'S5KJMBS', verOpt: 'P03', revision: 'EVT0', status: 'ACTIVE', milestones: milestones(-400), departments: depts, mine: true },
  { _id: 'p-gn5', name: '200MP Flagship CIS', code: 'S5KGN5XA01', projectCode: 'S5KGN5X', verOpt: 'A01', revision: 'EVT0', status: 'ACTIVE', milestones: milestones(60), departments: depts.slice(0, 3), mine: true },
  { _id: 'p-auto', name: '8MP Automotive CIS', code: 'S5KAT8VB02', projectCode: 'S5KAT8V', verOpt: 'B02', revision: 'CS', status: 'ACTIVE', milestones: milestones(30), departments: depts.slice(1, 4), mine: false },
];
