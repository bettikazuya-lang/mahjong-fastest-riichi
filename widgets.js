/* ============================================================
   widgets.js — 教材インタラクション（MJ tiles.js に依存）
   使い方：各ウィジェットは
     <div class="w-XXX" data-for="id"></div>
     <script type="application/json" data-cfg="id">{...}</script>
   として置き、最後に MJW.init() で一括描画。
   ============================================================ */
(function (global) {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function cfg(id) {
    const s = $(`script[data-cfg="${id}"]`);
    if (!s) return {};
    try { return JSON.parse(s.textContent); } catch (e) { console.warn("cfg parse", id, e); return {}; }
  }
  const tile = (c, o) => MJ.tile(c, o);
  const hand = (h, o) => MJ.hand(h, o);

  /* ---------- 受け入れカウンター ---------- */
  function ukeire(el) {
    const c = cfg(el.dataset.for);
    const draws = c.draws || [];
    const types = draws.length;
    const total = draws.reduce((a, d) => a + (d.count || 0), 0);
    el.innerHTML = `
      <div class="uk">
        <div class="uk-top">
          <span class="uk-label">${c.label || "いまの手（13枚）"}</span>
          <span class="uk-sum"><b>${types}</b>種 <b>${total}</b>枚</span>
        </div>
        <div class="uk-hand">${hand(c.hand)}</div>
        <div class="uk-prompt">${c.prompt || "▼ ツモると変わる。引いた牌をタップ"}</div>
        <div class="uk-draws">${draws.map((d, i) =>
          `<button class="uk-draw" data-i="${i}">${tile(d.tile)}<span class="uk-cnt">残${d.count}</span></button>`).join("")}</div>
        <div class="uk-result" aria-live="polite"></div>
      </div>`;
    const res = $(".uk-result", el);
    $$(".uk-draw", el).forEach(btn => {
      btn.addEventListener("click", () => {
        $$(".uk-draw", el).forEach(b => b.classList.remove("on"));
        btn.classList.add("on");
        const d = draws[+btn.dataset.i];
        res.innerHTML = `
          <div class="uk-res-in">
            <div class="uk-res-hand">${d.to ? hand(d.to) : ""}</div>
            <div class="uk-res-msg ${d.tenpai ? "tenpai" : ""}">
              ${d.tenpai ? "🎉 テンパイ！" : ""}${d.wait ? ` 待ち：${d.wait}` : ""}
              ${d.msg ? `<span class="uk-res-note">${d.msg}</span>` : ""}
            </div>
          </div>`;
        res.classList.remove("show"); void res.offsetWidth; res.classList.add("show");
      });
    });
    if (c.note) el.insertAdjacentHTML("beforeend", `<div class="handcard-note">${c.note}</div>`);
  }

  /* ---------- 比較バー ---------- */
  function compare(el) {
    const c = cfg(el.dataset.for);
    const items = c.items || [];
    const max = Math.max(...items.map(i => i.value), 1);
    el.innerHTML = `
      <div class="cmp2 ${c.compact ? "compact" : ""}">
        ${c.title ? `<div class="cmp2-title">${c.title}</div>` : ""}
        <div class="cmp2-rows">
          ${items.map((it, i) => `
            <div class="cmp2-row${it.win ? " win" : ""}">
              <div class="cmp2-tiles">${hand(it.tiles)}</div>
              <div class="cmp2-meat">
                <div class="cmp2-lbl">${it.label || ""}${it.sub ? `<span class="cmp2-sub">${it.sub}</span>` : ""}</div>
                <div class="cmp2-track"><div class="cmp2-bar" data-w="${Math.round(it.value / max * 100)}" style="width:0%">
                  <span class="cmp2-val">${it.value}${c.unit || ""}</span></div></div>
              </div>
            </div>`).join("")}
        </div>
        ${c.foot ? `<div class="cmp2-foot">${c.foot}</div>` : ""}
      </div>`;
  }
  function animateBars(scope) {
    $$(".cmp2-bar", scope).forEach(b => {
      if (b.dataset.done) return;
      b.dataset.done = "1";
      requestAnimationFrame(() => { b.style.width = b.dataset.w + "%"; });
    });
  }

  /* ---------- 5ブロックの進め方フロー ---------- */
  const FLOW = {
    "4": { key: "4", tag: "5ブロック未満", color: "blue",
      head: "いちばん弱い「孤立牌」を切る",
      body: "ブロックがまだ足りない。浮いている孤立牌のうち、いちばんくっつきにくい牌を切って、強い牌をブロックの種として残す。",
      tool: "→ 道具：第4章 孤立牌の比較" },
    "5": { key: "5", tag: "ちょうど5ブロック", color: "green",
      head: "各ブロックを「強くする」",
      body: "もう数は足りている。ここからは愚形をフォロー牌で補強したり、複合ターツで受けを広げたり、5ブロックを“分厚く”持って良形テンパイを目指す。",
      tool: "→ 道具：第5・6章 ターツ／複合形" },
    "6": { key: "6", tag: "6ブロック以上", color: "red",
      head: "いちばん弱い「ブロック」を落とす",
      body: "ブロック過剰。ペンチャン＜カンチャン＜リャンメンの順に弱いブロックから外して、5ブロックに整える。",
      tool: "→ 道具：第5章 ターツの比較" }
  };
  function flow(el) {
    el.innerHTML = `
      <div class="flow">
        <div class="flow-q">手牌のブロックを数える。いくつ？</div>
        <div class="flow-seg">
          ${["4", "5", "6"].map(k => `<button class="flow-b" data-k="${k}">${k === "6" ? "6＋" : k}ブロック</button>`).join("")}
        </div>
        <div class="flow-card"></div>
      </div>`;
    const card = $(".flow-card", el);
    function pick(k) {
      $$(".flow-b", el).forEach(b => b.classList.toggle("on", b.dataset.k === k));
      const f = FLOW[k];
      card.className = "flow-card show c-" + f.color;
      card.innerHTML = `<div class="flow-tag">${f.tag}</div><div class="flow-head">${f.head}</div>
        <div class="flow-body">${f.body}</div><div class="flow-tool">${f.tool}</div>`;
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    }
    $$(".flow-b", el).forEach(b => b.addEventListener("click", () => pick(b.dataset.k)));
    pick("6");
  }

  /* ---------- 守備判定 ---------- */
  function defense(el) {
    el.innerHTML = `
      <div class="def">
        <div class="def-q">
          <div class="def-qlabel">① 場の状況は？</div>
          <div class="def-opts" data-g="threat">
            <button data-v="riichi" class="on">相手がリーチ</button>
            <button data-v="naki">2段目で2鳴きの相手</button>
            <button data-v="none">特になし（平場）</button>
          </div>
        </div>
        <div class="def-q">
          <div class="def-qlabel">② 自分の手は？</div>
          <div class="def-opts" data-g="shanten">
            <button data-v="tenpai" class="on">テンパイ</button>
            <button data-v="iishanten">1シャンテン</button>
            <button data-v="far">2シャンテン以遠</button>
          </div>
        </div>
        <div class="def-q">
          <div class="def-qlabel">③ 上ぶれ条件</div>
          <div class="def-opts multi">
            <button data-t="dora3">ドラ3以上</button>
            <button data-t="oya">脅威は親</button>
          </div>
        </div>
        <div class="def-out"></div>
      </div>`;
    const state = { threat: "riichi", shanten: "tenpai", dora3: false, oya: false };
    const out = $(".def-out", el);
    function judge() {
      let push = false, head = "", why = "";
      if (state.threat === "none") { push = true; head = "まっすぐ攻める"; why = "脅威なし。自分の最速リーチに全力でOK。"; }
      else {
        const safeNeed = state.threat === "riichi" ? "tenpai" : "iishanten"; // naki は1シャンテン以上で押し可
        const rank = { tenpai: 2, iishanten: 1, far: 0 };
        const ok = rank[state.shanten] >= rank[safeNeed];
        if (ok) { push = true; head = "押してOK"; why = state.threat === "riichi"
          ? "自分もテンパイ。リーチには受けて立つ価値がある（待ち・打点が良ければなお押し）。"
          : "1シャンテン以上ある。鳴き相手にはまだ間に合う。"; }
        else { push = false; head = "即オリ"; why = state.threat === "riichi"
          ? "テンパイしていない。リーチには無理せずベタ降り。これだけで放銃は激減する。"
          : "1シャンテンに満たない。2鳴き相手には深追いせず撤退。"; }
        // 例外：ドラ3 かつ 相手が親でない → 押してOK
        if (!push && state.dora3 && !state.oya) { push = true; head = "押してOK（例外）"; why = "ドラ3以上で打点十分、かつ脅威が親ではない。これだけのリターンがあるなら多少シャンテンが遠くても押す価値がある。"; }
      }
      out.className = "def-out show " + (push ? "push" : "fold");
      out.innerHTML = `<div class="def-verdict">${push ? "▶ " : "■ "}${head}</div><div class="def-why">${why}</div>`;
    }
    $$('.def-opts[data-g]', el).forEach(g => {
      $$("button", g).forEach(b => b.addEventListener("click", () => {
        $$("button", g).forEach(x => x.classList.remove("on"));
        b.classList.add("on"); state[g.dataset.g] = b.dataset.v; judge();
      }));
    });
    $$('.def-opts.multi button', el).forEach(b => b.addEventListener("click", () => {
      b.classList.toggle("on"); state[b.dataset.t] = b.classList.contains("on"); judge();
    }));
    judge();
  }

  /* ---------- 育つ図（孤立牌→ブロック→面子の道筋） ---------- */
  function grow(el) {
    const c = cfg(el.dataset.for);
    const rows = c.rows || [];
    function step(s, idx, last) {
      const via = s.via ? `<span class="grow-arrow"><span class="grow-via">＋${s.via}</span><span class="grow-ar">→</span></span>` : "";
      const cls = "grow-grp" + (s.done ? " done" : "") + (s.start ? " start" : "");
      const cap = s.cap ? `<span class="grow-cap">${s.cap}</span>` : "";
      return `${via}<span class="${cls}">${hand(s.t)}${cap}</span>`;
    }
    el.innerHTML = `
      <div class="grow">
        ${c.title ? `<div class="grow-title">${c.title}</div>` : ""}
        ${rows.map(r => `
          <div class="grow-row">
            <div class="grow-head">
              <b>${r.head}</b>
              ${r.tag ? `<span class="grow-tag ${r.tagType || ""}">${r.tag}</span>` : ""}
            </div>
            <div class="grow-branches">
              ${(r.branches || []).map(b => `<div class="grow-branch">${b.seq.map((s, i) => step(s, i, i === b.seq.length - 1)).join("")}</div>`).join("")}
            </div>
            ${r.note ? `<div class="grow-note">${r.note}</div>` : ""}
          </div>`).join("")}
        ${c.foot ? `<div class="grow-foot">${c.foot}</div>` : ""}
      </div>`;
  }

  /* ---------- ブロック分解（弱い順に並べて“切る1つ”を絞る） ---------- */
  function blocks(el) {
    const c = cfg(el.dataset.for);
    const bs = c.blocks || [];
    el.innerHTML = `
      <div class="blocks">
        ${c.label ? `<div class="blocks-label">${c.label}</div>` : ""}
        ${c.hand ? `<div class="blocks-hand">${hand(c.hand)}</div>` : ""}
        <div class="blocks-grid">
          ${bs.map(b => {
            const cls = "blk " + (b.cls || "keep");
            const badge = b.new ? `<span class="blk-badge new">NEW</span>` : (b.cls === "drop" ? `<span class="blk-badge drop">切る</span>` : "");
            return `<div class="${cls}">${badge}<div class="blk-tiles">${hand(b.t)}</div><div class="blk-meta"><b>${b.name || ""}</b>${b.rank ? `<span class="blk-rank r-${b.rankCls || ""}">${b.rank}</span>` : ""}</div></div>`;
          }).join("")}
        </div>
        ${c.verdict ? `<div class="blocks-verdict"><span class="bv-ar">▶</span> ${c.verdict}</div>` : ""}
        ${c.foot ? `<div class="blocks-foot">${c.foot}</div>` : ""}
      </div>`;
  }

  /* ---------- スクロール演出 / 進捗 / 目次 ---------- */
  function observers() {
    setTimeout(() => animateBars(document), 150);
    document.addEventListener("scroll", () => animateBars(document), { passive: true });
    // 進捗バー
    const bar = $(".progress");
    if (bar) {
      const upd = () => {
        const h = document.documentElement;
        const p = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
        bar.style.width = Math.min(100, p * 100) + "%";
      };
      document.addEventListener("scroll", upd, { passive: true }); upd();
    }
    // 目次トグル
    const tb = $(".toc-btn"), toc = $(".toc");
    if (tb && toc) {
      tb.addEventListener("click", () => toc.classList.toggle("open"));
      $$("a", toc).forEach(a => a.addEventListener("click", () => toc.classList.remove("open")));
      document.addEventListener("click", e => { if (!toc.contains(e.target) && e.target !== tb) toc.classList.remove("open"); });
    }
  }

  function init() {
    if (global.MJ) MJ.render();
    $$(".w-ukeire").forEach(ukeire);
    $$(".w-compare").forEach(compare);
    $$(".w-flow").forEach(flow);
    $$(".w-grow").forEach(grow);
    $$(".w-blocks").forEach(blocks);
    $$(".w-defense").forEach(defense);
    if (global.MJ) MJ.render();
    observers();
  }

  global.MJW = { init };
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})(window);
