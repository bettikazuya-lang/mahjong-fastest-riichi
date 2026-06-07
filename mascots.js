/* ============================================================
   mascots.js — animal characters (owl master / hedgehog student)
   画像版：chars/*.png（フクロウ師匠 / ハリくん）を表情でマッピング
   MJC.avatar(who, expr) -> avatar <img> (HTML string)
   MJC.line(who, expr, html) -> one dialogue line (avatar + bubble)
   who: "master"(owl) | "student"(hedgehog)
   expr: normal | happy | think | surprise | point | proud | panic
   ============================================================ */
(function (global) {
  const NAME = { master: "フクロウ師匠", student: "ハリくん" };

  // 表情 → 画像ファイル
  const IMG = {
    master: {
      normal:   "chars/owl-point.png",
      point:    "chars/owl-board.png",
      happy:    "chars/owl-happy.png",
      proud:    "chars/owl-proud.png",
      think:    "chars/owl-think.png",
      read:     "chars/owl-read.png",
      surprise: "chars/owl-wink.png",
      wink:     "chars/owl-wink.png",
      tile:     "chars/owl-tile.png",
      panic:    "chars/owl-think.png"
    },
    student: {
      normal:   "chars/hog-normal.png",
      point:    "chars/hog-eager.png",
      eager:    "chars/hog-eager.png",
      happy:    "chars/hog-happy.png",
      proud:    "chars/hog-aha.png",
      aha:      "chars/hog-aha.png",
      think:    "chars/hog-think.png",
      surprise: "chars/hog-surprise.png",
      cheer:    "chars/hog-cheer.png",
      panic:    "chars/hog-surprise.png",
      q:        "chars/hog-q.png"
    }
  };

  function src(who, expr) {
    const set = IMG[who] || IMG.master;
    return set[expr] || set.normal;
  }

  function avatar(who, expr) {
    expr = expr || "normal";
    const nm = NAME[who] || NAME.master;
    return `<img class="mjc-img ${who}" src="${src(who, expr)}" alt="${nm}" decoding="async">`;
  }

  function name(who) { return NAME[who] || NAME.master; }

  function line(who, expr, html) {
    const nm = NAME[who] || NAME.master;
    const side = who === "master" ? "left" : "right";
    return `<div class="mjc-line ${side} ${who}">
      <div class="mjc-av">${avatar(who, expr)}<span class="mjc-nm">${nm}</span></div>
      <div class="mjc-bubble">${html}</div>
    </div>`;
  }

  function render(root) {
    root = root || document;
    root.querySelectorAll("[data-mascot]").forEach(el => {
      if (el.dataset.mjcDone) return;
      const [who, expr] = (el.dataset.mascot || "master:normal").split(":");
      el.innerHTML = avatar(who, expr || "normal");
      el.dataset.mjcDone = "1";
    });
    // インライン会話行： <div class="mjc-line" data-who="master" data-expr="point"><div class="mjc-bubble">…</div></div>
    root.querySelectorAll(".mjc-line[data-who]").forEach(el => {
      if (el.dataset.mjcDone) return;
      const who = el.dataset.who || "master";
      const expr = el.dataset.expr || "normal";
      const nm = NAME[who] || NAME.master;
      el.classList.add(who, who === "master" ? "left" : "right");
      const av = document.createElement("div");
      av.className = "mjc-av";
      av.innerHTML = `${avatar(who, expr)}<span class="mjc-nm">${nm}</span>`;
      el.insertBefore(av, el.firstChild);
      el.dataset.mjcDone = "1";
    });
  }

  global.MJC = { avatar, line, name, render };
  if (document.readyState !== "loading") render();
  else document.addEventListener("DOMContentLoaded", () => render());
})(window);
