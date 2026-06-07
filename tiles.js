/* ============================================================
   tiles.js — 麻雀牌レンダラ（リアル寄り：白牌＋柄＋厚み）
   使い方:
     MJ.tile("3m")            -> 牌1枚のHTML文字列
     MJ.hand("234m 456p 11s") -> 手牌（空白でブロック区切り）
     MJ.render(el)            -> el内の [data-tiles] を描画
   牌コード:
     1m..9m / 1p..9p / 1s..9s   数牌（0m,0p,0s = 赤5）
     E S W N (東南西北) / H(白) Hk?  -> P=白 F=發 C=中
   ============================================================ */
(function (global) {
  const KANJI = { 1:"一",2:"二",3:"三",4:"四",5:"五",6:"六",7:"七",8:"八",9:"九" };

  // 各数のドット/バー配置（行ごとの個数）
  const ROWS = {
    1:[1], 2:[1,1], 3:[1,1,1], 4:[2,2], 5:[2,1,2],
    6:[2,2,2], 7:[1,3,3], 8:[2,2,2,2], 9:[3,3,3]
  };

  function dotsMarkup(n, kind) {
    // kind: "pin"(丸) | "sou"(竹バー)
    const rows = ROWS[n];
    let inner = "";
    for (let r = 0; r < rows.length; r++) {
      let cells = "";
      for (let c = 0; c < rows[r]; c++) {
        const isCenter = (n === 5 && r === 1); // 5の中央
        const cls = kind === "pin"
          ? "mj-dot" + (isCenter ? " mj-dot--accent" : "")
          : "mj-bar" + (isCenter ? " mj-bar--accent" : "");
        cells += `<span class="${cls}"></span>`;
      }
      inner += `<span class="mj-row">${cells}</span>`;
    }
    return `<span class="mj-pat mj-pat--${kind}">${inner}</span>`;
  }

  function souOne() {
    // 一索：鳥を簡略化（緑の竹＋赤の頭）
    return `<span class="mj-pat mj-pat--bird">
      <span class="mj-bird"><span class="mj-bird-head"></span><span class="mj-bird-body"></span></span>
    </span>`;
  }

  function parse(code) {
    code = code.trim();
    const honors = { E:"東", S:"南", W:"西", N:"北", P:"白", F:"發", C:"中" };
    if (honors[code]) return { type: "honor", char: honors[code], code };
    const m = code.match(/^([0-9])([mps])$/);
    if (!m) return null;
    let num = parseInt(m[1], 10);
    const suit = m[2];
    const red = num === 0;
    if (red) num = 5;
    return { type: "num", num, suit, red, code };
  }

  function faceMarkup(t) {
    if (t.type === "honor") {
      const map = { "白":"haku", "發":"hatsu", "中":"chun" };
      const k = map[t.char] || "kaze";
      if (t.char === "白") {
        return `<span class="mj-honor mj-honor--haku"><span class="mj-haku-frame"></span></span>`;
      }
      return `<span class="mj-honor mj-honor--${k}">${t.char}</span>`;
    }
    if (t.suit === "m") {
      return `<span class="mj-man${t.red ? " mj-red" : ""}">
        <span class="mj-man-num">${KANJI[t.num]}</span>
        <span class="mj-man-suit">萬</span>
      </span>`;
    }
    if (t.suit === "p") {
      return `<span class="mj-num-face${t.red ? " mj-red" : ""}">${dotsMarkup(t.num, "pin")}</span>`;
    }
    if (t.suit === "s") {
      if (t.num === 1) return `<span class="mj-num-face">${souOne()}</span>`;
      return `<span class="mj-num-face${t.red ? " mj-red" : ""}">${dotsMarkup(t.num, "sou")}</span>`;
    }
    return "";
  }

  function tile(code, opts) {
    opts = opts || {};
    const t = parse(code);
    if (!t) return `<span class="mj-tile mj-tile--err">?</span>`;
    const extra = [];
    if (opts.dim) extra.push("is-dim");
    if (opts.ghost) extra.push("is-ghost");
    if (opts.glow) extra.push("is-glow");
    if (opts.cross) extra.push("is-cross");
    const cls = ["mj-tile"].concat(extra).join(" ");
    const lbl = opts.label ? `<span class="mj-tile-tag">${opts.label}</span>` : "";
    return `<span class="${cls}" data-code="${code}"><span class="mj-face">${faceMarkup(t)}</span>${lbl}</span>`;
  }

  function hand(str, opts) {
    opts = opts || {};
    const groups = str.trim().split(/\s+/);
    const sep = opts.sep === false ? "" : null;
    const out = groups.map(g => {
      // 例 "234m" -> 2m 3m 4m ; "11s" -> 1s 1s ; 字牌は単独コード
      let codes = [];
      const mm = g.match(/^([0-9]+)([mps])$/);
      if (mm) {
        codes = mm[1].split("").map(d => d + mm[2]);
      } else {
        codes = [g];
      }
      return `<span class="mj-block">${codes.map(c => tile(c, opts.tileOpts)).join("")}</span>`;
    });
    return `<span class="mj-hand">${out.join(sep === "" ? "" : "")}</span>`;
  }

  function render(root) {
    root = root || document;
    root.querySelectorAll("[data-tile]").forEach(el => {
      if (el.dataset.done) return;
      el.innerHTML = tile(el.dataset.tile);
      el.dataset.done = "1";
    });
    root.querySelectorAll("[data-tiles]").forEach(el => {
      if (el.dataset.done) return;
      el.innerHTML = hand(el.dataset.tiles);
      el.dataset.done = "1";
    });
  }

  global.MJ = { tile, hand, render, parse };
  if (document.readyState !== "loading") render();
  else document.addEventListener("DOMContentLoaded", () => render());
})(window);
