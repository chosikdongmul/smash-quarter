'use strict';
// 직업·기술 목록, 아이콘, 기술 공용 상태와 도구 (SK 등록부)

// ================= 직업과 기술 =================
const ICON = {
  radiant: '<path d="M12 1.5 L14 5 V16 H10 V5 Z" fill="currentColor" stroke="none"/><path d="M7 16.5 H17 M12 17 V22.5" stroke-width="2.2" stroke-linecap="round"/><path d="M3 4 L6 6 M21 4 L18 6 M2 10 H5 M22 10 H19" stroke-width="1.6" stroke-linecap="round"/>',
  graviton: '<circle cx="12" cy="12" r="10" stroke-width="1.6"/><path d="M12 2.5 L20.2 16.7 H3.8 Z M12 21.5 L3.8 7.3 H20.2 Z" stroke-width="1.3"/><rect x="10" y="9" width="4" height="4" fill="currentColor" stroke="none"/><rect x="5.5" y="4" width="2.4" height="2.4" fill="currentColor" stroke="none"/><rect x="16.5" y="5" width="2.4" height="2.4" fill="currentColor" stroke="none"/>',
  mecha: '<rect x="8" y="3" width="8" height="7" rx="1" fill="currentColor" stroke="none"/><rect x="3.5" y="4" width="3.5" height="3.5" fill="currentColor" stroke="none"/><rect x="17" y="4" width="3.5" height="3.5" fill="currentColor" stroke="none"/><path d="M4.5 8 V14 M19.5 8 V14 M10 10 L8.5 21 M14 10 L15.5 21 M6.5 21 H10.5 M13.5 21 H17.5" stroke-width="2" stroke-linecap="round"/><rect x="10" y="5" width="4" height="1.4" fill="#1b2030" stroke="none"/>',
  heavenfall: '<path d="M2 21 L22 3" stroke-width="2.4" stroke-linecap="round"/><path d="M5 22 L8 17 L6 14 M14 22 L12 17 L15 13 M19 21 L17 16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  shuriken: '<path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="#222" stroke="none"/>',
  issen: '<path d="M3 17 L21 6" stroke-width="2.6" stroke-linecap="round"/><path d="M3 13 L12 8 M8 20 L19 13" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>',
  assassin: '<path d="M5 14 L19 22 M19 14 L5 22" stroke-width="2.6" stroke-linecap="round"/><path d="M12 2 V10 M9 7 L12 10 L15 7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  finalhit: '<circle cx="12" cy="12" r="8" stroke-width="2.2" stroke-dasharray="5 3"/><path d="M8 16 L16 8" stroke-width="2.6" stroke-linecap="round"/>',
  tag: '<rect x="7" y="2.5" width="10" height="19" rx="1" fill="currentColor" stroke="none"/><path d="M12 6 V18 M9.5 9 H14.5" stroke="#c22" stroke-width="1.8" stroke-linecap="round"/>',
  shadow: '<circle cx="8" cy="7" r="3" fill="currentColor" stroke="none" opacity=".55"/><circle cx="16" cy="7" r="3" fill="currentColor" stroke="none" opacity=".55"/><circle cx="12" cy="10" r="3.4" fill="currentColor" stroke="none"/><path d="M5 22 Q12 11 19 22 Z" fill="currentColor" stroke="none"/>',
  mega: '<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M12 2.5a9.5 9.5 0 1 1 -9.2 7.1" stroke-width="2.6" stroke-linecap="round"/><path d="M1.5 6.5l1.3 3.1 3.1-1.3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  wind: '<path d="M14 4 Q22 12 14 20 Q18 12 14 4z" fill="currentColor" stroke="none"/><path d="M2 8h9M4 12h8M2 16h9" stroke-width="2" stroke-linecap="round"/>',
  crusher: '<path d="M12 21 L3 6 Q12 1 21 6z" fill="currentColor" stroke="none" opacity=".45"/><path d="M12 21 L3 6 M12 21 L21 6" stroke-width="2" stroke-linecap="round"/><path d="M12 4 l1.4 3.2 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z" fill="currentColor" stroke="none"/>',
  dragon: '<path d="M4 20 Q3 11 9 7 L7 3 L12 6 L17 3 L15 7 Q21 11 20 20 Q16 15 12 17 Q8 15 4 20z" fill="currentColor" stroke="none"/><circle cx="9.6" cy="11" r="1.1" fill="#1b2030" stroke="none"/><circle cx="14.4" cy="11" r="1.1" fill="#1b2030" stroke="none"/>',
  slash: '<path d="M3 19 Q10 3 21 5 Q12 7 6 20z" fill="currentColor" stroke="none"/>',
  leap: '<path d="M12 2v11" stroke-width="2.6" stroke-linecap="round"/><path d="M7 9l5 6 5-6" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M2 20h20M4 17l-2-2M20 17l2-2" stroke-width="2" stroke-linecap="round"/>',
  charge: '<path d="M2 12h11" stroke-width="2.4" stroke-linecap="round"/><path d="M2 7h7M2 17h7" stroke-width="1.8" stroke-linecap="round"/><path d="M12 4l9 8-9 8z" fill="currentColor" stroke="none"/>',
  whirl: '<path d="M10 12a2 2 0 1 1 4 0a4 4 0 1 1 -8 0a6 6 0 1 1 12 0a8 8 0 1 1 -16 0" stroke-width="2" stroke-linecap="round"/>',
  fireball: '<circle cx="14" cy="10" r="6" fill="currentColor" stroke="none"/><path d="M9 14 L3 21 M11.5 16 L7 22 M8 11 L2 16" stroke-width="2" stroke-linecap="round"/>',
  lightning: '<path d="M13 2 L5 13 h6 l-2 9 l9-12 h-6 l3-8z" fill="currentColor" stroke="none"/>',
  meteor: '<circle cx="15" cy="15" r="5.5" fill="currentColor" stroke="none"/><path d="M3 3 L11 11 M3 9.5 L9.5 12.5 M9.5 3 L12.5 9.5" stroke-width="2" stroke-linecap="round"/>',
  blackhole: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)" stroke-width="1.8"/>',
  mgun: '<rect x="2" y="9" width="14" height="5" rx="1" fill="currentColor" stroke="none"/><rect x="16" y="10.5" width="6" height="2" fill="currentColor" stroke="none"/><rect x="5" y="14" width="4" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M10 6h2M14 6h2M18 6h2" stroke-width="2"/>',
  shotgun: '<rect x="2" y="10" width="20" height="3.2" rx="1" fill="currentColor" stroke="none"/><path d="M3 13 l-1 6 h4 l2-6z" fill="currentColor" stroke="none"/><rect x="11" y="13" width="5" height="2.6" fill="currentColor" stroke="none"/>',
  launcher: '<rect x="2" y="9" width="12" height="6" rx="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="7" r="3" fill="currentColor" stroke="none"/><path d="M5 15v5" stroke-width="2.6" stroke-linecap="round"/><path d="M15 12 q2 -2 2 -3" stroke-width="1.6"/>',
  rocket: '<g transform="rotate(45 12 12)"><path d="M12 2 c3 3 3 9 3 13 h-6 c0 -4 0 -10 3 -13z" fill="currentColor" stroke="none"/><path d="M9 12 l-3 5 h3z M15 12 l3 5 h-3z" fill="currentColor" stroke="none"/><path d="M10.5 16.5 h3 l-1.5 5z" fill="#ff7a2f" stroke="none"/></g>',
  sniper: '<rect x="1" y="10" width="22" height="2.4" fill="currentColor" stroke="none"/><rect x="7" y="6.4" width="7" height="2.4" rx="1" fill="currentColor" stroke="none"/><path d="M4 12.4 l-1.5 6 h3 l2.5-6z" fill="currentColor" stroke="none"/><path d="M15 12.4 l-1.5 5M17 12.4 l1.5 5" stroke-width="1.4"/>',
  bazooka: '<rect x="2" y="8" width="17" height="6" rx="1.5" fill="currentColor" stroke="none"/><path d="M19.5 6.5v9" stroke-width="2.4"/><path d="M21.5 11h1.8" stroke-width="2.4" stroke-linecap="round"/><rect x="7" y="14" width="3" height="5" rx="1" fill="currentColor" stroke="none"/>',
  qbomb: '<path d="M12 1.5 l1.4 4 h7 v1.8 l-7 1.4 -0.6 3 h-1.6 l-0.6-3 -7-1.4 v-1.8 h7z" fill="currentColor" stroke="none"/><ellipse cx="12" cy="18" rx="2.6" ry="4" fill="currentColor" stroke="none"/>',
  gatling: '<rect x="3" y="7" width="11" height="7" rx="1.5" fill="currentColor" stroke="none"/><path d="M14 8.5h8M14 10.5h8M14 12.5h8" stroke-width="1.4"/><path d="M8.5 14v4M5 21l3.5-3 3.5 3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  flamer: '<path d="M12 22c-4.5 0-7-3-7-6.5 0-4 3.5-5.5 3.5-9.5 2.5 1.5 3.5 3.5 3.5 5.5 1-1 1.5-2.5 1.5-4 3 2.5 5.5 5 5.5 8.5 0 3.5-2.5 6-7 6z" fill="currentColor" stroke="none"/>',
  frost: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10" stroke-width="2" stroke-linecap="round"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  bloody: '<path d="M12 1.5v21M1.5 12h21M4.6 4.6l14.8 14.8M19.4 4.6L4.6 19.4" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none"/>',
  cosmic: '<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="9" stroke-width="1.6" stroke-dasharray="2.6 2.4"/><path d="M12 .8v2.6M12 20.6v2.6M.8 12h2.6M20.6 12h2.6" stroke-width="2" stroke-linecap="round"/>',
  satellite: '<rect x="9" y="2.5" width="6" height="5" rx="1" fill="currentColor" stroke="none"/><rect x="2" y="3.5" width="6" height="3" fill="currentColor" stroke="none" opacity=".7"/><rect x="16" y="3.5" width="6" height="3" fill="currentColor" stroke="none" opacity=".7"/><path d="M12 9.5v9" stroke-width="3.2" stroke-linecap="round"/><path d="M5 21.5h14" stroke-width="2" stroke-linecap="round"/>',
};
// 직업 등록부: 직업 파일(skills/warrior.js 등)이 defineClass로 자기 정보를 넣는다.
// 새 직업 = 새 파일 하나 + index.html FILES 목록에 한 줄. 자세한 건 README '직업 추가하기'
const CLASSES = {};
let CLASS_ORDER = 0;
function defineClass(id, def) {
  def.id = id;
  def.order = def.order ?? CLASS_ORDER++;
  for (const s of def.skills) s.lv = s.lv ?? 1;   // 이 캐릭터 레벨부터 쓸 수 있다 (meta.js)
  CLASSES[id] = def;
}
const BASIC = {};   // 직업별 기본 공격 (defineClass의 basic이 여기에 들어간다)
let cls = 'warrior', skills = [], cds = [0, 0, 0, 0, 0, 0], cdEls = [], slotCd = [];
let tool = 0, firing = false, started = false, pickerOpen = true;
// castQ: 클릭을 잠깐 기억해 두는 입력 버퍼 / castLock: 시전할 때 제자리에 멈추는 시간
let castQ = 0, castLock = 0;

function castAct(kind, dur = 0.35) {
  if (act && act.busy) return;
  startAct({ id: 'cast', dur, keepWp: kind === 'thrust', update: a => a.t < a.dur, pose(Q, a) {
    const k = a.t / a.dur, e = Math.sin(Math.min(1, k * 1.8) * Math.PI / 2) * (k > 0.7 ? (1 - k) / 0.3 : 1), ie = 1 - e;
    if (kind === 'thrust') { Q.arx = -1.6 * e + Q.arx * ie; Q.wp = 1.35 * e; Q.brx += 0.18 * e; Q.alx = 0.4 * e; }
    else if (kind === 'raise') { Q.arx = -2.9 * e + Q.arx * ie; Q.alx = -0.4 * e; Q.hx = -0.25 * e; Q.by += 0.05 * e; }
    else if (kind === 'both') { Q.arx = -2.9 * e + Q.arx * ie; Q.alx = -2.9 * e; Q.alz = -0.3 * e; Q.hx = -0.3 * e; }
    else if (kind === 'push') { Q.arx = -1.5 * e + Q.arx * ie; Q.alx = -1.5 * e; Q.alz = 0.45 * e; Q.brx -= 0.12 * e; }
    else if (kind === 'place') { Q.arx = -1.2 * e + Q.arx * ie; Q.brx += 0.3 * e; Q.by -= 0.1 * e; }
    else if (kind === 'roar') { Q.alz = -1.3 * e; Q.arz = 1.3 * e; Q.alx = 0.5 * e; Q.arx = 0.5 * e + Q.arx * ie; Q.hx = -0.45 * e; Q.brx -= 0.25 * e; Q.by -= 0.12 * e; Q.cape = 1.4; }
  } });
}
function tipPos() { return rig.tip.getWorldPosition(new V3()); }
const SK = {};

// 판 안 변형·진화 카드 등록 (game/cards.js가 씀). 직업 파일 맨 아래에서 부른다
const VARIANTS = {}, EVOS = [];
function defineVariants(id, list) { VARIANTS[id] = list; }
// o: { k, skill, name, desc, needPas(공용 카드 k) 또는 needSkill(열려 있어야 하는 기술 id), needText }
function defineEvo(o) { EVOS.push(o); }
