/*!
 * components/inheritance-steps.js
 * 資產傳承：二大重點 × 六問 — 教學卡片模組（原生 JS、零依賴）
 * ---------------------------------------------------------------------------
 * 用法：
 *   <div id="stepsMount"></div>
 *   <script src="./components/inheritance-steps.js"></script>
 *   <script>EstateSteps.mount(document.getElementById('stepsMount'));</script>
 *
 * 設計：A 分配（給誰／給多少／怎麼給）× B 稅務（誰繳／繳多少／怎麼繳），
 *       一次只展開一張（accordion），標題列是 <button>，鍵盤／螢幕閱讀器可直接操作。
 *       內容為衛教與試算引導，不構成稅務或法律意見；實際以稽徵機關核定為準。
 */
(function (global) {
  'use strict';

  /* ---------- 內嵌 SVG（不引入圖標庫，離線也能用） ---------- */
  var ICON = {
    who:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="8.2"></circle><circle cx="12" cy="12" r="3.4"></circle>' +
      '<path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6"></path></svg>',
    howMuch:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3.2v17.6M5.2 6.8h13.6"></path>' +
      '<path d="M7.2 6.8 4 13.4h6.4L7.2 6.8zM16.8 6.8l-3.2 6.6h6.4l-3.2-6.6z"></path></svg>',
    how:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3.6 11.2h16.8v8.8H3.6zM2.6 7.2h18.8v4H2.6zM12 7.2v12.8"></path>' +
      '<path d="M12 7.2C10.6 4.4 7.2 4.4 7.2 6.9c0 2.4 4.8.3 4.8.3zM12 7.2c1.4-2.8 4.8-2.8 4.8-.3 0 2.4-4.8.3-4.8.3z"></path></svg>',
    whoPays:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5.2 18.8 18.8 5.2"></path>' +
      '<circle cx="7.6" cy="7.6" r="2.6"></circle><circle cx="16.4" cy="16.4" r="2.6"></circle>' +
      '<path d="M3.4 10.2v-4a2.8 2.8 0 0 1 2.8-2.8h4"></path></svg>',
    taxAmount:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6 2.8h12v18.4l-3-2-3 2-3-2-3 2z"></path>' +
      '<path d="M9 7h6M9 10.5h6M9 14h4"></path></svg>',
    taxSource:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 2.8 19 5.8v5.5c0 4.4-2.9 8.1-7 9.8-4.1-1.7-7-5.4-7-9.8V5.8l7-3z"></path>' +
      '<path d="M9 12.1l2.2 2.2 4.1-4.5"></path></svg>'
  };

  var CHEV =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 9l6 6 6-6"></path></svg>';

  /* ---------- 內容：A 分配 × B 稅務 ---------- */
  var GROUPS = [
    {
      id: 'distribution',
      no: 'A',
      title: '分配',
      lead: '給誰 · 給多少 · 怎麼給',
      items: [
        {
          no: 'A1',
          icon: ICON.who,
          title: '給誰',
          lead: '先看法律順位，再談心裡的名單',
          ask: '您想給的人，真的在繼承順位上嗎？',
          desc:
            '繼承開始後，配偶是當然繼承人，再依民法 §1138 順序：直系血親卑親屬 → 父母 → ' +
            '兄弟姊妹 → 祖父母。沒有法定繼承人，遺產依法歸屬國庫。想給順位外的人，' +
            '要用遺囑、保險受益人、信託或生前贈與。',
          diagram: ['配偶（當然）', '子女', '父母', '兄弟姊妹', '祖父母'],
          points: [
            {
              t: '誰是法定繼承人？',
              d: '配偶＋子女平均；配偶＋父母各半；配偶＋手足各半；配偶＋祖父母時，配偶 2/3、祖父母合計 1/3；配偶單獨全拿（民法 §1144）。'
            },
            {
              t: '有想給、但不在順位的人嗎？',
              d: '伴侶、孫子女、媳婦女婿、慈善機構，需用遺囑、保險受益人、他益信託或生前贈與。'
            },
            {
              t: '有不想給、但法律會分給他的人嗎？',
              d: '先確認順位與應繼分；必要時用遺囑、信託或保險調整，但不得侵害特留分。'
            }
          ],
          tools: ['遺囑', '保險受益人', '他益信託', '意定監護'],
          quote: '法律只會按順位分，不會按您的意思分。',
          warn: '只寫「法定繼承人」、口頭交代、要保人與被保險人不同人卻未經同意，都是日後爭產的起點。'
        },
        {
          no: 'A2',
          icon: ICON.howMuch,
          title: '給多少',
          lead: '應繼分、特留分與可自由處分',
          ask: '平均分，真的公平嗎？少分一點，會不會被告？',
          desc:
            '應繼分是法律預設的比例，特留分是不能少的底線。指定分配可以調整，但不能侵害特留分；' +
            '侵害時，繼承人可行使扣減權。配偶還可主張剩餘財產差額分配請求權，這是獨立的請求權，不是繼承。',
          diagram: ['應繼分', '特留分', '可自由處分'],
          slot: 'heir',
          points: [
            {
              t: '每個人依法可以拿多少？',
              d: '先算應繼分；配偶與子女並存時平均，配偶與父母／手足並存時各半，配偶與祖父母並存時配偶 2/3，配偶單獨全拿。'
            },
            {
              t: '最少不能少於多少？',
              d: '配偶、子女、父母為應繼分 1/2；兄弟姊妹、祖父母 1/3。兄弟姊妹自 116/2/17 起取消，依施行日自動切換。'
            },
            {
              t: '配偶還有什麼請求權？',
              d: '剩餘財產差額分配請求權（民法 §1030-1）；可自遺產總額扣除（遺產及贈與稅法 §17-1），需舉證婚後財產差額，建議由顧問或會計師協助。'
            }
          ],
          tools: ['應繼分試算', '特留分檢核', '剩餘財產差額分配請求權'],
          quote: '特留分是底線，不是天花板；平均是選項，不是答案。',
          warn: '侵害特留分時，繼承人可行使扣減權；口頭承諾「少分一點」不會讓特留分消失。'
        },
        {
          no: 'A3',
          icon: ICON.how,
          title: '怎麼給',
          lead: '一次給、分期給、條件給',
          ask: '一次給、分期給、條件給，哪一種才不會害了對方？',
          desc:
            '現金、不動產、股票、保單、信託，各有稅務與控制權的差異。想要「給得準、給得住、給得久」，' +
            '要把工具與目的配對：遺囑定方向、保險給現金、信託管紀律、贈與先降稅基。',
          diagram: ['遺囑', '保險受益人', '他益信託', '生前贈與'],
          points: [
            {
              t: '您希望對方怎麼拿到？',
              d: '一次拿到、分期拿到、限定用途，對應現金／保險、信託、附條件贈與。'
            },
            {
              t: '哪一種工具最適合？',
              d: '遺囑定方向；保險受益人給現金；他益信託管紀律；贈與先降稅基；意定監護先指定失能決定人。'
            },
            {
              t: '贈與的稅務成本？',
              d: '每年 244 萬免稅額；婚嫁前後各 100 萬（父母合計 200 萬）；死亡前 2 年內贈與特定親屬會併入遺產（遺產及贈與稅法 §15）。'
            }
          ],
          tools: ['遺囑', '保險受益人', '他益信託', '逐年贈與', '婚嫁贈與', '意定監護'],
          quote: '工具沒有好壞，只有適不適合；先說目的，再選工具。',
          warn: '不要先買商品再找理由；保單、信託、贈與都有適用條件，先確認目的與稅務後果。'
        }
      ]
    },
    {
      id: 'tax',
      no: 'B',
      title: '稅務',
      lead: '誰繳 · 繳多少 · 怎麼繳',
      items: [
        {
          no: 'B1',
          icon: ICON.whoPays,
          title: '誰繳',
          lead: '納稅義務人、申報期限與繳納方式',
          ask: '人走了，稅誰繳？拋棄繼承就沒事了嗎？',
          desc:
            '遺產稅的納稅義務人依序是：遺囑執行人 → 繼承人及受遺贈人 → 依法選定之遺產管理人' +
            '（遺產及贈與稅法 §6）。繼承人拋棄繼承，不等於免稅義務；稅捐稽徵機關仍會向遺產追徵。',
          diagram: ['遺囑執行人', '繼承人／受遺贈人', '遺產管理人'],
          points: [
            {
              t: '誰是納稅義務人？',
              d: '有遺囑執行人者為遺囑執行人；無者為繼承人及受遺贈人；無者為依法選定之遺產管理人。'
            },
            {
              t: '什麼時候申報、繳納？',
              d: '死亡日起 6 個月內申報，必要時可申請延期 3 個月；核定通知書送達後 2 個月內繳納。'
            },
            {
              t: '繳不出來怎麼辦？',
              d: '可申請分期，最長 18 期（約 3 年），實際依稽徵機關核定；必要時評估實物抵繳。'
            }
          ],
          tools: ['遺囑執行人', '遺產管理人', '申報期限', '分期繳納'],
          quote: '拋棄繼承，拋得掉債，拋不掉稅。',
          warn: '「拋棄繼承」不能免除遺產稅；拋棄前先算稅、再決定，必要時用限定繼承。'
        },
        {
          no: 'B2',
          icon: ICON.taxAmount,
          title: '繳多少',
          lead: '遺產總額、免稅額、扣除額與稅率',
          ask: '資產 3,000 萬，要繳多少稅？網路說的 1,333 萬免稅額，是真的嗎？',
          desc:
            '遺產總額 − 免稅額 − 扣除額 ＝ 課稅遺產淨額；再按 10% / 15% / 20% 累進。' +
            '不動產按公告現值、股票按死亡日收盤價，不是市價。指定受益人之身故保險金原則上不計入遺產，' +
            '但仍有實質課稅態樣與最低稅負例外：每戶死亡給付超過 3,740 萬的部分才計入基本所得額，' +
            '再超過 750 萬才按 20% 計算。',
          diagram: ['遺產總額', '− 免稅額 1,333 萬', '− 扣除額', '＝ 課稅淨額', '× 10/15/20%'],
          points: [
            {
              t: '遺產總額怎麼算？',
              d: '不動產按公告現值、股票按死亡日收盤價；不是市價。債務、喪葬費等可扣除。'
            },
            {
              t: '免稅額、扣除額有哪些？',
              d: '免稅額 1,333 萬；配偶 553 萬、子女 56 萬／人、父母 138 萬／人、喪葬 138 萬。'
            },
            {
              t: '稅率幾趴？',
              d: '課稅淨額 5,000 萬以下 10%、5,000 萬～1 億 15%、超過 1 億 20%（累進差額）。'
            }
          ],
          cta: { label: '下方試算稅額', href: '#calc' },
          tools: ['遺產稅試算', '最低稅負試算', '贈與稅試算', '公告現值檢視'],
          quote: '稅不是看您有多少，而是看國稅局認定多少。',
          warn: '「免稅額 1,333 萬」不是「資產 1,333 萬以內都免稅」；扣除額、債務與課稅基礎要一起看，實際以國稅局核定為準。'
        },
        {
          no: 'B3',
          icon: ICON.taxSource,
          title: '怎麼繳',
          lead: '現金、分期、實物抵繳與保險預留',
          ask: '稅金要用現金繳，繼承人拿得出來嗎？',
          desc:
            '遺產稅原則上以現金繳納。現金不足時，可申請分期或實物抵繳；但不動產抵繳的認定價值與' +
            '變現價值常有落差。最穩定的做法，是在生前用壽險預留稅源：指定受益人的身故保險金' +
            '原則上即時給付，不必等遺產分割。',
          diagram: ['預估稅額', '＋ 6 個月必要支出', '− 流動現金', '＝ 稅源缺口'],
          points: [
            {
              t: '繼承人有多少現金？',
              d: '先盤點可立即動用的現金、存款、保單解約金；不要把不動產當成稅源。'
            },
            {
              t: '不夠時怎麼補？',
              d: '分期（最長 18 期）、實物抵繳，或生前用壽險預留；實物抵繳的認定價值與變現價值常有落差。'
            },
            {
              t: '保單怎麼安排？',
              d: '指定受益人，寫明姓名、順位、比例；要保人與被保險人同一人，避免保險金回到遺產。'
            }
          ],
          cta: { label: '看稅源缺口', href: '#calc' },
          tools: ['現金盤點', '分期繳納', '實物抵繳', '終身壽險', '增額壽險', '稅源專戶'],
          quote: '資產是財富，現金才是稅源。',
          warn: '高齡、重病、躉繳、鉅額、密集、短期、帶病、舉債等八大實質課稅態樣，仍可能被併入遺產；死亡給付每戶超過 3,740 萬的部分另計最低稅負。'
        }
      ]
    }
  ];

  /* 扁平陣列：相容舊版 EstateSteps.STEPS，並方便測試 6 張卡 */
  var STEPS = [];
  GROUPS.forEach(function (group) {
    group.items.forEach(function (item) {
      item.group = group.id;
      STEPS.push(item);
    });
  });

  /* 收合面板內會被 Tab 到的元素（不支援 inert 時的 fallback 用） */
  var FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]';

  /* 不支援 inert 的瀏覽器：收合面板仍在 DOM，內部可聚焦元素必須移出 Tab 順序，
     否則「aria-hidden 容器內含可聚焦元素」，鍵盤也會跳進看不到的內容。
     原值暫存在 data-panel-tabindex，展開時還原。 */
  function markPanelFocusables(panel, isOpen) {
    Array.prototype.forEach.call(panel.querySelectorAll(FOCUSABLE), function (node) {
      if (isOpen) {
        var prev = node.getAttribute('data-panel-tabindex');
        if (prev !== null) {
          if (prev === '') node.removeAttribute('tabindex');
          else node.setAttribute('tabindex', prev);
          node.removeAttribute('data-panel-tabindex');
        }
      } else if (node.getAttribute('data-panel-tabindex') === null) {
        node.setAttribute('data-panel-tabindex', node.getAttribute('tabindex') || '');
        node.setAttribute('tabindex', '-1');
      }
    });
  }

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pointsHTML(step) {
    return step.points
      .map(function (p) {
        return (
          '<li class="step-point"><span class="sp-t">' +
          esc(p.t) +
          '</span><span class="sp-d">' +
          esc(p.d) +
          '</span></li>'
        );
      })
      .join('');
  }

  function diagramHTML(step) {
    if (!step.diagram || !step.diagram.length) return '';
    return (
      '<div class="step-flow" role="img" aria-label="' +
      esc(step.title) +
      '圖解">' +
      step.diagram
        .map(function (node, i) {
          return (
            (i ? '<span class="sf-arrow" aria-hidden="true">→</span>' : '') +
            '<span class="sf-node">' +
            esc(node) +
            '</span>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function toolsHTML(step) {
    return (
      '<div class="step-tools"><span class="st-label">搭配工具</span>' +
      step.tools
        .map(function (t) {
          return '<span class="step-tool">' + esc(t) + '</span>';
        })
        .join('') +
      '</div>'
    );
  }

  function ctaHTML(step) {
    if (!step.cta) return '';
    return (
      '<div class="step-actions"><a class="step-cta" href="' +
      esc(step.cta.href) +
      '">' +
      esc(step.cta.label) +
      '<span aria-hidden="true">→</span></a></div>'
    );
  }

  /* ---------- 渲染 ---------- */
  function stepHTML(step, idx) {
    var panelId = 'estate-step-panel-' + (idx + 1);
    var btnId = 'estate-step-btn-' + (idx + 1);
    return (
      '<article class="step" data-index="' +
      idx +
      '" data-group="' +
      esc(step.group) +
      '">' +
      '<button class="step-head" type="button" id="' +
      btnId +
      '" aria-expanded="false" aria-controls="' +
      panelId +
      '">' +
      '<span class="step-no" aria-hidden="true">' +
      esc(step.no) +
      '</span>' +
      '<span class="step-ico" aria-hidden="true">' +
      step.icon +
      '</span>' +
      '<span class="step-main">' +
      '<span class="step-title">' +
      esc(step.title) +
      '</span>' +
      '<span class="step-lead">' +
      esc(step.lead) +
      '</span>' +
      '</span>' +
      '<span class="step-chev" aria-hidden="true">' +
      CHEV +
      '</span>' +
      '</button>' +
      '<div class="step-panel" id="' +
      panelId +
      '" role="region" aria-labelledby="' +
      btnId +
      '">' +
      '<div class="step-panel-inner">' +
      '<p class="step-ask"><b>痛點</b><span>' +
      esc(step.ask) +
      '</span></p>' +
      '<p class="step-desc">' +
      esc(step.desc) +
      '</p>' +
      diagramHTML(step) +
      (step.slot ? '<div class="step-slot" data-slot="' + esc(step.slot) + '"></div>' : '') +
      '<ul class="step-points">' +
      pointsHTML(step) +
      '</ul>' +
      ctaHTML(step) +
      toolsHTML(step) +
      '<p class="step-quote">「' +
      esc(step.quote) +
      '」</p>' +
      '<p class="step-warn"><span aria-hidden="true">⚠</span> ' +
      esc(step.warn) +
      '</p>' +
      '</div></div>' +
      '</article>'
    );
  }

  function legendHTML() {
    return (
      '<div class="steps-legend">' +
      GROUPS.map(function (g) {
        return (
          '<div class="sl-item"><span class="sl-no" aria-hidden="true">' +
          esc(g.no) +
          '</span><div class="sl-main"><b>' +
          esc(g.title) +
          '</b><em>' +
          esc(g.lead) +
          '</em></div></div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function buildHTML() {
    var idx = 0;
    var html = legendHTML() + '<div class="steps">';

    GROUPS.forEach(function (group, gi) {
      html +=
        '<section class="steps-group" data-group="' +
        esc(group.id) +
        '" aria-labelledby="steps-group-' +
        esc(group.id) +
        '">' +
        '<div class="steps-group-head" id="steps-group-' +
        esc(group.id) +
        '">' +
        '<span class="sg-no" aria-hidden="true">' +
        esc(group.no) +
        '</span>' +
        '<div class="sg-main"><h3 class="sg-title">' +
        esc(group.title) +
        '</h3><p class="sg-lead">' +
        esc(group.lead) +
        '</p></div>' +
        '<span class="sg-count">' +
        group.items.length +
        ' 問</span>' +
        '</div>';

      group.items.forEach(function (item, ii) {
        html += stepHTML(item, idx++);
        if (ii < group.items.length - 1) {
          html += '<div class="step-link" aria-hidden="true"><span></span></div>';
        }
      });

      html += '</section>';
      if (gi < GROUPS.length - 1) {
        html += '<div class="steps-gap" aria-hidden="true"></div>';
      }
    });

    html +=
      '</div>' +
      '<p class="steps-order"><b>先分配、再稅務：</b>先決定給誰、給多少、怎麼給，' +
      '再確認誰繳、繳多少、怎麼繳。順序反了，常常是稅沒省到、錢也給錯人。</p>';

    return html;
  }
  /* ---------- 掛載 ---------- */
  function mount(container, options) {
    if (!container) return null;

    var startOpen = options && typeof options.openIndex === 'number' ? options.openIndex : 0;

    container.innerHTML = buildHTML();
    container.classList.add('steps-mount');

    var steps = Array.prototype.slice.call(container.querySelectorAll('.step'));
    var slots = {};
    Array.prototype.forEach.call(container.querySelectorAll('[data-slot]'), function (node) {
      slots[node.getAttribute('data-slot')] = node;
    });

    var supportsInert = null;
    var openIndex = startOpen;

    function applyPanelState(index) {
      openIndex = index;
      steps.forEach(function (el, i) {
        var isOpen = i === index;
        var btn = el.querySelector('.step-head');
        var panel = el.querySelector('.step-panel');
        el.classList.toggle('open', isOpen);
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (supportsInert === null) supportsInert = 'inert' in panel;
        if (supportsInert) panel.inert = !isOpen;
        else markPanelFocusables(panel, isOpen);
        panel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      });
    }

    function setOpen(index) {
      applyPanelState(index);
    }

    /* 面板內若在掛載後才插入互動元素（例如繼承人配置器），呼叫此函式重新套用
       收合狀態的 Tab 順序；支援 inert 的瀏覽器交由 inert 處理，不需重跑。 */
    function syncFocusables() {
      if (supportsInert === false) applyPanelState(openIndex);
    }

    steps.forEach(function (el, i) {
      var btn = el.querySelector('.step-head');
      btn.addEventListener('click', function () {
        setOpen(el.classList.contains('open') ? -1 : i);
      });
    });

    setOpen(startOpen);

    return {
      el: container,
      open: setOpen,
      syncFocusables: syncFocusables,
      total: steps.length,
      slots: slots,
      groups: GROUPS
    };
  }

  var api = { mount: mount, STEPS: STEPS, GROUPS: GROUPS, icons: ICON };

  if (typeof window !== 'undefined') window.EstateSteps = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);