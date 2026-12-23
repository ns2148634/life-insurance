/*!
 * assets/cg-ui.js — 宸功保險全站共用 topbar 元件
 * ---------------------------------------------------------------------------
 * 用法（<head> 內，assets/cg-ui.css 之後）：
 *
 *   <link rel="stylesheet" href="./assets/cg-ui.css">
 *   <script src="./assets/cg-ui.js" defer></script>
 *
 * 頁面只在 <body> 最上方留一個掛載點，內容全由本檔產生：
 *
 *   <header class="cg-topbar" id="topbar"
 *           data-cg-topbar
 *           data-cg-title="人生圖資料"
 *           data-cg-links="開啟人生收支曲線圖|./insurance-needs.html"
 *           data-cg-who data-cg-logout data-cg-profile></header>
 *
 * 產生的固定順序：
 *   左：品牌（crest + Chenggong Insurance + 頁名）
 *   右：.cg-menu 面板（data-cg-links 連結 → whoami → 我的帳號 → 登出 → ← 回主畫面）
 *       → data-cg-keep 插槽 → ☰ 切換鈕
 *
 *   .cg-menu 桌面是 display:contents（直接平鋪成一列）；手機（<900px）只有
 *   「面板項目 ≥ 2 個」時才會在掛載點加 .cg-topbar--menu 收成一顆 ☰ 下拉面板。
 *   0～1 項的頁面（manager-income / insurance-needs / estate / career）維持平鋪、不產生 ☰。
 *
 * 屬性的完整對照表與例外頁面（index / login / 90day）見 DEV.md「四之三」。
 * ---------------------------------------------------------------------------
 * 設計原則
 *   1. 全部用 DOM API（textContent）產生，不拼 innerHTML。
 *   2. 登入狀態優先吃 window.authGuard.ready；沒有守衛的頁面（accounts、
 *      video-training、sharing）退回 window.__cgSb 或自行以 config.js 的全域名稱建立 client。
 *   3. 站根由本檔（assets/cg-ui.js）的位置推導，根目錄與子目錄頁面共用同一份。
 */
(function () {
  "use strict";

  /* ---------- 0. 找出自己（script）的位置，推導站根 ---------- */
  var me = document.currentScript;
  if (!me) {
    var all = document.getElementsByTagName("script");
    for (var i = all.length - 1; i >= 0; i--) {
      if (/cg-ui\.js/.test(all[i].getAttribute("src") || "")) { me = all[i]; break; }
    }
  }
  var rootPath = "/";
  try {
    var meUrl = new URL((me && me.getAttribute("src")) || "./assets/cg-ui.js", location.href);
    rootPath = new URL("../", meUrl).pathname;
  } catch (e) {
    rootPath = "/";
  }
  function fromRoot(rel) { return rootPath + String(rel).replace(/^\/+/, ""); }

  /* ---------- 1. 小工具 ---------- */
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function parseLinks(raw) {
    var list = [];
    String(raw || "").split(";").forEach(function (pair) {
      var idx = pair.indexOf("|");
      if (idx <= 0) return;
      var text = pair.slice(0, idx).trim();
      var href = pair.slice(idx + 1).trim();
      if (text && href) list.push({ text: text, href: href });
    });
    return list;
  }

  /* ---------- 2. 登入狀態（整頁快取同一個 promise） ---------- */
  var authPromise = null;

  function getAuth() {
    if (authPromise) return authPromise;

    if (window.authGuard && window.authGuard.ready) {
      authPromise = window.authGuard.ready;
      return authPromise;
    }

    var sb = window.__cgSb || null;
    if (!sb && window.supabase
        && typeof SUPABASE_URL !== "undefined"
        && typeof SUPABASE_ANON_KEY !== "undefined") {
      try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); } catch (e) { sb = null; }
    }
    if (!sb) return Promise.resolve(null);

    authPromise = sb.auth.getSession().then(function (res) {
      var s = (res && res.data) ? res.data.session : null;
      return s ? { sb: sb, session: s, user: s.user } : { sb: sb, session: null, user: null };
    }, function () { return null; });
    return authPromise;
  }

  /* ---------- 3. whoami 與登出（所有頁面共用同一套行為） ---------- */
  var whoNodes = [];

  function setUser(name, isAdmin) {
    var text = (name || "同仁") + (isAdmin ? "（管理員）" : "");
    for (var i = 0; i < whoNodes.length; i++) whoNodes[i].textContent = text;
  }

  function mountAuth(whoEl, logoutBtn, loginHref) {
    if (whoEl) {
      whoNodes.push(whoEl);
      getAuth().then(function (g) {
        if (!g || !g.user) {
          whoEl.textContent = "同仁";
          return;
        }
        whoEl.textContent = g.user.email || "同仁";
        if (!g.sb || !g.sb.from) return;
        try {
          var q = g.sb.from("profiles")
            .select("full_name, email, is_admin")
            .eq("id", g.user.id)
            .maybeSingle();
          Promise.resolve(q).then(function (res) {
            var prof = res && res.data;
            var name = (prof && (prof.full_name || prof.email)) || g.user.email || "同仁";
            whoEl.textContent = name + (prof && prof.is_admin ? "（管理員）" : "");
          }, function () { /* 查不到就維持 email */ });
        } catch (e) { /* 同上 */ }
      }, function () { whoEl.textContent = "同仁"; });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        var go = function () { location.replace(loginHref); };
        getAuth().then(function (g) {
          if (g && g.sb && g.sb.auth && g.sb.auth.signOut) {
            return g.sb.auth.signOut().then(go, go);
          }
          go();
        }, go);
      });
    }
  }

  /* ---------- 3.5 手機下拉面板（項目 ≥ 2 才啟用） ---------- */
  var menuSeq = 0;
  var menuCtrls = [];
  var docBound = false;

  function closeMenus(except) {
    for (var i = 0; i < menuCtrls.length; i++) {
      var c = menuCtrls[i];
      if (c !== except && c.menu.classList.contains("open")) c.setOpen(false);
    }
  }

  function bindMenu(mount, toggle, menu) {
    var ctrl = {
      mount: mount,
      toggle: toggle,
      menu: menu,
      setOpen: function (open) {
        if (open) menu.classList.add("open");
        else menu.classList.remove("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "關閉選單" : "開啟選單");
      }
    };
    menuCtrls.push(ctrl);

    toggle.addEventListener("click", function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var open = !menu.classList.contains("open");
      closeMenus(ctrl);
      ctrl.setOpen(open);
    });

    if (docBound) return;
    docBound = true;

    // 點面板外關閉
    document.addEventListener("click", function (ev) {
      for (var i = 0; i < menuCtrls.length; i++) {
        var c = menuCtrls[i];
        if (c.menu.classList.contains("open") && !c.mount.contains(ev.target)) c.setOpen(false);
      }
    });
    // Esc 關閉
    document.addEventListener("keydown", function (ev) {
      var k = ev && ev.key;
      if (k !== "Escape" && k !== "Esc") return;
      for (var i = 0; i < menuCtrls.length; i++) {
        var c = menuCtrls[i];
        if (c.menu.classList.contains("open")) {
          c.setOpen(false);
          if (c.toggle.focus) c.toggle.focus();
        }
      }
    });
    // 回到桌面寬度時一律關閉（桌面是平鋪，不需要面板狀態）
    window.addEventListener("resize", function () {
      if (window.innerWidth < 900) return;
      for (var i = 0; i < menuCtrls.length; i++) {
        var c = menuCtrls[i];
        if (c.menu.classList.contains("open")) c.setOpen(false);
      }
    });
  }

  /* ---------- 4. 產生單一 topbar ---------- */
  function mountOne(mount) {
    var d = mount.dataset || {};

    if (d.cgFixed !== undefined) mount.classList.add("cg-topbar--fixed");

    // 先記住頁面要保留的元素（例如 #tbSteps、#menu-toggle、#statusText）
    var keep = [];
    var kept = mount.querySelectorAll("[data-cg-keep]");
    for (var k = 0; k < kept.length; k++) keep.push(kept[k]);
    while (mount.firstChild) mount.removeChild(mount.firstChild);

    /* 品牌區 */
    var brand = make("div", "cg-brand");
    var crest = make("span", "cg-crest");
    var img = document.createElement("img");
    img.src = d.cgCrest || fromRoot("icon-192.png");
    img.alt = "宸功保險";
    crest.appendChild(img);
    brand.appendChild(crest);
    brand.appendChild(make("span", "cg-brand-name", "Chenggong Insurance"));
    if (d.cgTitle) brand.appendChild(make("span", "cg-page-name", d.cgTitle));

    /* 右側動作區：.cg-menu 內是面板項目；桌面 display:contents 直接平鋪成一列 */
    var actions = make("div", "cg-topbar-actions");
    var menu = make("div", "cg-menu");
    menuSeq++;
    menu.id = "cg-menu-" + menuSeq;
    var itemCount = 0;

    parseLinks(d.cgLinks).forEach(function (item) {
      var a = make("a", "cg-toplink", item.text);
      a.href = item.href;
      menu.appendChild(a);
      itemCount++;
    });

    var whoEl = null;
    if (d.cgWho !== undefined) {
      whoEl = make("span", "cg-who", "載入中…");
      whoEl.id = "whoami";
      menu.appendChild(whoEl);
      itemCount++;
    }

    if (d.cgProfile !== undefined) {
      var profile = make("a", "cg-toplink", "我的帳號");
      profile.href = d.cgProfile || fromRoot("video-training/profile.html");
      menu.appendChild(profile);
      itemCount++;
    }

    var logoutBtn = null;
    if (d.cgLogout !== undefined) {
      logoutBtn = make("button", "cg-topbtn", "登出");
      logoutBtn.type = "button";
      logoutBtn.id = "logoutBtn";
      menu.appendChild(logoutBtn);
      itemCount++;
    }

    if (d.cgHome !== "off") {
      var home = make("a", "cg-back", "← 回主畫面");
      home.href = d.cgHome || fromRoot("index.html");
      menu.appendChild(home);
      itemCount++;
    }

    actions.appendChild(menu);

    // 頁面自訂插槽（步驟條、選單鈕、狀態文字…）留在 bar 上，收合時仍看得到
    keep.forEach(function (node) {
      if (node.classList) node.classList.add("cg-keep");
      actions.appendChild(node);
    });

    // 項目 ≥ 2 才在手機收成一顆 ☰；0～1 項的頁面維持平鋪，不產生多餘按鈕
    if (itemCount >= 2) {
      mount.classList.add("cg-topbar--menu");
      var toggle = make("button", "cg-nav-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-label", "開啟選單");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", menu.id);
      for (var b = 0; b < 3; b++) toggle.appendChild(document.createElement("span"));
      actions.appendChild(toggle);
      bindMenu(mount, toggle, menu);
    }

    mount.appendChild(brand);
    mount.appendChild(actions);

    if (whoEl || logoutBtn) {
      mountAuth(whoEl, logoutBtn, d.cgLogin || fromRoot("login.html"));
    }
  }

  /* ---------- 5. 初始化 ---------- */
  function init() {
    whoNodes = [];
    menuCtrls = [];   // 重建 DOM 後舊的面板控制器（指向已移除節點）直接丟掉；document 監聽器只綁一次
    var nodes = document.querySelectorAll("[data-cg-topbar]");
    for (var n = 0; n < nodes.length; n++) mountOne(nodes[n]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  /* 供頁面在改完姓名後同步 topbar（例如 members.html 儲存我的檔案） */
  window.CGTopbar = {
    setUser: setUser,
    refresh: init
  };
})();
