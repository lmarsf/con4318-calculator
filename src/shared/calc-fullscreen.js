/**
 * One-Tap Fullscreen + Mobile 100dvh Adaptive Large Keypad + In-Calculator Beginner Hint Bar
 * Shared across CON4334, CON4342, and CON4388 (CON4318 excluded by design).
 * Zero inline event handlers (strict SHA-256 CSP compatible).
 * Uses a body-level Portal + sibling hide so iOS Safari never leaks background overflow on the right edge.
 */
(function initIveCalcFullscreen() {
  if (typeof document === 'undefined' || window.__iveCalcFsInit) return;
  window.__iveCalcFsInit = true;

  const STYLE_ID = 'iveCalcFsStyle';
  const HINT_PREF_KEY = 'ive_calc_mode_hint_open_v1';

  function detectSubject() {
    const p = (window.location.pathname || '').toLowerCase();
    if (p.includes('con4318') || document.title.includes('CON4318')) return 'con4318';
    if (p.includes('con4334') || document.getElementById('btnPractice')) return 'con4334';
    if (p.includes('con4342') || document.title.includes('CON4342')) return 'con4342';
    if (p.includes('con4388') || document.title.includes('CON4388')) return 'con4388';
    return null;
  }

  const PROG_HINTS = {
    con4318: {
      '1': {
        tag: 'Prog 1 · A1 石屎側壓 (CIRIA 108)',
        flow: '入數次序：依序輸入澆築高度 H(m)、澆築速率 R(m/h)、溫度 T(°C)、C1/C2 係數與容重 γ，每項按 [EXE] 自動比較封頂壓力 P_max。',
        tip: '⚠️ CIRIA 108 必取 P_max 與靜液壓 γ·H 兩者較小值，並檢查 H ≥ h_max 條件。'
      },
      '2': {
        tag: 'Prog 2 · Cofferdam 圍堰穩定',
        flow: '入數次序：輸入主動／被動土層參數 φ′、γ、水深與開挖深度，按 [EXE] 核對板樁入土深度 D 與抗管湧安全係數。',
        tip: '⚠️ 水位以下必用有效容重 γ′ = γ_sat - 9.81，靜水壓 u 唔乘 K_a！'
      },
      '3': {
        tag: 'Prog 3 · 模板設計（樓板／牆身）',
        flow: '入數次序：輸入模板荷載 w、支承間距 L 與截面參數，依序校核抗彎彎矩、剪力與撓度 δ。',
        tip: '⚠️ 連續多跨模板留意彎矩係數（如 0.1wL² / wL²/10）同撓度限值 L/270 或 3mm。'
      },
      '4': {
        tag: 'Prog 4 · 棚架與支撐穩定性',
        flow: '入數次序：輸入風壓 q、受風面積、架高 H 與自重 W，按 [EXE] 計算傾覆彎矩 M_o、穩定彎矩 M_r 與安全係數。',
        tip: '⚠️ 抗傾覆 FoS = M_r / M_o 一般要求 ≥ 1.5~2.0，留意力臂量度基準點（支點）。'
      }
    },
    con4334: {
      '1': {
        tag: 'Prog 1 · AQ.1 鋼梁一條龍',
        flow: '入數次序：依型鋼表由上至下輸入 D(mm) → t(mm) → T(mm) → Z_x(cm³) → S_x(cm³) → 荷載與跨度，每入完一個數按 [EXE]。',
        tip: '⚠️ 算撓度 δ 用未乘 1.4/1.6 嘅活載 Q_k；高剪力 V > 0.6 V_c 會自動計折減 M_c。'
      },
      '2a': {
        tag: 'Prog 2A · 25/26 BQ.2 雙角鋼＋托架銲道',
        flow: '入數次序：先入螺栓 d → A_s，再順向輸入荷載 P(kN) → 偏心距 e(mm) → 銲縫強度 p_w(N/mm²) → 幾何尺寸 D(mm)。',
        tip: '⚠️ 銲腳尺寸 s 會自動乘 0.7 轉有效喉厚 a；座標與偏心距統一用 mm。'
      },
      '2b': {
        tag: 'Prog 2B · 24/25 BQ.2 偏心螺栓＋四邊圍銲',
        flow: '入數次序：先入螺栓數 n → 間距 p → y₁，再輸入圍銲 x, y, 偏心距 e(mm) 與荷載 P_u(kN)，按 [EXE] 逐項睇向量合成結果。',
        tip: '⚠️ 偏心剪力屬向量疊加，程式會自動合成 √(F_x² + F_y²)，留意 Disp 輸出單位。'
      },
      '3': {
        tag: 'Prog 3 · BQ.3 鋼柱挫屈與交互檢核',
        flow: '入數次序：依表由左至右輸入 p_y(N/mm²) → A_g(cm²) → Z_x → S_x → 有效長度 L_E 與迴轉半徑 r_y(cm)。',
        tip: '⚠️ 型鋼表 r_y 係 cm，切勿自己亂乘 10，跟程式提示直抄表列原數最安全！'
      },
      '4': {
        tag: 'Prog 4 · BQ.4 鋼梁 LTB 側向扭轉挫屈',
        flow: '入數次序：由左至右輸入 r_y(cm) → u → x → S_x(cm³) → 無支承長 L_E，得出 λ、λ/x 與 λ_LT 後查 Table 8.3(a) 內插 p_b。',
        tip: '⚠️ 內插 Table 8.3(a) 每格 λ 間距係 5；驗算時係 m_LT × M_x ≤ M_b。'
      }
    },
    con4342: {
      '1': {
        tag: 'Prog 1 · Q1(b) 擋土牆土壓',
        flow: '入數次序：q(kPa) → Soil 1 (H₁, γ_d1, c₁, φ₁\') → 按 [EXE] 睇 Disp → Soil 2 (H₂, γ_sat2 直抄自減 9.81, c₂, φ₂\')。',
        tip: '⚠️ 確認 LCD 顯示「D」角度模式；飽和重 γ_sat2 直接抄題目數，程式會自動減 9.81！'
      },
      '2': {
        tag: 'Prog 2 · Q2 邊坡穩定 (Fellenius / Bishop)',
        flow: '入數次序：c\'(kPa) → φ\'(°) → 模式 D（Fellenius 輸 0；Bishop 輸試算 F）→ 逐條輸入 α(°), W(kN/m), b(m), h_w(m)。',
        tip: '⚠️ 反傾條塊負角 α 記得按 [(-)] 負號鍵！全部條塊入完按 [AC] 結束循環。'
      },
      '3': {
        tag: 'Prog 3 · Q4 淺基礎承載力與沉降',
        flow: '入數次序：B(m) → L(m) → D_f(m) → 水位 d_w(m) → γ_d → γ_sat → N_q → k_γ·N_γ → c\'·N_c → 柱軸力 P(kN)。',
        tip: '⚠️ 留意同字母連續提示（先乾重 γ_d 後飽和重 γ_sat）；Part (b) 緊接輸入 q₀, E_s, μ_s。'
      },
      '4': {
        tag: 'Prog 4 · Q5 樁基礎承載力',
        flow: '入數次序：輸入樁徑 D(m) → 逐層土厚 L(m) 與強度參數 (c_u/α 或 σ\'_v/β) → 樁端承載力參數，按 [EXE] 睇 Q_s、Q_b 與 Q_a。',
        tip: '⚠️ 樁徑 D 統一用 m（例如 800mm 輸入 0.8）；圓樁面積與周長程式自動套 π。'
      },
      '5': {
        tag: "Prog 5 · Q1(a) 三軸試驗 p'-q'",
        flow: '入數次序：逐組試樣輸入圍壓 σ_3(kPa) → 軸差應力 Δσ_d(kPa) → 孔壓 u(kPa)，程式自動計每組 (p\', q\') 並回歸 φ\' 與 c\'。',
        tip: '⚠️ p\'-q\' 線斜率係 sin φ\'（唔係 tan φ\'），程式會自動幫你反算真 φ\' 與 c\'！'
      },
      '6': {
        tag: 'Prog 6 · Q3(a) 一維固結試驗',
        flow: '入數次序：輸入平均試樣高度 H(mm) → 排水面數（雙面=2 / 單面=1）→ t_50 或 t_90 → Δσ\'，自動換算 c_v 與滲透係數 k。',
        tip: '⚠️ 雙面排水 d = H/2；由 √t 圖讀數記得先平方成 t_90！'
      },
      '7': {
        tag: 'Prog 7 · Q3(b) 基礎固結沉降',
        flow: '入數次序：黏土層厚 H(m) → e_0 → C_c → C_r → 原有效應力 σ\'_v0 → 前期固結壓力 σ\'_p → 附加應力 Δσ。',
        tip: '⚠️ 程式會自動判斷 NC / OC 跨界分段並用 log₁₀ 計算，輸出直接為最終沉降 mm！'
      }
    },
    con4388: {
      '1': {
        tag: 'Prog 1 · B1 交通增長與時空圖',
        flow: '入數次序：基年流量 Q_0 → 年增長率 r（留意小數或百分率提示）→ 年數 n 或車流 (q, k, v) 參數，按 [EXE] 睇預測流量。',
        tip: '⚠️ 增長率 3% 若提示小數需輸 0.03；車速 m/s 轉 km/h 要 × 3.6。'
      },
      '2': {
        tag: 'Prog 2 · B2 停車視距與豎曲線',
        flow: '入數次序：設計車速 V(km/h) → 進坡 g₁(%) → 出坡 g₂(%) → PVI 樁號與高程，按 [EXE] 依序睇 A、L、PVC/PVT 與極值高程。',
        tip: '⚠️ 下坡坡度必須按 [(-)] 輸入負數（例如 -3% 輸 -3），否則代數差 A 會計錯！'
      },
      '3': {
        tag: 'Prog 3 · B3 路面設計 RD/GN042',
        flow: '入數次序：首年單向商用車 CV_0 → 年增長率 r → 設計年期 n → 破壞係數 EF，按 [EXE] 直接輸出累計標準軸次 (msa)。',
        tip: '⚠️ 輸出已自動除 10⁶ 換算為 msa；取得 msa 後配 CBR(%) 查 RD/GN042 厚度。'
      },
      '4': {
        tag: 'Prog 4 · B4 排水管流量 (Manning)',
        flow: '入數次序：管徑 D(m) → 管底坡度 S（1:100 輸 0.01）→ Manning 係數 n（常 0.013），按 [EXE] 睇滿管流速 v(m/s) 與流量 Q(m³/s)。',
        tip: '⚠️ 滿管水力半徑 R = D/4 已內建；留意驗證流速是否落在 0.75~3.0 m/s 範圍。'
      }
    }
  };

  const TOPIC_TO_PROG = {
    con4318: { '1': '1', '2': '2', '3': '3', '4': '4' },
    con4334: { aq1: '1', bq2: '2a', bq3: '3', bq4: '4' },
    con4342: { '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7' },
    con4388: { '1': '1', '2': '2', '3': '3', '4': '4' }
  };

  function isPracticeMode(subject) {
    if (document.body.classList.contains('ive-paper-mode')) return false;
    if (subject === 'con4334') return !document.body.classList.contains('exam-mode');
    const guide = document.getElementById('practiceGuideBox');
    if (guide && !guide.classList.contains('hidden')) return true;
    const pBtn = document.getElementById('btnModePractice');
    if (pBtn && (pBtn.className.includes('bg-amber') || pBtn.className.includes('bg-blue') || pBtn.className.includes('bg-emerald'))) {
      return true;
    }
    return false;
  }

  function getActiveTopicProg(subject) {
    const map = TOPIC_TO_PROG[subject] || {};
    if (subject === 'con4334') {
      const tab = document.querySelector('#qTabs .q-tab.active');
      const q = (tab && tab.getAttribute('data-q')) || 'aq1';
      return map[q] || '1';
    }
    const btns = Array.from(document.querySelectorAll('#topicButtons button[data-topic]'));
    const active = btns.find(
      (b) =>
        b.className.includes('bg-blue-600') ||
        b.className.includes('bg-emerald-600') ||
        b.className.includes('bg-sky-600') ||
        b.className.includes('bg-indigo-600') ||
        b.className.includes('ring-2')
    );
    const t = (active && active.getAttribute('data-topic')) || '1';
    return map[t] || '1';
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .calc-shell button { touch-action: manipulation; }

      .ive-calc-fs-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.45);
        background: rgba(30, 41, 59, 0.92);
        color: #e2e8f0;
        font-size: 10.5px;
        font-weight: 700;
        line-height: 1.25;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.08s ease;
        white-space: nowrap;
      }
      .ive-calc-fs-btn:hover {
        background: rgba(51, 65, 85, 0.98);
        border-color: rgba(147, 197, 253, 0.7);
      }
      .ive-calc-fs-btn.is-active {
        background: #dc2626;
        border-color: #f87171;
        color: #ffffff;
      }
      .ive-calc-fs-btn.is-active:hover {
        background: #b91c1c;
      }
      .ive-calc-hint-btn.is-on {
        background: rgba(2, 132, 199, 0.92);
        border-color: #38bdf8;
        color: #ffffff;
      }

      /* In-Calculator Beginner Hint Strip (visible in normal & fullscreen modes) */
      #iveCalcModeHint {
        background: rgba(12, 74, 110, 0.42);
        border: 1px solid rgba(56, 189, 248, 0.55);
        border-radius: 10px;
        padding: 7px 9px;
        margin: 4px 0 6px 0;
        color: #e0f2fe;
        font-size: 11.5px;
        line-height: 1.48;
        font-family: 'Noto Sans TC', system-ui, -apple-system, sans-serif;
        box-sizing: border-box;
      }
      #iveCalcModeHint.ive-hint-collapsed {
        display: none !important;
      }
      .ive-ch-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 4px;
      }
      .ive-ch-tag {
        font-weight: 800;
        color: #7dd3fc;
        font-size: 11.5px;
      }
      .ive-ch-status {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(16, 185, 129, 0.22);
        border: 1px solid rgba(52, 211, 153, 0.55);
        color: #a7f3d0;
        white-space: nowrap;
      }
      .ive-ch-flow {
        color: #f8fafc;
        margin-bottom: 3px;
      }
      .ive-ch-tip {
        color: #fde68a;
        font-size: 11px;
        margin-bottom: 5px;
      }
      .ive-ch-keys {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .ive-ch-pill {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 5px;
        background: rgba(15, 23, 42, 0.65);
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: #cbd5e1;
      }
      .ive-ch-exam-note {
        color: #cbd5e1;
        font-size: 11px;
      }

      /* Lock root & hide background page siblings so iOS Safari collapses any wide-table overflow */
      html.ive-calc-fs-active,
      body.ive-calc-fs-active {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: 100dvh !important;
        overflow: hidden !important;
        overscroll-behavior: none !important;
        background: #0f172a !important;
      }

      body.ive-calc-fs-active > :not(#iveCalcFsPortal) {
        display: none !important;
      }

      #iveCalcFsPortal {
        position: fixed !important;
        inset: 0 !important;
        z-index: 2147483000 !important;
        width: 100% !important;
        max-width: none !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        background: #0f172a !important;
        display: flex !important;
        flex-direction: column !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
      }

      #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen {
        position: relative !important;
        inset: auto !important;
        width: 100% !important;
        max-width: none !important;
        height: 100% !important;
        max-height: 100% !important;
        flex: 1 1 auto !important;
        margin: 0 !important;
        border-radius: 0 !important;
        border: none !important;
        box-shadow: none !important;
        display: flex !important;
        flex-direction: column !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch;
        background: #0f172a !important;
        box-sizing: border-box !important;
        padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)) !important;
        gap: 6px;
      }

      #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen > * {
        width: 100%;
        flex-shrink: 0;
        box-sizing: border-box;
      }

      @media (min-width: 640px) {
        #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen > * {
          max-width: 520px;
          margin-inline: auto;
        }
      }

      /* Expand LCD slightly for better mobile readability */
      .calc-shell.ive-calc-fullscreen .lcd-frame,
      .calc-shell.ive-calc-fullscreen .lcd {
        min-height: 68px;
      }

      /* Expand numeric keypad to fill remaining mobile viewport height */
      .calc-shell.ive-calc-fullscreen .key-grid-num,
      .calc-shell.ive-calc-fullscreen .ive-fs-num-grid {
        flex: 1 1 auto !important;
        display: grid !important;
        grid-auto-rows: minmax(52px, 1fr) !important;
        gap: 8px !important;
        align-content: stretch !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-sci,
      .calc-shell.ive-calc-fullscreen .ive-fs-sci-grid {
        gap: 6px !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-num .key,
      .calc-shell.ive-calc-fullscreen .ive-fs-num-grid .key-btn {
        min-height: 52px !important;
        height: 100% !important;
        font-size: clamp(16px, 4.4vw, 21px) !important;
        border-radius: 10px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-sci .key,
      .calc-shell.ive-calc-fullscreen .ive-fs-sci-grid .key-btn {
        min-height: 38px !important;
        font-size: clamp(12px, 3.2vw, 15px) !important;
        border-radius: 8px !important;
      }

      .calc-shell.ive-calc-fullscreen .prog-btn {
        min-height: 40px !important;
        font-size: clamp(11px, 3vw, 13px) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function mount() {
    const shell = document.querySelector('.calc-shell');
    if (!shell || document.getElementById('btnCalcFullscreen')) return;

    const subject = detectSubject();
    injectStyles();

    // Tag CON4342 / CON4388 sci & num keypad grids cleanly for fullscreen stretch
    const grids = Array.from(shell.querySelectorAll('.grid.grid-cols-5'));
    if (grids.length >= 2) {
      grids[grids.length - 2].classList.add('ive-fs-sci-grid');
      grids[grids.length - 1].classList.add('ive-fs-num-grid');
    } else if (grids.length === 1) {
      grids[0].classList.add('ive-fs-num-grid');
    }

    // Hint Toggle Button
    const hintBtn = document.createElement('button');
    hintBtn.id = 'btnCalcHintToggle';
    hintBtn.type = 'button';
    hintBtn.className = 'ive-calc-fs-btn ive-calc-hint-btn';
    hintBtn.title = '顯示／收起計算機初學者入數與按鍵提示';
    hintBtn.textContent = '💡 提示';

    // Fullscreen Toggle Button
    const btn = document.createElement('button');
    btn.id = 'btnCalcFullscreen';
    btn.type = 'button';
    btn.className = 'ive-calc-fs-btn';
    btn.title = '切換計算機全螢幕（手機滿屏自適應大鍵盤）';
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = '⛶ 全螢幕';

    // Mount cleanly in the calculator header bar
    const uxLeft = shell.querySelector('#iveUxToolbar > div:first-child');
    const calcTop = shell.querySelector('.calc-top');
    if (uxLeft) {
      uxLeft.appendChild(hintBtn);
      uxLeft.appendChild(btn);
    } else if (calcTop) {
      calcTop.appendChild(hintBtn);
      calcTop.appendChild(btn);
    } else {
      shell.insertBefore(btn, shell.firstChild);
      shell.insertBefore(hintBtn, btn);
    }

    // Create In-Calculator Beginner Hint Panel right under LCD
    const hintPanel = document.createElement('div');
    hintPanel.id = 'iveCalcModeHint';
    hintPanel.setAttribute('aria-live', 'polite');
    const lcdFrame = shell.querySelector('.lcd-frame') || shell.querySelector('#calcLiveHint');
    if (lcdFrame && lcdFrame.parentNode) {
      lcdFrame.insertAdjacentElement('afterend', hintPanel);
    } else {
      shell.insertBefore(hintPanel, shell.children[1] || null);
    }

    let hintOpen = localStorage.getItem(HINT_PREF_KEY) !== '0';
    let manualProgKey = null;

    function detectLiveLcdHint() {
      const lcdText = (shell.querySelector('.lcd')?.textContent || shell.querySelector('#lcdTop')?.textContent || '').trim();
      if (/\?/.test(lcdText)) return '⌨️ 等候入數 → 按 [EXE]';
      if (/Disp/i.test(lcdText) && !/IDLE/i.test(lcdText)) return '📟 結果顯示 → 按 [EXE] 繼續';
      return '▶ 先按對應 [Prog] 開始';
    }

    function renderCalcHint() {
      const practice = subject ? isPracticeMode(subject) : false;
      const shouldShow = hintOpen && (practice || document.body.classList.contains('ive-calc-fs-active'));
      hintBtn.classList.toggle('is-on', hintOpen);
      hintPanel.classList.toggle('ive-hint-collapsed', !shouldShow);
      if (!shouldShow) return;

      hintPanel.innerHTML = '';

      if (!practice) {
        // Exam Mode / Paper Mode: zero formula spoilers, only basic key reference
        const note = document.createElement('div');
        note.className = 'ive-ch-exam-note';
        note.textContent = '🎓 考場／試卷模式（已鎖定公式與入數提示）｜快捷鍵：[(-)] 負號 · [Ans] 上一結果 · [EXE] 確認 · [AC] 重置';
        hintPanel.appendChild(note);
        return;
      }

      const progKey = manualProgKey || getActiveTopicProg(subject);
      const specMap = (subject && PROG_HINTS[subject]) || {};
      const spec = specMap[progKey] || Object.values(specMap)[0];
      if (!spec) return;

      const head = document.createElement('div');
      head.className = 'ive-ch-head';
      const tag = document.createElement('span');
      tag.className = 'ive-ch-tag';
      tag.textContent = `💡 ${spec.tag}`;
      const status = document.createElement('span');
      status.className = 'ive-ch-status';
      status.textContent = detectLiveLcdHint();
      head.appendChild(tag);
      head.appendChild(status);

      const flow = document.createElement('div');
      flow.className = 'ive-ch-flow';
      flow.textContent = spec.flow;

      const tip = document.createElement('div');
      tip.className = 'ive-ch-tip';
      tip.textContent = spec.tip;

      const keys = document.createElement('div');
      keys.className = 'ive-ch-keys';
      ['[EXE] 確認/下一個 Disp', '[(-)] 負號(非減號)', '[Ans] 叫返上個答案', '[AC] 重置程式'].forEach((k) => {
        const pill = document.createElement('span');
        pill.className = 'ive-ch-pill';
        pill.textContent = k;
        keys.appendChild(pill);
      });

      hintPanel.appendChild(head);
      hintPanel.appendChild(flow);
      hintPanel.appendChild(tip);
      hintPanel.appendChild(keys);
    }

    hintBtn.addEventListener('click', () => {
      hintBtn.blur();
      hintOpen = !hintOpen;
      localStorage.setItem(HINT_PREF_KEY, hintOpen ? '1' : '0');
      renderCalcHint();
    });

    // Sync hint when user clicks any Prog button inside calculator
    shell.addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-prog], [data-a42-click="startProgram"], [data-a88-click="startProgram"]');
      if (pBtn) {
        const k = pBtn.getAttribute('data-prog') || pBtn.getAttribute('data-a42-a1') || pBtn.getAttribute('data-a88-a1');
        if (k) manualProgKey = String(k).toLowerCase();
      }
      setTimeout(renderCalcHint, 30);
    });

    // Reset manualProgKey when user switches question/topic tabs
    [document.getElementById('qTabs'), document.getElementById('topicButtons')].forEach((el) => {
      if (!el) return;
      el.addEventListener('click', () => {
        manualProgKey = null;
        setTimeout(renderCalcHint, 35);
      });
    });

    // Observe mode changes (Practice / Exam / Paper)
    const obs = new MutationObserver(() => renderCalcHint());
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const pGuide = document.getElementById('practiceGuideBox');
    if (pGuide) obs.observe(pGuide, { attributes: true, attributeFilter: ['class'] });

    let isFullscreen = false;
    let savedScrollY = 0;
    let anchorComment = null;
    let portalEl = null;

    const applyState = (active) => {
      const next = Boolean(active);
      if (next === isFullscreen) return;
      isFullscreen = next;

      if (isFullscreen) {
        savedScrollY = window.scrollY || window.pageYOffset || 0;
        if (!anchorComment) {
          anchorComment = document.createComment('ive-calc-fs-anchor');
        }
        if (shell.parentNode && !anchorComment.parentNode) {
          shell.parentNode.insertBefore(anchorComment, shell);
        }
        if (!portalEl) {
          portalEl = document.createElement('div');
          portalEl.id = 'iveCalcFsPortal';
        }
        portalEl.appendChild(shell);
        if (!portalEl.parentNode) {
          document.body.appendChild(portalEl);
        }
        shell.classList.add('ive-calc-fullscreen');
        document.documentElement.classList.add('ive-calc-fs-active');
        document.body.classList.add('ive-calc-fs-active');
        window.scrollTo(0, 0);
        shell.scrollTop = 0;
      } else {
        document.documentElement.classList.remove('ive-calc-fs-active');
        document.body.classList.remove('ive-calc-fs-active');
        shell.classList.remove('ive-calc-fullscreen');
        if (anchorComment && anchorComment.parentNode) {
          anchorComment.parentNode.insertBefore(shell, anchorComment);
          anchorComment.parentNode.removeChild(anchorComment);
        }
        if (portalEl && portalEl.parentNode) {
          portalEl.parentNode.removeChild(portalEl);
        }
        window.scrollTo(0, savedScrollY);
      }

      btn.classList.toggle('is-active', isFullscreen);
      btn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
      btn.textContent = isFullscreen ? '✕ 退出全螢幕' : '⛶ 全螢幕';
      renderCalcHint();
    };

    const toggleFullscreen = async () => {
      const next = !isFullscreen;
      applyState(next);
      try {
        if (next) {
          if (document.documentElement && typeof document.documentElement.requestFullscreen === 'function' && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
        } else if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        }
      } catch (_err) {
        // Graceful fallback: Portal + 100dvh fullscreen works edge-to-edge on iOS Safari
      }
    };

    // Expose clean helper so Paper Mode's floating calculator button can reuse the exact same Portal
    window.__iveToggleCalcFullscreen = toggleFullscreen;

    btn.addEventListener('click', () => {
      btn.blur();
      toggleFullscreen();
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && isFullscreen) {
        applyState(false);
      }
    });

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && isFullscreen) {
        applyState(false);
      }
    });

    renderCalcHint();
    try {
      const sp = new URLSearchParams(window.location.search);
      if ((sp.get('calc') || '').toLowerCase() === 'fs') {
        setTimeout(() => applyState(true), 60);
      }
    } catch (_e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
