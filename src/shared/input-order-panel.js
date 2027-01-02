/**
 * Question-Synced Calculator Input Order Panel for CON4342 & CON4388
 * Zero inline event handlers (Event Delegation only), synced with startProgram / setPrompt / selectTopic / setAppMode.
 * Auto-hidden in Exam Mode (zero spoilers).
 */

const SUBJECT_SPECS = {
  con4342: {
    progs: {
      1: {
        title: 'Prog 1 · Q.1(b) 兩層土 Rankine 擋土牆',
        tabs: [
          {
            id: 'default',
            label: 'Soil 1 → Soil 2 (9 步)',
            steps: [
              { v: 'X', label: '地表附加載重 q', unit: 'kN/m²', matchSteps: [0] },
              { v: 'A', label: 'Soil 1 層厚 H₁', unit: 'm', matchSteps: [1] },
              { v: 'Y', label: 'Soil 1 乾重 γ_d1', unit: 'kN/m³', matchSteps: [2] },
              { v: 'C', label: 'Soil 1 凝聚力 c₁', unit: 'kPa', matchSteps: [3] },
              { v: 'B', label: "Soil 1 摩擦角 φ₁'", unit: '° → Disp', matchSteps: [4] },
              { v: 'A', label: 'Soil 2 層厚 H₂', unit: 'm', matchSteps: [9] },
              { v: 'Y', label: 'Soil 2 飽和重 γ_sat2', unit: '直抄自減9.81', matchSteps: [10] },
              { v: 'C', label: 'Soil 2 凝聚力 c₂', unit: 'kPa', matchSteps: [11] },
              { v: 'B', label: "Soil 2 摩擦角 φ₂'", unit: '° → Disp', matchSteps: [12] },
            ],
          },
        ],
      },
      2: {
        title: 'Prog 2 · Q.2 邊坡穩定性 Fellenius / Bishop',
        tabs: [
          {
            id: 'fellenius',
            label: 'Fellenius (D=0)',
            steps: [
              { v: 'C', label: "土壤凝聚力 c'", unit: 'kN/m²', matchSteps: [0] },
              { v: 'B', label: "內摩擦角 φ'", unit: '°', matchSteps: [1] },
              { v: 'D', label: '模式切換（Fellenius 輸 0）', unit: '0', matchSteps: [2] },
              { v: 'A', label: '↺ 條片底傾角 α（負角按 -）', unit: '° / AC完', matchSteps: [3] },
              { v: 'X', label: '↺ 條片重量 W（γbh，有超載+qb）', unit: 'kN/m', matchSteps: [4] },
              { v: 'X', label: '↺ 條片寬度 b', unit: 'm', matchSteps: [6] },
              { v: 'A', label: '↺ 條片水頭高度 h_w', unit: 'm → ↺下片', matchSteps: [7, 12] },
            ],
          },
          {
            id: 'bishop',
            label: 'Bishop (D=試算F)',
            steps: [
              { v: 'C', label: "土壤凝聚力 c'", unit: 'kN/m²', matchSteps: [0] },
              { v: 'B', label: "內摩擦角 φ'", unit: '°', matchSteps: [1] },
              { v: 'D', label: '模式切換（輸試算 F 如 1.2）', unit: 'Trial F', matchSteps: [2] },
              { v: 'A', label: '↺ 條片底傾角 α（負角按 -）', unit: '° / AC完', matchSteps: [3] },
              { v: 'X', label: '↺ 條片重量 W（γbh，有超載+qb）', unit: 'kN/m', matchSteps: [4] },
              { v: 'X', label: '↺ 條片寬度 b', unit: 'm', matchSteps: [6] },
              { v: 'A', label: '↺ 條片水頭高度 h_w', unit: 'm → ↺下片', matchSteps: [7, 12] },
            ],
          },
        ],
      },
      3: {
        title: 'Prog 3 · Q.4 淺基礎承載力與沉降一條龍',
        tabs: [
          {
            id: 'default',
            label: 'Part (a) 承載力 → Part (b) 沉降 (19 步)',
            steps: [
              { v: 'B', label: '基礎寬度 B', unit: 'm', matchSteps: [0] },
              { v: 'C', label: '基礎長度 L', unit: 'm', matchSteps: [1] },
              { v: 'D', label: '埋置深度 D_f', unit: 'm', matchSteps: [2] },
              { v: 'X', label: '地下水位深度 d_w', unit: 'm', matchSteps: [3] },
              { v: 'Y', label: '①/② 上層土乾重 γ_d', unit: '先乾後飽', matchSteps: [4] },
              { v: 'Y', label: '②/② 上層土飽和重 γ_sat', unit: '直抄自減9.81', matchSteps: [5] },
              { v: 'A', label: 'Terzaghi 係數 N_q', unit: '查表', matchSteps: [7] },
              { v: 'X', label: 'k_γ × N_γ（0.5×Nγ 或 0.4×Nγ）', unit: '乘積', matchSteps: [8] },
              { v: 'E', label: "c' × N_c（砂土輸 0）", unit: 'kPa', matchSteps: [9] },
              { v: 'X', label: '柱軸力 P → Disp Net FoS', unit: 'kN', matchSteps: [10] },
              { v: 'X', label: '【Part b】均佈基底荷載 q₀', unit: 'kPa', matchSteps: [15] },
              { v: 'A', label: '上層彈性模量 E_s', unit: 'kN/m²', matchSteps: [16] },
              { v: 'D', label: '①/② 泊松比 μ_s', unit: '先μ後α', matchSteps: [17] },
              { v: 'D', label: '②/② 剛性基礎係數 α_r', unit: 'Fig. Q.4(b)', matchSteps: [18] },
              { v: 'A', label: '基底以下砂/填土厚 H₁', unit: 'm', matchSteps: [20] },
              { v: 'D', label: '下層黏土厚度 H_c', unit: 'm', matchSteps: [21] },
              { v: 'Y', label: '黏土飽和重 γ_sat,clay', unit: 'kN/m³', matchSteps: [23] },
              { v: 'C', label: '黏土壓縮指數 C_c', unit: '-', matchSteps: [25] },
              { v: 'B', label: '初始孔隙比 e₀ → Disp S_c', unit: '-', matchSteps: [26] },
            ],
          },
        ],
      },
      4: {
        title: 'Prog 4 · Q.5 樁基礎（黏土 α 法 / 砂土 Meyerhof）',
        tabs: [
          {
            id: 'clay',
            label: '黏土 α 法 (C=0)',
            steps: [
              { v: 'D', label: '圓樁直徑 D（610mm 輸 0.61）', unit: 'm', matchSteps: [0] },
              { v: 'C', label: '土質切換：黏土 α 法輸 0', unit: '0', matchSteps: [1] },
              { v: 'X', label: '↺ 黏土層厚 ΔL（完層輸 0）', unit: 'm', matchHints: ['黏土第', '層厚'] },
              { v: 'C', label: '↺ 不排水剪力強度 c_u', unit: 'kPa', matchHints: ['c_u'] },
              { v: 'B', label: '↺ 黏附係數 α → ↺下層', unit: '-', matchHints: ['黏附係數'] },
              { v: 'X', label: '端承係數 N_c*（通常為 9）', unit: 'Chart Q.5', matchHints: ['N_c*'] },
              { v: 'X', label: '安全係數 FoS → Disp Q_all', unit: '如 3', matchHints: ['FoS'] },
            ],
          },
          {
            id: 'sand',
            label: '砂土 Meyerhof (C=K)',
            steps: [
              { v: 'D', label: '圓樁直徑 D（610mm 輸 0.61）', unit: 'm', matchSteps: [0] },
              { v: 'C', label: '土質切換：砂土輸 K 值', unit: '如 1.1', matchSteps: [1] },
              { v: 'B', label: "界面摩擦角比例 δ/φ'", unit: '如 0.8', matchHints: ['δ/φ'] },
              { v: 'X', label: '↺ 砂土層厚 ΔL（完層輸 0）', unit: 'm', matchHints: ['砂土第', '層厚'] },
              { v: 'Y', label: "↺ ①/② 有效土重 γ'", unit: 'kN/m³', matchHints: ["γ'"] },
              { v: 'Y', label: "↺ ②/② 內摩擦角 φ' → ↺下層", unit: '°', matchHints: ["φ'"] },
              { v: 'X', label: '端承係數 N_q*', unit: '如 150', matchHints: ['N_q*'] },
              { v: 'Y', label: '端承上限 q_lim（0=Meyerhof / 10000=港標）', unit: 'kPa', matchHints: ['q_lim'] },
              { v: 'X', label: '安全係數 FoS → Disp Q_all', unit: '如 3', matchHints: ['FoS'] },
            ],
          },
        ],
      },
      5: {
        title: "Prog 5 · Q.1(a) 三軸 CU 試驗 p'-q' 回歸",
        tabs: [
          {
            id: 'default',
            label: '每組試樣循環（輸 0 結算）',
            steps: [
              { v: 'X', label: '↺ 圍壓 σ₃（全部輸完按 0 結算）', unit: 'kPa / 0結算', matchHints: ['σ₃'] },
              { v: 'Y', label: '↺ 最大主應力差 (σ₁ − σ₃)', unit: 'kPa', matchHints: ['主應力差'] },
              { v: '?', label: '↺ 孔隙水壓 u → ↺下組試樣', unit: 'kPa', matchHints: ['孔隙水壓'] },
            ],
          },
        ],
      },
      6: {
        title: 'Prog 6 · Q.3 固結試驗（Root/Log-Time + 現場續算）',
        tabs: [
          {
            id: 'default',
            label: '試驗參數 (6 步) → 選用現場續算 (4 步)',
            steps: [
              { v: 'A', label: '試樣初始厚度 H₀', unit: 'mm', matchSteps: [0] },
              { v: 'B', label: '初始讀數 R₀', unit: 'mm', matchSteps: [1] },
              { v: 'C', label: '最終讀數 R_f', unit: 'mm', matchSteps: [2] },
              { v: 'D', label: '壓力增量 Δσ = σ₂ − σ₁', unit: 'kPa', matchSteps: [3] },
              { v: 'X', label: '排水面數 N_d（2=雙面 / 1=單面）', unit: '1 或 2', matchSteps: [4] },
              { v: 'Y', label: '正數=+√t₉₀ ｜ 負數=−t₅₀', unit: 'Root/Log', matchSteps: [5] },
              { v: 'A', label: '【續算】現場黏土層厚 H_field', unit: 'm', matchHints: ['H_field'] },
              { v: 'B', label: '現場附加壓力 Δp（只查時間輸 0）', unit: 'kPa', matchHints: ['Δp'] },
              { v: 'X', label: '現場排水路徑 H_dr,field', unit: 'm', matchHints: ['H_dr'] },
              { v: 'C', label: '↺ 目標固結度 U% 或負數 −S_t', unit: '% / -m', matchHints: ['U%'] },
            ],
          },
        ],
      },
      7: {
        title: 'Prog 7 · Q.3(b) 即時沉降 S_e + 2:1 固結沉降 S_c',
        tabs: [
          {
            id: 'default',
            label: 'Part (i) S_e → Part (ii) S_c (15 步)',
            steps: [
              { v: 'B', label: '基礎寬度 B', unit: 'm', matchSteps: [0] },
              { v: 'C', label: '基礎長度 L', unit: 'm', matchSteps: [1] },
              { v: 'X', label: '均佈荷載 q₀', unit: 'kPa', matchSteps: [2] },
              { v: 'A', label: '砂層彈性模量 E_s', unit: 'kPa', matchSteps: [3] },
              { v: 'D', label: '砂層泊松比 μ_s', unit: '-', matchSteps: [4] },
              { v: 'Y', label: '形狀係數 α / α_r → Disp S_e', unit: '查圖', matchSteps: [5] },
              { v: 'A', label: '【Part ii】地下水位深度 d_w', unit: 'm', matchSteps: [7] },
              { v: 'Y', label: '水位以上砂土乾重 γ_d', unit: 'kN/m³', matchSteps: [8] },
              { v: 'D', label: '基礎埋深 D_f', unit: 'm', matchSteps: [9] },
              { v: 'Y', label: '基底至黏土頂距離 H₁', unit: 'm', matchSteps: [10] },
              { v: '?', label: '水位以下砂土飽和重 γ_sat,sand', unit: 'kN/m³', matchSteps: [11] },
              { v: 'A', label: '黏土層厚度 H_c', unit: 'm', matchSteps: [12] },
              { v: '?', label: '黏土飽和重 γ_sat,clay', unit: 'kN/m³', matchSteps: [13] },
              { v: '?', label: '壓縮指數 C_c', unit: '-', matchHints: ['C_c'] },
              { v: '?', label: '初始孔隙比 e₀ → Disp S_c', unit: '-', matchHints: ['e₀'] },
            ],
          },
        ],
      },
    },
  },
  con4388: {
    progs: {
      1: {
        title: 'Prog 1 · B1 交通年增長率 r & 時空軌跡圖',
        tabs: [
          {
            id: 'm1',
            label: 'Mode 1：年增長率 r (%)',
            steps: [
              { v: 'A', label: '選擇模式：1 = 年增長率 r (%)', unit: '輸 1', matchSteps: [0] },
              { v: 'B', label: '起始年 AADT₁', unit: 'veh/day', matchSteps: [1] },
              { v: 'C', label: '目標年 AADT₂', unit: 'veh/day', matchSteps: [2] },
              { v: 'D', label: '相隔年數 n → Disp r (%)', unit: '年', matchSteps: [3] },
            ],
          },
          {
            id: 'm2',
            label: 'Mode 2：時空圖 (Ut/Us/q/k)',
            steps: [
              { v: 'A', label: '選擇模式：2 = 時空軌跡圖', unit: '輸 2', matchSteps: [0] },
              { v: 'X', label: '↺ 車輛車速 u_i（輸完按 0 結算）', unit: 'km/h / 0完', matchHints: ['車速'] },
              { v: '?', label: '平均車頭時距 Headway h̄', unit: 's → Flow', matchHints: ['Headway'] },
              { v: '?', label: '平均車頭間距 Spacing s̄', unit: 'm → Density', matchHints: ['Spacing'] },
            ],
          },
        ],
      },
      2: {
        title: 'Prog 2 · B2 停車視距 SSD / 凸形豎曲線 Crest',
        tabs: [
          {
            id: 'm1',
            label: 'Mode 1：SSD + 水平淨空 Ms',
            steps: [
              { v: 'A', label: '選擇模式：1 = SSD / Ms', unit: '輸 1', matchSteps: [0] },
              { v: 'B', label: '設計車速 v', unit: 'km/h', matchSteps: [1] },
              { v: 'C', label: '反應時間 t', unit: 's', matchSteps: [2] },
              { v: 'D', label: '縱向摩擦係數 f', unit: '-', matchSteps: [3] },
              { v: 'X', label: '坡度 G（小數！下坡3%輸 -0.03）', unit: '小數', matchSteps: [4] },
              { v: 'Y', label: '內車道半徑 R_v（不計 Ms 輸 0）', unit: 'm', matchHints: ['R_v'] },
            ],
          },
          {
            id: 'm2',
            label: 'Mode 2：凸形豎曲線 Crest',
            steps: [
              { v: 'A', label: '選擇模式：2 = 凸形豎曲線', unit: '輸 2', matchSteps: [0] },
              { v: 'B', label: '起始坡度 g₁（如 +3% 輸 3）', unit: '%', matchSteps: [10] },
              { v: 'C', label: '終止坡度 g₂（如 -4% 輸 -4）', unit: '%', matchSteps: [11] },
              { v: 'D', label: '豎曲線係數 K-value', unit: 'm/%', matchSteps: [12] },
              { v: 'X', label: 'PI 里程 CH（CH 0+950 輸 950）', unit: 'm', matchSteps: [13] },
              { v: 'Y', label: 'PI 高程 EL', unit: 'm', matchSteps: [14] },
              { v: 'A', label: '(iv) 司機視線高 h₁（如 1.1）', unit: 'm', matchSteps: [23] },
              { v: 'X', label: '障礙物高度 h₂（如 0.65）', unit: 'm', matchSteps: [24] },
              { v: 'Y', label: '要求停車視距 S → Disp L_min', unit: 'm', matchSteps: [25] },
            ],
          },
        ],
      },
      3: {
        title: 'Prog 3 · B3 路面設計荷載 HyD RD/GN042',
        tabs: [
          {
            id: 'default',
            label: 'AADT_b → AADT_d → C_v → C_n (9 步)',
            steps: [
              { v: 'A', label: '基準年雙向總 AADT_b', unit: 'veh/day', matchSteps: [0] },
              { v: 'B', label: '年增長率 r（%）', unit: '%', matchSteps: [1] },
              { v: 'C', label: '基準年至開通年數 m', unit: '年', matchSteps: [2] },
              { v: 'D', label: '慢線分配係數 P_s（1線=1, 2+線=0.65）', unit: '-', matchSteps: [4] },
              { v: 'X', label: '商用車比例 P_v（%）', unit: '%', matchSteps: [5] },
              { v: 'Y', label: '方向分配係數 D_s（雙向=0.55）', unit: '-', matchSteps: [6] },
              { v: 'C', label: '設計年期 n（柔性20 / 剛性40）', unit: '年', matchSteps: [8] },
              { v: 'X', label: '商用車破壞係數 CVDF', unit: '-', matchSteps: [10] },
              { v: 'Y', label: '橫向偏移係數 W_f → Disp C_n', unit: '0.9 / 1', matchSteps: [11] },
            ],
          },
        ],
      },
      4: {
        title: 'Prog 4 · B4(b) 排水管 Colebrook-White',
        tabs: [
          {
            id: 'default',
            label: '管道參數 → 多管循環 (4 步)',
            steps: [
              { v: 'A', label: '管道粗糙度 k_s（PVC 6E-5 / 砼 6E-4）', unit: 'm', matchSteps: [0] },
              { v: 'B', label: '運動黏度 ν（通常 1E-6）', unit: 'm²/s', matchSteps: [1] },
              { v: 'D', label: '↺ 管徑 D（輸 0 結束）', unit: 'mm / 0完', matchHints: ['管徑'] },
              { v: 'X', label: '↺ 坡度 Gradient（如 4% 輸 4）', unit: '% → Disp Q', matchHints: ['坡度'] },
            ],
          },
        ],
      },
    },
  },
};

const activeTabByProg = {};
let lastState = null;
let wasInPractice = false;

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inferBranchTab(subject, progId, calcState, progSpec) {
  if (!progSpec || !progSpec.tabs || progSpec.tabs.length <= 1) {
    return progSpec && progSpec.tabs[0] ? progSpec.tabs[0].id : 'default';
  }
  const cs = calcState || {};
  const hint = String(cs.promptHint || '');
  const step = Number(cs.step);

  if (subject === 'con4342' && progId === 4 && cs.mode === 'PRGM') {
    if (hint.includes('砂土') || hint.includes('δ/φ') || hint.includes('N_q*') || hint.includes('q_lim') || hint.includes("γ'")) {
      return 'sand';
    }
    if (hint.includes('黏土') || hint.includes('c_u') || hint.includes('黏附') || hint.includes('N_c*')) {
      return 'clay';
    }
  }
  if (subject === 'con4388' && progId === 1 && cs.mode === 'PRGM') {
    if (hint.includes('車速') || hint.includes('Headway') || hint.includes('Spacing')) return 'm2';
    if (hint.includes('AADT') || hint.includes('相隔年數')) return 'm1';
  }
  if (subject === 'con4388' && progId === 2 && cs.mode === 'PRGM') {
    if (step >= 10 || hint.includes('g₁') || hint.includes('g₂') || hint.includes('K-value') || hint.includes('PI') || hint.includes('視線高') || hint.includes('障礙物') || hint.includes('要求停車視距')) {
      return 'm2';
    }
    if ((step >= 1 && step <= 9) || hint.includes('車速 v') || hint.includes('反應時間') || hint.includes('摩擦係數') || hint.includes('坡度 G') || hint.includes('R_v')) {
      return 'm1';
    }
  }
  return activeTabByProg[`${subject}_${progId}`] || progSpec.tabs[0].id;
}

function findActiveStepIdx(steps, calcState) {
  if (!calcState || calcState.mode !== 'PRGM' || calcState.phase !== 'PROMPT') return -1;
  const pVar = calcState.promptVar;
  const pStep = Number(calcState.step);
  const pHint = String(calcState.promptHint || '');

  // Pass 1: exact step number match
  let idx = steps.findIndex(st => Array.isArray(st.matchSteps) && st.matchSteps.includes(pStep));
  if (idx >= 0) return idx;

  // Pass 2: hint keyword match + variable match
  idx = steps.findIndex(st =>
    st.v === pVar &&
    Array.isArray(st.matchHints) &&
    st.matchHints.some(kw => pHint.includes(kw))
  );
  if (idx >= 0) return idx;

  // Pass 3: fallback to first matching variable
  return steps.findIndex(st => st.v === pVar);
}

function renderInputOrderPanel(opts) {
  const box = document.getElementById('iveInputOrderBox');
  if (!box) return;
  const subject = opts.subject || box.dataset.subject;
  const spec = SUBJECT_SPECS[subject];
  if (!spec) return;

  lastState = { ...opts, subject };

  // Strict Anti-Spoiler Exam Mode Lock
  if (opts.appMode !== 'practice') {
    wasInPractice = false;
    box.classList.add('hidden');
    box.removeAttribute('open');
    return;
  }
  box.classList.remove('hidden');
  if (!wasInPractice) {
    box.setAttribute('open', '');
    wasInPractice = true;
  }

  const pid = Number(opts.progId) || 1;
  const progSpec = spec.progs[pid] || spec.progs[1];
  if (!progSpec) return;

  const cs = opts.calcState || {};
  const tabId = inferBranchTab(subject, pid, cs, progSpec);
  activeTabByProg[`${subject}_${pid}`] = tabId;
  const activeTab = progSpec.tabs.find(t => t.id === tabId) || progSpec.tabs[0];
  const steps = activeTab.steps || [];
  const activeIdx = findActiveStepIdx(steps, cs);

  const tagEl = document.getElementById('iveIoProgTag');
  if (tagEl) {
    if (cs.mode === 'PRGM' && cs.phase === 'PROMPT' && cs.promptVar) {
      const pLbl = cs.promptVar === '?' ? '?' : `${cs.promptVar}?`;
      tagEl.textContent = `Prog ${pid} · ${pLbl}`;
      tagEl.className = 'ive-io-tag ive-io-tag-live';
    } else {
      tagEl.textContent = `Prog ${pid} · ${steps.length}步`;
      tagEl.className = 'ive-io-tag';
    }
  }

  const titleEl = document.getElementById('iveIoTitle');
  if (titleEl) titleEl.textContent = progSpec.title;

  const tabsEl = document.getElementById('iveIoTabs');
  if (tabsEl) {
    if (progSpec.tabs.length > 1) {
      tabsEl.classList.remove('hidden');
      tabsEl.innerHTML = progSpec.tabs.map(t => `
        <button type="button" data-io-tab="${escHtml(t.id)}"
          class="ive-io-tab ${t.id === activeTab.id ? 'active' : ''}">${escHtml(t.label)}</button>
      `).join('');
    } else {
      tabsEl.classList.add('hidden');
      tabsEl.innerHTML = '';
    }
  }

  const listEl = document.getElementById('iveIoList');
  if (listEl) {
    listEl.innerHTML = steps.map((st, i) => {
      const isAct = i === activeIdx;
      const isDone = activeIdx >= 0 && i < activeIdx;
      const promptLbl = st.v === '?' ? '?' : `${st.v}?`;
      return `
        <div class="ive-io-row ${isAct ? 'ive-io-active' : ''} ${isDone ? 'ive-io-done' : ''}" data-io-step="${i}" data-io-var="${escHtml(st.v)}">
          <span class="ive-io-num">${i + 1}</span>
          <span class="ive-io-var">${escHtml(promptLbl)}</span>
          <span class="ive-io-lbl">${escHtml(st.label)}</span>
          <span class="ive-io-unit">${escHtml(st.unit)}</span>
        </div>`;
    }).join('');

    if (activeIdx >= 0) {
      const activeRow = listEl.querySelector('.ive-io-row.ive-io-active');
      if (activeRow && typeof activeRow.scrollIntoView === 'function') {
        activeRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }
}

function bindEvents() {
  const box = document.getElementById('iveInputOrderBox');
  if (!box || box.dataset.ioBound === '1') return;
  box.dataset.ioBound = '1';

  box.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-io-tab]');
    if (tabBtn && lastState) {
      const tabId = tabBtn.getAttribute('data-io-tab');
      activeTabByProg[`${lastState.subject}_${lastState.progId || 1}`] = tabId;
      // Render with manual tab override (don't overwrite with stale prompt hint)
      renderInputOrderPanel({
        ...lastState,
        calcState: lastState.calcState && lastState.calcState.phase === 'PROMPT'
          ? { ...lastState.calcState, promptHint: '' }
          : lastState.calcState,
      });
      return;
    }

    const launchBtn = e.target.closest('[data-io-launch]');
    if (launchBtn && lastState && typeof window.startProgram === 'function') {
      window.startProgram(Number(lastState.progId) || 1);
    }
  });
}

window.syncIveInputOrderPanel = function syncIveInputOrderPanel(opts) {
  bindEvents();
  renderInputOrderPanel(opts || {});
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindEvents);
} else {
  bindEvents();
}

// Prevent focused calculator/Prog buttons from hijacking keyboard Enter (CON4342 & CON4388 parity with CON4334)
if (typeof document !== 'undefined' && !window.__iveCalcBlurBound) {
  window.__iveCalcBlurBound = true;
  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest
      ? e.target.closest('button.prog-btn, button.key, button.c-key, button.calc-key, button[data-io-launch], button[data-io-tab], button[data-a88-click="startProgram"], button[data-a88-click="undoCalcStep"], button[data-a42-click="startProgram"], button[data-a42-click="undoCalcStep"], button[onclick*="startProgram"], button[onclick*="pressKey"], button[onclick*="pressEXE"], button[onclick*="calc"], #btnUndo, #btnQuickFill')
      : null;
    if (btn && typeof btn.blur === 'function') {
      btn.blur();
    }
  }, true);
}
