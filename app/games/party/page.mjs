// source/party/page.mjs
import { rules as rules2, graceMs } from "./match.mjs";

// source/party/art.mjs
import { cattleHeads } from "./match.mjs";
var esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var act = (key, label, extra = "", cls = "") => `<button type="button" data-act="${key}" class="${cls}" ${extra}>${label}</button>`;
function icon(box, body, cls = "") {
  return `<svg viewBox="${box}" aria-hidden="true" focusable="false" class="${cls}">${body}</svg>`;
}
var horn = icon("0 0 42 32", `<path fill="currentColor" d="M1 1q7 8 15 5l5-1 5 1q8 3 15-5-1 12-10 14l-3 12-7 4-7-4-3-12Q2 13 1 1Z"/><path fill="none" stroke="#fff4d8" stroke-width="2.5" stroke-linecap="round" d="m14 13 3 2m11-2-3 2m-7 8v1m6-1v1"/>`, "ox");
var crown = icon("0 0 48 40", '<path fill="currentColor" d="M4 10 15 20 24 4 33 20 44 10 38 30H10Zm6 23h28v4H10Z"/><circle cx="24" cy="4" r="3" fill="currentColor"/>', "crown");
var quill = icon("0 0 40 40", '<path fill="currentColor" d="M3 37 6 24 29 1 39 11 16 34Zm4-4 6-2-5-5Z"/><path fill="none" stroke="#fffcf2" stroke-width="2" d="m23 6 10 10M6 24l10 10"/>', "quill");
function motif(type2) {
  return type2 === "bull" ? horn : type2 === "avalon" ? crown : quill;
}
function numberCard(n) {
  const amt = cattleHeads(n);
  return `<span class="number-card worth-${amt}" aria-label="${n} 点，${amt} 个牛头"><b>${n}</b><small>${horn}${amt}</small></span>`;
}
var shields = [
  '<path d="m24 10 6 11 9 5-9 3-6 11-5-11-9-3 9-5Z"/>',
  '<path d="M24 9a15 15 0 1 0 14 21Q21 34 24 9Z"/><path d="m32 11 2 6 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
  '<path d="m24 8 8 13h-4l8 11H27v6h-6v-6h-9l8-11h-4Z"/>',
  '<path d="M12 30 10 14l8 6 6-11 6 11 8-6-3 16Zm1 3h22v3H13Z"/>',
  '<path d="M13 28 9 11l15 9 15-9-5 18-10 8Z"/><path d="m16 23 5 2m11-2-5 2" stroke="#24304a" stroke-width="3"/>',
  '<path d="M24 8q18 18 5 28 1-9-6-12 1 8-5 11Q6 24 24 8Z"/>',
  '<path d="M11 10h7v5h4v-5h5v5h4v-5h6v12h-4v15H15V22h-4Z"/>',
  '<path d="M24 11 11 28l10 2 3 9 4-9 10-2Z"/>',
  '<path d="M14 12h19v7l-6 8v5l6 4H14l7-4v-5l-7-8Z"/>',
  '<path d="M24 7 12 19l12 19 12-19Zm0 7 5 6-5 8-5-8Z" fill-rule="evenodd"/>'
];
var enamels = ["#c45441", "#4870a3", "#32817c", "#b27b36", "#85579b", "#b25472", "#547784", "#3276a3", "#287d62", "#b25733"];
function shield(i) {
  return icon("0 0 48 52", `<path d="M4 7 24 2 44 7V25Q44 40 24 50 4 40 4 25Z" stroke="#dfbd78" stroke-width="2.5" fill="${enamels[i]}"/><path d="M24 4V47Q43 37 43 26V8Z" fill="#101027" opacity=".23"/><g fill="#ffe7a9">${shields[i]}</g>`, "shield");
}
var hills = icon("0 0 1260 400", `<circle cx="962" cy="109" r="83" fill="#ffdda3"/>
<path d="M0 288 152 105 240 188 418 58 622 215 758 129 928 245 1090 80 1260 205V400H0Z" fill="#9eaf9f"/>
<path d="m309 138 109-80 80 63-43-13-17 17-40-27Zm708 21 73-79 60 44-34-6-12 12-20-9Z" fill="#fff3d3"/>
<path d="M0 169 74 161 200 242 302 178 630 313 913 220 1040 281 1260 136V400H0Z" fill="#49776b"/>
<path d="M0 309Q200 255 511 328Q715 220 1260 325V400H0Z" fill="#215247"/>`, "scenery");
var skyline = icon("0 0 1260 400", `<circle cx="977" cy="119" r="84" fill="#f9d889"/>
<path fill="#627497" d="M0 288 224 142 473 319 656 222 820 300 1080 157 1260 291V400H0Z"/>
<path fill="#263450" d="M0 132 152 242 363 225 626 365 853 249 955 204 1031 228 1260 149V400H0Z"/>
<path fill="#101d32" d="M875 271V155H864L890 98 917 155H908V183H948V103H938L967 29 994 103H984V170H1010V145H1005L1026 95 1050 145H1042V255L1260 288V400H0V306Q164 239 438 306T875 271Z"/>
<path stroke="#f4d997" stroke-width="4" d="M890 165v15m77-70v17m60 33v10m-83 31v8m36-14v8"/>`, "scenery");

// source/party/timing.mjs
import { defaultTimes, legalTimes } from "./match.mjs";
function valueLabel(t) {
  return t === 0 ? "不限" : t % 60 ? t + "秒" : t / 60 + "分";
}
function durationButton(v, host) {
  if (v.gameType !== "sketch-relay") return "";
  const [paint4, guess] = v.relayTimes || defaultTimes;
  const label = "画 " + valueLabel(paint4) + " · 猜 " + valueLabel(guess);
  return host ? act("timing", label, 'aria-label="设置画画和猜图时间"', "relay-time") : '<span class="relay-time">' + label + "</span>";
}
var presets = [30, 60, 120, 180, 0];
function configureTime({ v, show: show2, sheet: sheet3, dismiss: dismiss2, send: send2 }) {
  const times = v.relayTimes || defaultTimes;
  const row2 = (name2, i) => `<fieldset><legend>${name2}</legend>
    <div class="intervals">${presets.map((t) => `<button type="button" data-seconds="${t}">${t ? valueLabel(t) : "不限时"}</button>`).join("")}</div>
    <label><input type="text" inputmode="numeric" enterkeyhint="done" maxlength="4" autocomplete="off" aria-label="${name2}秒数" value="${times[i] || ""}" placeholder="${times[i] ? "输入秒数" : "不限时"}"> 秒</label>
    </fieldset>`;
  show2("每一棒多长时间？", `<form class="relay-clock">${row2("画画", 0)}${row2("猜图", 1)}
    <div class="clock-commit"><small role="status">也能填 1～3600 秒。修改后需重新准备。</small>
    <button type="submit" class="primary">确定</button></div></form>`, "timing");
  const form = sheet3.querySelector(".relay-clock");
  let saving = false;
  const read = () => [...form.elements].filter((el) => el.tagName === "INPUT").map((el) => el.dataset.free === "yes" ? 0 : /^\d{1,4}$/.test(el.value) && Number(el.value) > 0 ? Number(el.value) : NaN);
  function paint4() {
    const values = read(), valid = legalTimes(values);
    for (const [i, row3] of [...form.querySelectorAll("fieldset")].entries()) {
      for (const b of row3.querySelectorAll("button")) b.setAttribute("aria-pressed", String(Number(b.dataset.seconds) === values[i]));
      row3.disabled = saving;
    }
    form.querySelector("button[type=submit]").disabled = saving || !valid;
    form.querySelector("small").textContent = valid ? "也能填 1～3600 秒。修改后需重新准备。" : "请填 1～3600 的整数，或点「不限时」。";
  }
  for (const [i, row3] of [...form.querySelectorAll("fieldset")].entries()) {
    const input = row3.querySelector("input");
    if (times[i] === 0) input.dataset.free = "yes";
    row3.addEventListener("click", (e) => {
      if (!e.target.matches("button[data-seconds]")) return;
      const t = Number(e.target.dataset.seconds);
      input.value = t || "";
      input.dataset.free = t ? "no" : "yes";
      input.placeholder = t ? "输入秒数" : "不限时";
      paint4();
    });
    input.addEventListener("focus", () => input.select());
    input.addEventListener("input", () => {
      input.dataset.free = "no";
      input.placeholder = "输入秒数";
      paint4();
    });
  }
  paint4();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const relayTimes = read();
    if (saving || !legalTimes(relayTimes)) return;
    if (relayTimes.every((t, i) => t === times[i])) return dismiss2();
    saving = true;
    paint4();
    const result = await send2("configure", { relayTimes });
    if (!form.isConnected) return;
    if (result === true) return dismiss2();
    saving = false;
    paint4();
    form.querySelector("small").textContent = result || "还没改好，请再试一次。";
  });
}

// source/party/stamps.mjs
import { paint } from "./ink.mjs";
var reactions = ["😂", "👏", "🤯", "❤️"];
var labels = ["笑出声", "太棒了", "没想到", "喜欢"];
var awards = ["神还原", "最离谱"];
var btn = (action, i, text, attrs = "", style = "") => act(action, text, `data-index="${i}" ${attrs}`, style);
function feedbackFor(before, g) {
  if (!before || before.matchId !== g?.matchId || before.seat !== g.seat || !before.social || !g.social || g.seat < 0) return;
  const prev = before.social, s = g.social;
  const i = s.received?.findIndex((mark, i2) => mark && mark !== prev.received?.[i2]);
  if (i > 0) return `下一棒给你的${i % 2 ? "画" : "猜词"}回了 ${reactions[s.received[i] - 1]}`;
  const cheer = s.cheers?.findIndex((n, i2) => n > prev.cheers?.[i2]);
  if (cheer >= 0 && s.reply?.mark !== cheer + 1) return "有人给大家打气 " + reactions[cheer];
}
function replyBar(reply, cheers) {
  if (!reply) return "";
  return `<div class="reply-bar"><span>${reply.mark ? "已送出" : reply.turn === 0 ? "给大家打气" : "给上一棒回个表情"}</span>
    <div class="emotes">${reactions.map((emoji, i) => btn(
    "reply-page",
    i + 1,
    emoji + (reply.turn === 0 && cheers[i] ? " " + cheers[i] : ""),
    `aria-label="${labels[i]}" aria-pressed="${reply.mark === i + 1}" ${reply.mark ? "disabled" : ""}`
  )).join("")}</div></div>`;
}
function shortcut(s) {
  return s?.reply && !s.reply.mark ? act("send-reply", s.reply.turn ? "回表情" : "打气", "", "mini-reply") : "";
}
var pageAt = (g, at2) => g.books?.[Math.floor(at2 / (g.length + 1))]?.[at2 % (g.length + 1)];
var eligible = (g, at2) => Number.isInteger(at2) && at2 > 0 && at2 % (g.length + 1) !== 0 && !!pageAt(g, at2)?.content && g.seat >= 0 && pageAt(g, at2).seat !== g.seat;
function bookTools(g, at2, choice, practice2) {
  const s = g.social;
  if (!s) return "";
  const live = g.stage === "show" && g.seat >= 0;
  if (!at2 || at2 % (g.length + 1) === 0 || !pageAt(g, at2).content)
    return live && !practice2 ? shortcut(s) : "";
  const editable = live && eligible(g, at2) && !practice2;
  const options = reactions.map((emoji, i) => btn(
    "react-book",
    i + 1,
    `<i>${emoji}</i><small></small>`,
    `aria-label="${labels[i]}" aria-pressed="false" ${live ? "" : "disabled"}`
  )).join("");
  return `<div class="emotes flip-reactions" aria-label="本页表情">${options}${editable ? btn("nominate-page", at2, choice?.includes(at2) ? "已提名" : "提名", "", choice?.includes(at2) ? "chosen" : "") : ""}</div>`;
}
function syncCounts(root2, g, at2) {
  const s = g?.social;
  if (!s?.totals) return;
  for (const el of root2.querySelectorAll("[data-act=react-book]")) {
    const i = Number(el.dataset.index);
    el.setAttribute("aria-pressed", String(s.mine?.[at2] === i));
    const amount = s.totals[at2][i - 1];
    const text = el.querySelector("small");
    if (text.dataset.count !== void 0 && Number(text.dataset.count) < amount) {
      const icon2 = el.querySelector("i");
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
        icon2.animate?.([{ transform: "scale(1)" }, { transform: "translateY(-6px) rotate(-12deg) scale(1.45)" }, { transform: "scale(1)" }], 360);
    }
    text.dataset.count = String(amount);
    text.textContent = amount || "";
    el.setAttribute("aria-label", labels[i - 1] + " " + amount);
  }
}
function thumbnail(g, at2) {
  const e = pageAt(g, at2);
  if (!e?.content) return '<i class="blank-art">空页</i>';
  return e.kind === "drawing" ? `<canvas data-art="${at2}" width="384" height="288" aria-label="第${at2 % (g.length + 1)}棒的画"></canvas>` : `<span class="page-quote">${esc(e.content)}</span>`;
}
function illustrate(root2, g) {
  for (const canvas of root2.querySelectorAll("canvas[data-art]")) paint(canvas, pageAt(g, Number(canvas.dataset.art)).content);
}
var byline = (g, at2) => esc(g.players[pageAt(g, at2).seat].name);
var folio = (g, at2) => `第 ${Math.floor(at2 / (g.length + 1)) + 1} 本 · 第 ${at2 % (g.length + 1)} 棒`;
var tag = (i) => `<span class="prize p${i}">${awards[i]}</span>`;
function face(g, at2) {
  return `<span class="sample">${thumbnail(g, at2)}</span><b>${byline(g, at2)}</b><small>${folio(g, at2)}</small>`;
}
function nominee(g, at2, choice) {
  return `<div class="nomination"><div class="album-tile">${face(g, at2)}</div>
    <div class="actions">${awards.map((a, i) => btn("pin-award", i, (choice[i] === at2 ? "取消" : "") + a, `aria-pressed="${choice[i] === at2}"`)).join("")}</div>
    <small>先替自己记下，最后一起投票。</small></div>`;
}
function voteBoard(g, choice, host, practice2) {
  const waiting2 = g.seat < 0 || g.locked[g.seat];
  const total = g.locked.filter(Boolean).length;
  const chosen = choice.filter((a) => a !== null).length;
  const progress = `<span class="votes-in">${total} / ${g.players.length} 人已交票</span>`;
  const available = choice.some((at2) => eligible(g, at2)) || g.books.some((b) => b.slice(1).some((e) => e.content && e.seat !== g.seat));
  const submitted = g.seat < 0 ? "大家正在投票" : "已交票，等大家揭晓";
  return `<section class="ballot-board ${waiting2 ? "voted" : ""}">
    <h2>${waiting2 ? submitted : practice2 ? esc(g.players[g.seat].name) + " · 选作品" : "把票投给哪一页？"}${progress}</h2>
    ${waiting2 ? "" : !available ? "<p>其他人没有交稿，跳过就好。</p>" : `<div class="prize-pair">${awards.map((a, i) => btn("pick-award", i, tag(i) + (choice[i] === null ? `<span class="sample empty-sample">＋</span><b>${i ? "最意想不到的一棒" : "和上一页最像的一棒"}</b>` : face(g, choice[i])), `aria-label="${choice[i] === null ? "选" : "更换"}${a}"`, "album-tile")).join("")}</div>`}
    <div class="actions">${waiting2 ? act("browse", "回看画册") : act("skip-vote", "跳过", "data-write") + act("cast-vote", chosen === 1 ? "投出 1 票" : "投出 2 票", "data-write " + (chosen ? "" : "disabled"), "primary")}
      ${host && !practice2 ? act("early-end", "提前揭晓") : ""}</div></section>`;
}
function pickerPages(g, book2, slot, choice) {
  const pages = g.books[book2], total = pages.length;
  return `<div class="flip-picker">
   <div class="switch-books">${btn("award-book", (book2 - 1 + g.books.length) % g.books.length, "‹", 'aria-label="上一本"')}
     <b>第 ${book2 + 1} 本 / ${g.books.length}</b>${btn("award-book", (book2 + 1) % g.books.length, "›", 'aria-label="下一本"')}
     ${choice[slot] !== null ? act("clear-award", "撤下") : ""}</div>
   <div class="flip-grid"><div class="album-tile topic"><span>原题</span>${thumbnail(g, book2 * total)}</div>
    ${pages.slice(1).map((e, j) => {
    const at2 = book2 * total + j + 1, mine = e.seat === g.seat;
    return btn(
      "award-select",
      at2,
      `<small>${j + 1} · ${j % 2 ? "猜" : "画"}${mine ? "（我）" : ""}</small>
         <span class="sample">${thumbnail(g, at2)}</span><b>${byline(g, at2)}</b>`,
      `aria-pressed="${choice[slot] === at2}" ${eligible(g, at2) ? "" : "disabled"}`,
      "album-tile"
    );
  }).join("")}</div></div>`;
}
function laurels(g) {
  const results2 = g.social?.awards;
  if (!results2) return "";
  return `<div class="winners">${results2.map(({ pages, votes: votes2 }, i) => `<div class="winner-group">
    ${pages.length ? pages.map((at2) => btn("award-page", at2, tag(i) + face(g, at2) + `<strong>${pages.length > 1 ? "并列 · " : ""}${votes2} 票</strong>`, "", "album-tile")).join("") : `<div class="album-tile unclaimed">${tag(i)}<b>无人投票</b></div>`}</div>`).join("")}</div>`;
}
function readPicks(key, g) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(value) && value.length === 2) return value.map((at2) => eligible(g, at2) ? at2 : null);
  } catch {
  }
  return [null, null];
}
function manageVotes({ keyFor, show: show2, dismiss: dismiss2, draw, send: send2, feedback: feedback2, sheet: sheet3 }) {
  let key = "", slot = 0, marked = 0, choices = [null, null];
  function remember2() {
    try {
      sessionStorage.setItem(key, JSON.stringify(choices));
    } catch {
    }
  }
  function sync(v) {
    const g = v.game;
    if (!g?.social?.totals || g.status === "finished" || g.seat < 0 || g.stage === "vote" && g.locked[g.seat]) {
      if (key && g?.books && v.selfId === g.players[g.seat]?.id && (g.status === "finished" || g.stage === "vote" && g.locked[g.seat]))
        try {
          sessionStorage.removeItem(key);
        } catch {
        }
      key = "";
      choices = [null, null];
      return;
    }
    const next = keyFor(v);
    if (key !== next) {
      key = next;
      choices = readPicks(key, g);
    }
  }
  function handle2(action, i, g, v) {
    function save(page) {
      choices[slot] = page;
      remember2();
      dismiss2();
      draw(true);
    }
    function list(book2) {
      show2("选「" + awards[slot] + "」", pickerPages(g, book2, slot, choices), "award-picker");
      illustrate(sheet3, g);
    }
    switch (action) {
      case "nominate-page":
        if (g.stage === "show" && eligible(g, i)) {
          marked = i;
          show2("提名这一页", nominee(g, i, choices), "nomination");
          illustrate(sheet3, g);
        }
        break;
      case "pin-award":
        if (g.stage === "show" && eligible(g, marked)) {
          slot = i;
          const remove = choices[i] === marked;
          save(remove ? null : marked);
          feedback2(remove ? "已取消提名" : "记下了，开票时再确认");
        }
        break;
      case "pick-award":
        slot = i;
        list(Math.floor((choices[i] ?? g.at) / (g.length + 1)));
        break;
      case "award-book":
        list(i);
        break;
      case "clear-award":
        save(null);
        break;
      case "award-select":
        if (eligible(g, i)) save(i);
        break;
      case "cast-vote":
        void send2("vote-awards", { best: choices[0], fun: choices[1] });
        break;
      case "skip-vote":
        show2("这轮不投了？", act("confirm-skip", "跳过两票", "", "primary"));
        break;
      case "confirm-skip":
        dismiss2();
        void send2("vote-awards", { best: null, fun: null });
        break;
      case "early-end":
        show2("现在揭晓？", "<p>还有 " + g.locked.filter((x) => !x).length + " 人没交票。只统计已经投出的票。</p>" + act("finish-books", "现在揭晓", "", "primary"));
        break;
      case "end-books":
        show2(g.social ? "一起投票？" : "结束一起翻册？", g.social ? '<p>每人可以选两页，也可以跳过。结束后仍能翻看画册。</p><div class="actions">' + act("finish-books", "不投票，直接结束") + act("begin-vote", "开始投票", "", "primary") + "</div>" : "<p>每人仍可以自己翻看，开下一局后才会收起。</p>" + act("finish-books", "结束翻册", "", "primary"));
        break;
      case "begin-vote":
        dismiss2();
        void send2("open-vote");
        break;
      case "finish-books":
        dismiss2();
        void send2("end-books");
        break;
      case "send-reply":
        if (g.social?.reply) show2("交稿表情", replyBar(g.social.reply, g.social.cheers), "reply");
        break;
      case "reply-page":
        if (g.social?.reply) {
          if (sheet3.open) dismiss2();
          void send2("reply-page", { turn: g.social.reply.turn, mark: i });
        }
        break;
      default:
        return false;
    }
    return true;
  }
  return { sync, handle: handle2, get choices() {
    return choices;
  } };
}

// source/party/table.mjs
import { target, sumRow } from "./match.mjs";
import { ROLE_DEFS, getRoleCounts } from "./match.mjs";
var intent = (key, label, enabled = true, extra = "", style = "primary") => act(key, label, extra + " data-write " + (enabled ? "" : "disabled"), style);
var name = (g, i) => esc(g.players[i]?.name ?? "玩家");
var at = (g, id) => g.players.findIndex((p) => p.id === id);
var names = (g, ids) => ids.map((id) => name(g, at(g, id))).join("、");
var score = (amount) => `<span class="cost">${horn}${amount}</span>`;
var disabled = "disabled";
var description = {
  bull: ["每人十张牌，一起暗选，牛头最少的人赢。", "数字从小到大结算。你的牌会接在比它小、又最接近它的排尾。比所有排尾都小，就自己挑一排收走。", "接成第六张时，收走前五张，只留下自己的牌。牌上牛头旁的数字就是罚分。十轮后同分比谁收的牌少，再相同并列。", "例如排尾是 8、26、41、60，打 45 就接在 41 后面。别人先落的牌可能改变位置。"],
  "sketch-relay": ["你画一句，我猜一句，看看最后传成了什么。", "每人同时传一本。看到文字就画，看到画就用一句话形容。比如把企鹅猜成鸭子，下一棒就会画鸭子。字数只作参考，最多写 24 个字。", "画里别写答案。交稿后可以送表情。偶数人每人传一棒，奇数人少一棒。", "跟着房主翻册或自己看。每人给「神还原」「最离谱」各投一页，可跳过。不能投自己的作品。只图好玩，不分输赢。"],
  avalon: ["正方要完成三次任务并保护梅林，反方要破坏三次任务，或在最后认出梅林。", "队长选人，自己默认赞成。其他人表决，超过半数反对才换下一位队长。连续被否决到只剩最后一位队长，队伍直接出发。", "入队的人私下投任务票。正方只能投成功，反方可选。通常一票失败就能破坏任务，七人以上第四次要两票。投完只显示失败票数。", "指认阶段只有刺客可以选择目标。其他人无法从计时器看出谁是刺客。"]
};
var timings = {
  bull: "每次 75 秒。超时自动打最小的牌，或收牛头最少的一排。",
  "sketch-relay": "画画和猜图默认各两分钟，房主可分别调。画画到点自动交，断线时交最后同步的画稿。猜图要自己交。翻册静置两分钟后投票，投票两分钟后自动揭晓。",
  avalon: "每步三分钟。超时从队长开始按座次组队。未投的组队票算反对，任务票算成功。指认超时正方赢。"
};
function howTo(type2, n, practice2) {
  const roles = type2 === "avalon" && n >= 5 ? getRoleCounts(n).map(({ role, count }) => `<li><b>${ROLE_DEFS[role].name} × ${count}</b>　${ROLE_DEFS[role].side === "evil" ? "反方" : "正方"}。${ROLE_DEFS[role].text}</li>`).join("") : "";
  return description[type2].map((t) => `<p>${t}</p>`).join("") + (practice2 ? `<p>${type2 === "sketch-relay" ? "本机练习时轮流拿手机，看到自己的号码再翻开。" : "电脑自动行动，轮到你时会等你。"}进度保存在这台设备的浏览器，不计正式战绩。</p>` : `<p>${timings[type2]}</p>`) + (roles ? `<h3>本局身份</h3><ul>${roles}</ul>` : "");
}
function seatStatus(p, hostId) {
  return (p.id === hostId ? "房主 " : "") + (p.connected ? "" : "暂离");
}
function waiting(v, title) {
  const self = v.players.find((p) => p.id === v.selfId), host = v.hostId === v.selfId;
  const ready = v.players.filter((p) => p.ready).length, n = v.players.length, all = n >= v.minPlayers && ready === n;
  const note = n < v.minPlayers ? "还差 " + (v.minPlayers - n) + " 人" : all ? host ? "大家都准备好了" : "等房主开局" : ready + " / " + n + " 已准备";
  return `<section class="lounge">
  <div class="banner">${motif(v.gameType)}<h1>${title}</h1><p>${description[v.gameType][0]}</p></div>
  <div class="guestbook"><div class="caption ${v.gameType === "sketch-relay" ? "relay-caption" : ""}"><b>房间 ${esc(v.roomCode)}</b>${v.gameType !== "sketch-relay" ? "" : host ? act("packs", v.relayPacks?.length > 1 ? "混抽 " + v.relayPacks.length + " 包" : v.relayPacks?.[0] && v.relayPacks[0] !== "relay-base" ? "自选题包" : "选题包", 'aria-label="选择题包"', "relay-pick") : '<span class="pack-kind">' + (v.relayMode === "mixed" ? "混合题包" : v.relayMode === "custom" ? "自选题包" : "公共题库") + "</span>"}${durationButton(v, host)}<span class="seat-total">${n} / ${v.maxPlayers} 人 · 旁观 ${v.spectators.length}</span></div>
  <ol>${v.players.map((p, i) => `<li class="${p.ready ? "ready" : ""}">${v.gameType === "avalon" ? shield(i) : `<b class="seat-token">${i + 1}</b>`}<span>${esc(p.name)}${p.id === v.selfId ? "（我）" : ""}<small>${seatStatus(p, v.hostId)}</small></span><strong>${p.ready ? "✓ 就绪" : "未准备"}</strong></li>`).join("")}
  ${n < v.minPlayers ? act("invite", "＋ 邀请入座", "", "open-seat") : ""}</ol></div>
  <div class="start-actions"><div>${self ? note : "正在观战 · " + note}</div><div class="actions">
    ${act("help", "玩法")}
    ${self ? host && self.ready && all ? intent("start", "开始游戏") : intent("ready", self.ready ? "取消准备" : "准备好了", true, "", self.ready ? "" : "primary") : intent("join-seat", "加入对局", n < v.maxPlayers)}
    ${host && !all ? act("invite", "复制邀请") : self && !host ? intent("observe", "旁观", true, "", "") : ""}</div></div>
  </section>`;
}
function roster(v) {
  const g = v.game;
  if (!g || g.type === "avalon" || g.stage === "show" || g.stage === "vote" || g.stage === "result") return "";
  const reply = g.social && !v.practice && !g.locked[g.seat] && v.phase === "playing" ? shortcut(g.social) : "";
  return `<div class="seat-strip" aria-label="席位">${g.players.map((p, i) => `<span class="ticket ${i === g.seat ? "mine" : ""} ${i === g.collecting ? "holding" : ""}">
    <b>${i === g.seat ? "我" : esc(p.name)}</b>${g.scores ? score(g.scores[i]) : ""}
    <i aria-label="${g.locked[i] ? "已交" : "未交"}">${g.locked[i] ? "✓" : "·"}</i></span>`).join("")}</div>${reply}`;
}
function bullBoard(g, picked, rowChoice) {
  const me = g.seat >= 0, can = me && g.stage === "choose" && !g.chosen;
  const choose = me && g.collecting === g.seat, tip = can && picked ? target(g.board, picked) : null;
  const bill = g.board.map(sumRow);
  const msg = !me ? "观战中" : g.stage === "collect" ? choose ? "你的 " + g.low + " 太小，选一排收走" : name(g, g.collecting) + " 的 " + g.low + " 太小，正在选排" : g.chosen ? `已暗扣 ${g.chosen}，等其他人出牌` : !picked ? "选一张牌，尽量别接第六张" : tip === null ? "比所有排尾小，可能要收一排" : g.board[tip].length === 5 ? "可能收第 " + (tip + 1) + " 排，吃 " + bill[tip] + " 个牛头" : "预计接在 " + g.board[tip].at(-1) + " 后面";
  const latest = g.placed.at(-1);
  return `<section class="ranch">
    <div class="range">${g.board.map((cards, r) => {
    const active = choose ? rowChoice === r : tip === r;
    return `<button class="fence ${active ? "aim" : ""} ${cards.length === 5 ? "full" : ""}" type="button" data-act="pick-row" data-index="${r}" ${choose ? 'aria-pressed="' + active + '"' : disabled}
        aria-label="第 ${r + 1} 排，${cards.join("、")}，合计 ${bill[r]} 个牛头">
        <span class="post">${r + 1}</span>${Array.from({ length: 5 }, (_, j) => `<span class="slot ${latest?.n === cards[j] && cards[j] ? "new-number" : ""}">${cards[j] ? numberCard(cards[j]) : active && j === cards.length ? "＋" : ""}</span>`).join("")}
        ${score(bill[r])}</button>`;
  }).join("")}</div>
    <div class="move"><strong>${msg}</strong>
    ${can ? intent("commit-number", picked ? "暗扣 " + picked : "暗扣", !!picked) : choose ? intent("take-row", rowChoice !== null ? "收第 " + (rowChoice + 1) + " 排" : "收牌", rowChoice !== null) : ""}
    ${g.placed.length || g.queue.length ? act("last", "落牌顺序") : '<span class="hint">牛头少赢</span>'}</div>
    ${me ? `<div class="hand" aria-label="手牌">${[...g.hand, ...g.chosen ? [g.chosen] : []].sort((a, b) => a - b).map((n) => act("pick-number", numberCard(n), `data-index="${n}" aria-pressed="${can && picked === n}" ${can ? "" : disabled}`, g.chosen === n ? "fixed-card" : "")).join("")}</div>` : ""}
  </section>`;
}
var logBull = (g) => `<ol class="turns">${g.placed.map((e) => `<li><b>${name(g, e.seat)} · ${e.n}</b>${e.points ? "收走第 " + (e.row + 1) + " 排，＋" + e.points + " 牛头" : "接在第 " + (e.row + 1) + " 排"}</li>`).join("")}${g.queue.map((e) => `<li><b>${name(g, e.seat)} · ${e.n}</b>等待落牌</li>`).join("")}</ol>`;
function missionLog(g) {
  if (!g.history.length) return "<p>还没有表决记录。</p>";
  return [...g.history].reverse().map((h) => `<article><h3>第 ${h.quest} 次 · ${h.type === "mission" ? "任务" : "组队"}${h.result === "success" ? "成功" : "失败"}</h3>
  <p>队长　${name(g, at(g, h.leader))}<br>队员　${names(g, h.team)}</p>
  ${h.type === "mission" ? `<b>失败票 ${h.fails} 张</b>` : h.forced ? "直接出发" : [true, false].map((yes) => `<p>${yes ? "赞成" : "反对"}　${names(g, h.voteDetails.filter((d) => d.approved === yes).map((x) => x.playerId)) || "无"}</p>`).join("")}</article>`).join("");
}
function identity(g) {
  const { role, clue } = g.private, info = ROLE_DEFS[role], title = { merlinCandidates: "梅林和莫甘娜", evilCompanions: "你的同伴", evilPlayers: "你看到的反方" }[clue.kind];
  return `<div class="identity">${shield(g.seat)}<h2>${info.name} · ${info.side === "evil" ? "反方" : "正方"}</h2><p>${info.text}</p>
    ${title ? `<strong>${title}</strong><p>${names(g, clue.playerIds) || "无"}</p>` : ""}${act("close", "我记住了", "", "primary")}</div>`;
}
function roundTable(g, chosen) {
  const { size } = g.needs[g.quest], team = g.stage === "team", pick = g.stage === "identify", able = g.canSubmit;
  const choosing = able && (team || pick), active = choosing ? chosen : g.team;
  const outcomes = g.history.filter((x) => x.type === "mission");
  const counts = g.history.filter((x) => x.type === "vote").at(-1);
  const who = name(g, g.leader);
  const prompt = team ? (able ? "你是队长，选 " + size + " 人" : "等 " + who + " 选 " + size + " 名队员") + (g.forced ? " · 直接出发" : "") : pick ? able ? "请指认梅林" : "正方三胜，等刺客指认梅林" : g.stage === "vote" ? able ? "同意这支队伍出发吗？" : "等 " + g.left + " 人表决" : able ? "你是队员，请投任务票" : "等队员投完任务票";
  const secondary = team ? `连续否决 ${g.rejected}/${g.players.length - 1}` : g.stage === "mission" ? counts?.forced ? "直接出发" : `${counts.approvals} 赞成 · ${counts.rejections} 反对` : pick ? "最后的机会" : "队长默认赞成";
  return `<section class="council">
  <div class="quests">${g.needs.map(({ size: size2, fails }, i) => `<div class="quest ${i === g.quest && !outcomes[i] ? "current" : ""} ${outcomes[i]?.result ?? ""}"><small>第${i + 1}次</small><b>${outcomes[i] ? outcomes[i].result === "success" ? "✓ 成功" : "✕ 失败" : size2 + "人" + (fails === 2 ? " · 双败" : "")}</b></div>`).join("")}</div>
  <div class="proposal"><strong>${prompt}</strong><span>${secondary}</span></div>
  <div class="round-seats seats-${g.players.length}">${g.players.map((p, i) => {
    const included = active.includes(p.id), owner = g.leader === i;
    return act(
      "seat",
      `${shield(i)}<span class="who">${i === g.seat ? "我" : esc(p.name)}</span><small>${owner ? crown : ""}${i + 1} 号${included ? " ✓" : ""}</small>`,
      `aria-pressed="${included}" data-index="${i}" aria-label="${i + 1}号 ${esc(p.name)}${owner ? " 队长" : ""}${included ? " 已选" : ""}" ${!choosing || pick && g.seat === i ? "disabled" : ""}`,
      i === g.seat ? "mine" : ""
    );
  }).join("")}</div>
  <div class="actions council-actions">${g.private ? act("identity", "看身份") : ""}
    ${!able ? "" : team ? intent("nominate", (g.forced ? "出发" : "提名") + " " + chosen.length + "/" + size, chosen.length === size) : pick ? intent("identify", "确认指认", chosen.length === 1) : g.stage === "vote" ? intent("oppose", "反对", true, "", "danger") + intent("approve", "赞成") : (ROLE_DEFS[g.private.role].side === "evil" ? intent("fail", "失败", true, "", "danger") : "") + intent("succeed", "成功")}
    ${act("log", "记录")}</div></section>`;
}
function results(v) {
  const g = v.game, r = g.result;
  let list = "", title = r.reason;
  if (g.type === "bull") {
    const sorted = [...r.scores].sort((a, b) => a.score - b.score || a.taken - b.taken);
    title = names(g, r.winnerIds) + (r.tie ? " 并列获胜" : " 获胜");
    list = sorted.map((p) => `<li><b>${name(g, at(g, p.id))}</b><span>收 ${p.taken} 张</span>${score(p.score)}</li>`).join("");
  }
  if (g.type === "avalon") {
    list = g.identities.map((p, i) => `<li>${shield(i)}<b>${name(g, i)}</b><span class="${ROLE_DEFS[p.role].side}">${ROLE_DEFS[p.role].name}${p.id === g.target ? " ← 指认" : ""}</span></li>`).join("");
  }
  const more = g.type === "bull" ? act("last", "最后一轮") : g.type === "avalon" ? act("log", "任务记录") : act("review", "看画册");
  const prizes = laurels(g);
  return `<section class="end-board ${prizes ? "award-board" : ""}"><h2>${prizes ? "全场票选" : title}</h2>${prizes || (list ? "<ol>" + list + "</ol>" : "<p>画册会保留到下一局开始。</p>")}
    <div class="actions">${more}${v.practice || v.hostId === v.selfId ? intent("rematch", "再来一局") : act("members", "等房主开局")}${act("exit", "返回大厅")}</div></section>`;
}

// source/party/sketchbook.mjs
import { brush, paint as paint2, startStroke, point, undo, hasPaint, COLORS } from "./ink.mjs";

// source/party/checkpoints.mjs
import { usableSketch, editInk, packSketch } from "./ink.mjs";
function checkpoints(g, canvas, { load, stash, saveInk, send: send2, listen }) {
  const server = g.draft;
  let saved = load(), local;
  try {
    local = saved?.startsWith("{") ? JSON.parse(saved) : { raw: saved, serial: 0 };
  } catch {
  }
  const valid = Number.isSafeInteger(local?.serial) && local.serial >= 0 && (local.raw === "" || usableSketch(local.raw));
  const useLocal = valid && local.serial >= (server?.serial || 0);
  const start = useLocal ? local.raw : editInk(server?.ink || "");
  let serial = Math.max(server?.serial || 0, valid ? local.serial : 0);
  let raw = start, dirty = !!saveInk && useLocal && (local.serial > 0 || !!start), timer, disposed = false, closed = false;
  let sent = server?.ink || "", cached = null, due = 0, rush = false, inFlight = 0;
  const output = () => cached ?? (cached = packSketch(raw, canvas));
  function later(ms = 0) {
    if (!saveInk || disposed || closed || !dirty || timer) return;
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, Math.max(ms, due - performance.now()));
  }
  function flush(force = false, keepalive = false) {
    if (disposed || !saveInk || !dirty || !navigator.onLine) return;
    const ink = output();
    if (!force && !inFlight && ink === sent) {
      dirty = false;
      return;
    }
    clearTimeout(timer);
    timer = null;
    const own = ++serial;
    stash(JSON.stringify({ serial, raw }));
    dirty = false;
    due = performance.now() + (rush ? 1300 : 6500);
    inFlight++;
    void saveInk({ ink, serial: own, forSeat: g.players[g.seat].id }, keepalive).then(() => {
      if (own === serial) sent = ink;
    }).catch((e) => {
      if (own === serial && !disposed && !closed) {
        dirty = true;
        due = performance.now() + Math.max(1100, (e.retryAfter || 0) * 1e3);
        later();
      }
    }).finally(() => {
      inFlight--;
    });
  }
  function change(value, commit = false) {
    if (closed || disposed) return;
    if (value !== raw) {
      raw = value;
      cached = null;
      dirty = true;
      if (!value) {
        due = 0;
        flush(true);
      } else later(550);
    }
    if (commit) stash(JSON.stringify({ serial, raw }));
  }
  const background = () => {
    if (disposed || closed) return;
    stash(JSON.stringify({ serial, raw }));
    if (dirty) flush(true, true);
  };
  listen(window, "pagehide", background);
  listen(document, "visibilitychange", () => {
    if (document.hidden) background();
    else later();
  });
  listen(window, "online", () => {
    if (dirty) flush(true);
  });
  if (dirty) later(600);
  return {
    start,
    change,
    get closed() {
      return closed;
    },
    tick(state) {
      if (!saveInk || closed || disposed || !state.visible || state.paused) return;
      if (!rush && state.remainingMs <= 3800) {
        rush = true;
        if (dirty) flush(true);
      }
      if (state.expired) {
        closed = true;
        clearTimeout(timer);
        const ink = output();
        if (dirty || inFlight) {
          dirty = true;
          flush(true, true);
        }
        if (ink) void send2({ page: ink }, true);
      }
    },
    submit() {
      if (closed) return;
      const ink = output();
      if (ink) void send2({ page: ink });
    },
    destroy() {
      disposed = true;
      clearTimeout(timer);
    }
  };
}

// source/party/sketchbook.mjs
import { legalGuess } from "./match.mjs";
var names2 = [
  "墨黑",
  "朱红",
  "橙色",
  "柠黄",
  "松绿",
  "海蓝",
  "紫色",
  "橡皮",
  "白色",
  "浅灰",
  "深灰",
  "深棕",
  "棕色",
  "深肤色",
  "小麦色",
  "浅肤色",
  "浅粉",
  "玫粉",
  "酒红",
  "浅黄",
  "草绿",
  "深蓝",
  "天蓝",
  "薄荷绿",
  "浅紫"
];
var order = [18, 1, 17, 16, 6, 24, 11, 12, 13, 14, 15, 19, 2, 3, 20, 4, 23, 22, 21, 5, 0, 10, 9, 8];
function colorSheet(show2, color) {
  const cells = order.map((i) => act(
    "pick-paint",
    '<i style="background:' + COLORS[i] + '"></i>',
    'aria-label="' + names2[i] + '" title="' + names2[i] + '" data-index="' + i + '" aria-pressed="' + (i === color) + '"'
  )).join("");
  show2("画笔颜色 · " + names2[color], '<div class="paint-box">' + cells + "</div>", "palette");
}
var sizes = ["细", "中", "粗", "特粗"];
var sheet = (id = "paper") => `<canvas id="${id}" width="1024" height="768" aria-label="${id === "paper" ? "在这里画画" : "上一幅画"}"></canvas>`;
function bookPage(g, at2, independent, choice, practice2) {
  const total = g.length + 1, book2 = Math.floor(at2 / total), i = at2 % total, entry = g.books[book2][i];
  const author = i === 0 ? "原题" : esc(g.players[entry.seat].name) + (i % 2 ? " 画的" : " 猜的");
  const browse = independent || g.status === "finished" || g.stage === "vote";
  return `<section class="gallery">
    <div class="book-label">${act("prev-book", "‹", 'aria-label="上一本"')}<b>第 ${book2 + 1} 本 / ${g.books.length}</b>${act("next-book", "›", 'aria-label="下一本"')}</div>
    <div class="page-frame"><strong>${author}</strong>
    ${entry.content === null ? "<em>这页没来得及交</em>" : entry.kind === "drawing" ? sheet("gallery-paper") : `<h2>${esc(entry.content)}</h2>`}</div>
    <nav class="leafs">${g.books[book2].map((e, j) => act("leaf", j === 0 ? "题" : j % 2 ? "画" : "猜", `aria-pressed="${i === j}" aria-label="第${j + 1}页" data-index="${book2 * total + j}"`)).join("")}</nav>
    ${bookTools(g, at2, choice, practice2)}
    <div class="actions">${act("prev-page", "上一页", at2 === 0 ? "disabled" : "")}${at2 + 1 === total * g.books.length ? browse ? act("first-page", "回到开头") : act("end-books", g.social ? "去投票" : "结束翻册", "", "primary") : act("next-page", i === total - 1 ? "下一本" : "翻到下一页", "", "primary")}${!browse && at2 + 1 < total * g.books.length ? act("end-books", g.social ? "投票" : "结束") : ""}</div>
    </section>`;
}
function renderSketch(g, practice2 = false) {
  const can = g.seat >= 0 && !g.locked[g.seat], draw = g.stage === "paint";
  if (g.seat < 0) return `<div class="center-note"><h2>第 ${g.page} 页 · ${draw ? "画画" : "猜图"}</h2><p>一起翻册时揭晓所有作品。</p></div>`;
  const previous = g.previous.content;
  const prompt = previous ?? "自由发挥";
  const paper = `<div class="paper-edge">${sheet()}</div>`;
  if (!can) return `<section class="posted"><h3>已交，等其他人完成</h3>${draw ? paper : `<h2>${esc(g.submitted.content)}</h2>`}<div class="reply-place">${replyBar(g.social?.reply, g.social?.cheers)}</div></section>`;
  const final = g.page === g.length;
  const how = final ? "写下你看到的，等大家一起翻册" : "描述这幅画，下一棒照着画";
  const hint = g.clueLength ? `<small>上一句 ${g.clueLength} 字 · 不用一样长</small>` : "";
  if (!draw) return `<section class="guess-page">
    ${previous ? paper : '<div class="missed">上一页留空了，自由发挥吧。</div>'}
    <form id="guess"><label for="guess-word">${previous ? how : final ? "给这本画册写个结尾" : "给下一位出个题"}${hint}</label>
      <input id="guess-word" autocomplete="off" autocapitalize="off" maxlength="48" enterkeyhint="done" placeholder="最多 24 个字">
      <button class="primary" type="submit" data-send disabled>交卷</button></form></section>`;
  return `<section class="drawing-page">
    <h3>画出 <b>${esc(prompt)}</b></h3><div class="sheet-space">${paper}</div>
    <div class="pencil-tools"><div class="colors" aria-label="笔色">${names2.slice(0, 8).map((v, i) => act("color", i === 7 ? "擦" : "", `title="${v}" aria-label="${v}" data-index="${i}" aria-pressed="${i === 0}"`, "swatch")).join("")}</div>
    <div class="sizes">${sizes.map((v, i) => act("width", "<i></i>", `aria-label="${v}笔" data-index="${i}" aria-pressed="${i === 1}"`)).join("")}${act("palette", "<span></span>", 'aria-label="更多颜色" aria-haspopup="dialog" title="更多颜色"', "color-wheel")}</div>
    ${practice2 ? "" : '<small class="ink-note" aria-live="polite"></small>'}
    <div class="paint-controls">${act("undo", "撤销")}${act("wipe", "清空")}${act("submit-ink", "交画", "data-send disabled", "primary")}</div></div></section>`;
}
function mountSketch(root2, g, { send: send2, stash, load, saveInk, action }) {
  const abort = new AbortController();
  const listen = (el, event, fn) => el?.addEventListener(event, fn, { signal: abort.signal });
  const destroyed = () => abort.abort();
  const canvas = root2.querySelector("#paper");
  if (g.seat < 0 || g.locked[g.seat] || g.stage === "guess") {
    if (canvas) paint2(canvas, g.stage === "paint" ? g.submitted?.content : g.previous?.content);
    const word = root2.querySelector("#guess-word");
    if (!word) return { destroy: destroyed };
    const btn2 = root2.querySelector("[data-send]");
    word.value = load() || "";
    let composing = false;
    const update2 = () => {
      stash(word.value);
      btn2.disabled = composing || !legalGuess(word.value.trim());
    };
    update2();
    listen(word, "compositionstart", () => {
      composing = true;
      update2();
    });
    listen(word, "compositionend", () => {
      composing = false;
      update2();
    });
    listen(word, "input", update2);
    listen(root2.querySelector("form"), "submit", (event) => {
      event.preventDefault();
      if (!composing && legalGuess(word.value.trim())) {
        word.blur();
        send2({ "page": word.value.trim() });
      }
    });
    return { destroy: destroyed };
  }
  const ctx = canvas.getContext("2d");
  const sync = checkpoints(g, canvas, { send: send2, stash, load, saveInk, listen });
  let ink = sync.start, color = 0, size = 1, pen = null, last = null;
  const note = root2.querySelector(".ink-note");
  const undoButton = root2.querySelector('[data-act="undo"]');
  const submit = root2.querySelector("[data-send]");
  function update() {
    undoButton.disabled = !ink;
    root2.querySelector('[data-act="wipe"]').disabled = !ink;
    submit.disabled = !hasPaint(ink);
    sync.change(ink, true);
  }
  paint2(canvas, ink);
  update();
  function sample(e, first) {
    const r = canvas.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(511, (e.clientX - r.left) * 512 / r.width)));
    const y = Math.round(Math.max(0, Math.min(383, (e.clientY - r.top) * 384 / r.height)));
    if (!first && (!last || last[0] === x && last[1] === y)) return;
    if (!first && Math.hypot(last[0] - x, last[1] - y) < 1.9 && e.type !== "pointerup") return;
    const p = point(x, y);
    const add = first ? startStroke(color, size) + p : p;
    ink += add;
    brush(ctx, x, y, color, size, first);
    sync.change(ink);
    last = [x, y];
  }
  function end() {
    if (pen === null) return;
    pen = null;
    last = null;
    update();
  }
  listen(canvas, "pointerdown", (e) => {
    if (sync.closed || e.button !== 0 || pen !== null || !e.isPrimary) return;
    e.preventDefault();
    pen = e.pointerId;
    canvas.setPointerCapture(pen);
    sample(e, true);
  });
  listen(canvas, "pointermove", (e) => {
    if (e.pointerId === pen) sample(e, false);
  });
  listen(canvas, "pointerup", (e) => {
    if (e.pointerId === pen) {
      sample(e, false);
      end();
    }
  });
  for (const event of ["lostpointercapture", "pointercancel"]) listen(canvas, event, (e) => {
    if (e.pointerId === pen) end();
  });
  listen(window, "resize", end);
  listen(window, "pagehide", end);
  listen(document, "visibilitychange", end);
  return {
    get color() {
      return color;
    },
    destroy() {
      end();
      sync.destroy();
      destroyed();
    },
    tick(state) {
      if (sync.closed) return;
      if (note) note.textContent = state.visible ? state.expired ? "时间到，正在收画" : "到点自动交画" : "不限时，画完请交画";
      if (state.expired) {
        end();
        for (const b of root2.querySelectorAll(".pencil-tools button")) b.disabled = true;
      }
      sync.tick(state);
    },
    apply(kind, i) {
      if (sync.closed) return;
      end();
      if (kind === "color" || kind === "width") {
        if (kind === "color") {
          color = i;
          const wheel = root2.querySelector(".color-wheel");
          wheel.classList.toggle("in-use", color > 7);
          wheel.style.setProperty("--picked", COLORS[color]);
          wheel.setAttribute("aria-label", color > 7 ? "更多颜色，当前为" + names2[color] : "更多颜色");
        } else size = i;
        for (const b of root2.querySelectorAll('[data-act="' + kind + '"]')) b.setAttribute("aria-pressed", String(Number(b.dataset.index) === i));
      } else if (kind === "undo" || kind === "wipe-now") {
        ink = kind === "undo" ? undo(ink) : "";
        paint2(canvas, ink);
        update();
      } else if (kind === "wipe") action("clear-confirm");
      else if (kind === "submit-ink" && !submit.disabled) sync.submit();
    }
  };
}

// source/party/page.mjs
import { paint as paint3 } from "./ink.mjs";

// source/party/picker.mjs
function createPackPicker({ sheet: sheet3, show: show2, dismiss: dismiss2, read, save, current }) {
  let load, choice, packs, issue = "", busy2 = false;
  const key = (v) => JSON.stringify(v?.relayPacks || ["relay-base"]);
  let original;
  function cancel() {
    load?.abort();
    load = null;
    choice = null;
    packs = null;
    issue = "";
  }
  function active() {
    const v = current();
    return sheet3.open && sheet3.dataset.kind === "packs" && v && v.gameType === "sketch-relay" && v.phase === "waiting" && v.selfId === v.hostId;
  }
  function summary() {
    if (!active() || !packs) return;
    const v = current(), minimum = Math.max(v.minPlayers, v.players.length);
    const total = packs.reduce((sum, p) => sum + (choice.has(p.id) ? p.publication.count : 0), 0);
    const hint = sheet3.querySelector(".pack-note");
    if (!hint) return;
    hint.textContent = issue ? issue : total < minimum ? `至少需要 ${minimum} 道不同的题，还差 ${minimum - total} 道。` : choice.size > 1 ? "各包轮流抽，遇到相同的题只算一道。" : "同桌再来一局，优先抽没出过的题。";
    const ok = sheet3.querySelector("[data-act=use-packs]");
    ok.disabled = busy2 || total < minimum;
    ok.textContent = busy2 ? "正在确认…" : choice.size > 1 ? `混抽 ${choice.size} 个题包` : "用这个题包";
    for (const button of sheet3.querySelectorAll("[data-pack]")) {
      const checked = choice.has(button.dataset.pack);
      button.setAttribute("aria-pressed", String(checked));
      button.disabled = busy2 || !checked && choice.size >= 4;
    }
  }
  function sync() {
    if (sheet3.dataset.kind !== "packs") return;
    if (!active() || !busy2 && key(current()) !== original) {
      dismiss2();
      return;
    }
    summary();
  }
  function group(label, list) {
    if (!list.length) return "";
    return `<section class="pack-group"><h3>${label}</h3>` + list.map((p) => act(
      "pack-choice",
      `<strong>${esc(p.publication.name)}</strong><span class="qty">${p.publication.count} 题</span>`,
      `data-pack="${esc(p.id)}" data-index="${packs.indexOf(p)}"`,
      "pack-choice"
    )).join("") + "</section>";
  }
  async function open() {
    cancel();
    busy2 = false;
    original = key(current());
    show2("选题包", '<p role="status">正在读取题包…</p>', "packs");
    if (!active()) {
      dismiss2();
      return;
    }
    const task = load = new AbortController();
    try {
      const directory = await read(task.signal);
      if (task !== load || !active()) return;
      packs = directory.packs.filter((p) => p.publication && p.publication.count > 0);
      choice = new Set(JSON.parse(original).filter((id) => packs.some((p) => p.id === id)));
      const privateGroup = group("我的私人题包", packs.filter((p) => p.visibility === "private"));
      const shared = packs.filter((p) => p.visibility === "shared");
      const split = privateGroup && shared.length > 3;
      const first = split ? shared.filter((p) => p.id === "relay-base") : shared;
      const more = split ? group("其他公共题包", shared.filter((p) => p.id !== "relay-base")) : "";
      show2("选题包", `<div class="pack-picker">
        <p>可选 1～4 包。更改后大家需要重新准备。</p>
        <div class="pack-list">${group("公共题库", first)}
        ${privateGroup || "<p>在大厅「词库」建好私人题包，发布后就能在这里选。</p>"}${more}</div>
        <div class="pack-actions"><p class="pack-note" role="status"></p>${act("use-packs", "用这个题包", "", "primary")}</div>
        </div>`, "packs");
      summary();
    } catch (e) {
      if (task === load && active()) show2("选题包", "<p>题包没读到，原来的选择已保留。</p>" + act("packs", "重新读取"), "packs");
    }
  }
  async function handle2(action, index) {
    if (action === "packs") return open();
    if (!active() || !packs || busy2) return;
    if (action === "pack-choice") {
      issue = "";
      const id = packs[index]?.id;
      if (!id) return;
      if (choice.has(id)) choice.delete(id);
      else if (choice.size < 4) choice.add(id);
      summary();
    } else if (action === "use-packs" && choice.size) {
      const ids = [...choice].sort();
      if (JSON.stringify(ids) === original) {
        dismiss2();
        return;
      }
      const task = load;
      issue = "";
      busy2 = true;
      summary();
      const ok = await save(ids);
      if (task !== load || !active()) return;
      busy2 = false;
      if (ok === true || key(current()) !== original) dismiss2();
      else {
        issue = ok || "没能确认更改，请刷新房间。";
        summary();
      }
    }
  }
  return { cancel, sync, handle: handle2 };
}

// source/party/practice.mjs
import { createMatch, perform, project, rules, gameProblem, prompts, remember } from "./match.mjs";
import { target as target2, sumRow as sumRow2 } from "./match.mjs";
import { ROLE_DEFS as ROLE_DEFS2 } from "./match.mjs";
import { entryStorageKey } from "../../entry-path.mjs";
var randomInt = (max) => Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * max);
var bots = ["我", "小满", "云朵", "秋白", "小北", "阿七", "南风", "小梨", "石头", "冬至"];
function computerMove(g) {
  const id = g.players[g.seat].id;
  if (g.type === "bull") {
    if (g.stage === "collect" && g.collecting === g.seat) {
      const costs = g.board.map(sumRow2);
      return { type: "take-row", row: costs.indexOf(Math.min(...costs)) };
    }
    if (g.stage !== "choose" || g.chosen) return;
    const risk = (n) => {
      const row2 = target2(g.board, n);
      if (row2 === null) return Math.min(...g.board.map(sumRow2)) + 1;
      const line = g.board[row2], gap = n - line.at(-1);
      return line.length === 5 ? sumRow2(line) : Math.min(4, gap / 8) * line.length / 3;
    };
    const options = g.hand.map((n) => [n, risk(n) + randomInt(14) / 10]).sort((a, b) => a[1] - b[1]);
    return { type: "commit-number", number: options[0][0] };
  }
  if (g.type !== "avalon" || !g.canSubmit) return;
  const { role, clue } = g.private, evil = ROLE_DEFS2[role].side === "evil";
  const avoid = new Set(clue.kind === "evilPlayers" ? clue.playerIds : []);
  const pals = new Set(clue.kind === "evilCompanions" ? clue.playerIds : []);
  const trust = (player) => {
    if (player === id) return 25;
    if (avoid.has(player)) return -20;
    if (pals.has(player)) return 4;
    return g.history.filter((h) => h.type === "mission" && h.team.includes(player)).reduce((n, h) => n + (h.result === "success" ? 1 : -2), 0);
  };
  if (g.stage === "team") {
    const candidates = g.players.map((p) => [p.id, trust(p.id) + randomInt(6)]).sort((a, b) => b[1] - a[1]);
    return { type: "nominate", team: candidates.slice(0, g.needs[g.quest].size).map((x) => x[0]) };
  }
  if (g.stage === "vote") {
    const agree = evil ? g.team.some((p) => p === id || pals.has(p)) : g.team.every((p) => trust(p) > -2) && randomInt(5) > 0;
    return { type: "team-vote", approve: agree || g.rejected >= 2 && randomInt(2) === 0 };
  }
  if (g.stage === "mission") {
    const together = g.team.filter((p) => p === id || pals.has(p));
    return { type: "quest-vote", fail: evil && together.indexOf(id) < g.needs[g.quest].fails };
  }
  if (g.stage === "identify") {
    const other = g.players.filter((p) => p.id !== id && !pals.has(p.id));
    return { type: "identify", target: other[randomInt(other.length)].id };
  }
}
function practiceTable(type2, ui2) {
  const relay = type2 === "sketch-relay", key = entryStorageKey("game-room.party." + type2 + ".practice.v1");
  const rule2 = rules[type2];
  let revision = 0, seen = [], lastWriter = null;
  let game, timer, seat = 0, dirty = false, conflict = false, covered = false, writeKey = null, stopped = false, busy2 = false;
  const accepts = (a) => a && a.v === 1 && typeof a.key === "string" && !gameProblem(type2, a.game) && (!relay || !a.game.data.issued);
  function render() {
    if (stopped) return;
    clearTimeout(timer);
    const self = game.players[seat], hide = covered && game.stage !== "show" && game.status !== "finished";
    const v = {
      gameType: type2,
      roomId: game.matchId,
      matchId: game.matchId,
      phase: game.status,
      revision,
      players: game.players,
      selfId: self.id,
      selfRole: "player",
      hostId: game.players[0].id,
      game: hide ? null : project(game, self.id),
      passTo: hide ? self.name : null,
      passReply: hide && lastWriter ? lastWriter : null,
      practice: true,
      local: conflict ? "另一页已保存" : dirty ? "本页有效" : "本机已存",
      conflict
    };
    ui2.applyView(v, { pending: busy2, connection: "online", canAct: !conflict && !busy2 });
    if (!relay && !conflict && !busy2 && game.status !== "finished" && !document.hidden) {
      const mine = v.game;
      if (type2 === "bull" && (mine.stage === "choose" && !mine.chosen || mine.collecting === seat) || type2 === "avalon" && mine.canSubmit) return;
      timer = setTimeout(botStep, type2 === "bull" ? 280 : 650);
    }
  }
  function botStep() {
    if (stopped || busy2 || document.hidden || conflict || game.status === "finished") return;
    for (let i = 1; i < game.players.length; i++) {
      const move = computerMove(project(game, game.players[i].id));
      if (move) {
        void commit(i, move).catch((e) => ui2.feedback(e.message));
        return;
      }
    }
  }
  function position() {
    seat = relay ? Math.max(0, game.data.seats.findIndex((id) => !project(game, id).locked[game.data.seats.indexOf(id)])) : 0;
    covered = relay;
  }
  function replace(next) {
    const nextSeen = relay && next.matchId !== game?.matchId ? remember(seen, next.data.chains.map((c) => c[0][1]), prompts.length) : seen;
    const entry = { v: 1, game: next, key: crypto.randomUUID(), ...relay ? { seen: nextSeen } : {} };
    try {
      const old = localStorage.getItem(key);
      let prior;
      try {
        prior = JSON.parse(old);
      } catch {
        prior = null;
      }
      if ((prior?.key ?? null) !== writeKey) {
        conflict = true;
        return;
      }
      localStorage.setItem(key, JSON.stringify(entry));
      writeKey = entry.key;
      dirty = false;
    } catch {
      dirty = true;
    }
    game = next;
    seen = nextSeen;
    revision++;
    position();
  }
  function newGame(n) {
    const size = Number.isInteger(n) && n >= rule2.min && n <= rule2.max ? n : Math.max(rule2.min, 4);
    return createMatch(
      type2,
      Array.from({ length: size }, (_, i) => ({ id: "practice-" + i, name: relay ? i + 1 + " 号玩家" : bots[i] })),
      { matchId: crypto.randomUUID(), randomInt, practiceSeen: seen }
    );
  }
  const lock = async (fn) => navigator.locks?.request ? navigator.locks.request(key, fn) : fn();
  async function commit(i, a) {
    if (conflict || busy2 || stopped) return;
    busy2 = true;
    clearTimeout(timer);
    try {
      if (i === seat) render();
      await lock(() => {
        if (stopped || conflict) return;
        if (a.type === "restart") {
          lastWriter = null;
          replace(newGame(a.count ?? game.players.length));
          return;
        }
        const result = perform(game, game.players[i].id, { ...a, matchId: game.matchId, step: game.round }, { hostId: game.players[0].id });
        if (!result.ok) throw Error(result.error);
        const previous = game;
        replace(result.state);
        lastWriter = null;
        if (relay && a.type === "send-page" && !conflict && game.stage !== "show") {
          const social = project(game, game.players[i].id).social;
          if (social?.reply) lastWriter = { seat: i, reply: social.reply, cheers: social.cheers };
        }
        if (!conflict && game.round !== previous.round) ui2.audio.play(game.result ? "win" : type2 === "bull" ? "placement" : "flip");
      });
    } finally {
      busy2 = false;
      render();
    }
  }
  async function load() {
    await lock(() => {
      let saved;
      try {
        saved = JSON.parse(localStorage.getItem(key));
      } catch {
        dirty = true;
      }
      writeKey = saved?.key ?? null;
      conflict = false;
      lastWriter = null;
      if (accepts(saved)) {
        game = saved.game;
        if (relay) {
          const history = Array.isArray(saved.seen) ? saved.seen.slice(-prompts.length).filter((q) => prompts.includes(q)) : [];
          seen = remember([...new Set(history)], game.data.chains.map((c) => c[0][1]), prompts.length);
        }
        revision++;
        dirty = false;
        position();
      } else replace(newGame());
      render();
    });
  }
  function storage(e) {
    if (e.key !== key || stopped || !game) return;
    try {
      if (JSON.parse(localStorage.getItem(key))?.key === writeKey) return;
    } catch {
    }
    clearTimeout(timer);
    conflict = true;
    covered = relay;
    render();
  }
  function visibility() {
    if (!game) return;
    lastWriter = null;
    if (document.hidden) {
      clearTimeout(timer);
      if (relay) {
        covered = true;
        render();
      }
    } else render();
  }
  window.addEventListener("storage", storage);
  document.addEventListener("visibilitychange", visibility);
  return {
    start: load,
    refresh: load,
    recover: load,
    act(type3, fields) {
      if (type3 === "uncover") {
        covered = false;
        lastWriter = null;
        render();
        return;
      }
      if (type3 === "reply-page" && covered && lastWriter) return commit(lastWriter.seat, { type: type3, ...fields });
      return commit(seat, { type: type3, ...fields });
    },
    leave() {
      stopped = true;
      clearTimeout(timer);
      location.replace("./");
    },
    destroy() {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", visibility);
    }
  };
}

// source/party/page.mjs
import { roomChatMarkup, mountRoomChat } from "../../room-chat.mjs";
import { createGameAudio } from "../../game-audio.mjs";
import { mountGameAppearancePicker } from "../../platform/game-appearance.mjs";
import { mountGameViewport, roomViewportFrame } from "../../platform/room-viewport.mjs";
import { createRoomClock } from "../../platform/room-clock.mjs";
import { mountRoomAudioControls } from "../../platform/room-audio-controls.mjs";
import { mountRoomSettings } from "../../platform/room-settings.mjs";
import { createCardRoomController } from "../../platform/card-room-controller.mjs";
import { entryBase, entryStorageKey as entryStorageKey2 } from "../../entry-path.mjs";
import { roomHref } from "../../game-routing.mjs";
import { withRoomVoice } from "../../platform/room-voice-session.mjs";
import { RoomClient as BaseClient, api, forgetMembership, onlyPeerReadinessChanged } from "../../room-client.mjs";
import { accountState, accountGeneration, onAccountChange, loadAccount, watchAccountLifecycle, loginHref, reauthenticationHref, logoutAccount } from "../../account-client.mjs";
var type = document.body.dataset.play;
var practice = document.body.dataset.mode === "practice";
var rule = rules2[type];
var code = new URLSearchParams(location.search).get("code") || "";
var $ = (id) => document.getElementById(id);
var root = $("play");
var audio = createGameAudio();
var launch = `<button id="chat-toggle" class="chat-toggle room-toolbar-action" aria-controls="room-chat" aria-expanded="false" hidden>聊天<span id="chat-unread" class="chat-unread" hidden></span></button>`;
root.innerHTML = `<header id="bar" class="room-header room-toolbar" data-chat-notice-anchor>
  <button class="mark" data-act="members" title="成员和房间" aria-label="成员和房间">${motif(type)}<span>${rule.title}</span><b id="code"></b><i id="state-dot"></i></button>
  <div id="moment"><div id="stage-label"></div><span id="time" role="timer" hidden></span></div>
  <div class="room-toolbar-actions">${practice ? "" : launch}
    <button type="button" class="room-toolbar-action" id="settings">设置</button>
    <button type="button" class="room-toolbar-action room-toolbar-exit" data-act="exit" aria-label="${practice ? "退出练习" : "退出房间"}">×</button>
  </div></header>
  <div class="world" aria-hidden="true">${type === "avalon" ? skyline : type === "bull" ? hills : ""}</div>
  <div id="status" role="status" hidden></div>
  <div id="strip"></div><main id="scene" data-chat-dismiss-notices><div class="center-note">正在打开${rule.title}…</div></main>
  <dialog id="options"><div class="dialog-heading"><h2>设置</h2><button id="close-options" class="close-button" aria-label="关闭设置">×</button></div><div class="game-settings-body">
    <section><h3>${rule.title}</h3><div class="game-settings-controls">${act("help", "玩法说明")}<button id="sound-toggle">点按启声</button>
    <label>音量 <input type="range" id="sound-volume" min="0" max="100"></label></div></section>
    <section><h3>${practice ? "本机练习" : "房间"}</h3>
    ${practice ? `<p>${type === "sketch-relay" ? "同一台设备轮流画和猜。" : "自己一席，其他席位由电脑陪练。"} 只在此浏览器保存，不计战绩。</p>
      <div class="game-settings-controls"><label>人数 <select id="count">${Array.from({ length: rule.max - rule.min + 1 }, (_, i) => `<option value="${rule.min + i}">${rule.min + i} 人</option>`).join("")}</select></label>${act("restart", "重新开局")}${act("exit", "返回大厅")}</div>` : `<p id="room-note"></p><div class="game-settings-controls">
      ${act("members", "查看成员")}${act("invite", "复制邀请")}${act("refresh", "重新同步")}${act("pause", "申请暂停", 'id="pause" hidden')}
      ${act("exit", "退出房间")}${act("agora", "返回 Agora")}${act("logout", "退出棋牌登录")}</div><p id="chat-legacy-note" hidden></p>`}
    </section>
  </div></dialog>
  <dialog id="sheet"><div class="sheet-bar"><h2 id="sheet-title"></h2>${act("close", "×", 'aria-label="关闭"')}</div><div id="contents"></div></dialog>
  <div id="message" role="status" hidden></div>
  ${practice ? "" : roomChatMarkup()}`;
var scene = $("scene");
var sheet2 = $("sheet");
var controls = mountRoomAudioControls({ audio, document });
var settings = mountRoomSettings({ document, buttonId: "settings", dialogId: "options", closeButtonId: "close-options" });
var removeAppearance = mountGameAppearancePicker(document, $("options"), { scope: type });
var viewport = mountGameViewport({ coherent: true, window, document, recoveryDelays: [80, 250], sync() {
  const frame = roomViewportFrame(window, document);
  root.style.setProperty("--play-h", frame.height + "px");
  root.style.setProperty("--play-y", frame.top + "px");
  if (frame.resetScroll && (scrollX || scrollY)) scrollTo(0, 0);
} });
var controller;
var view;
var connection;
var stageKey = "";
var boardKey = "";
var selected = null;
var row = null;
var seats = [];
var book = null;
var sketch = null;
var messageTimer;
var oldClock;
var busy = false;
var locked = false;
var expired = false;
var destination = "lobby";
var clock = createRoomClock({ onRender(state) {
  $("time").hidden = !state.visible;
  $("time").textContent = state.time || "";
  $("time").title = state.label || "";
  expired = Boolean(state.expired);
  if (view && view === oldClock) sketch?.tick?.(state);
}, onExpire() {
  setTimeout(() => {
    if (expired) controller?.refresh();
  }, 450);
} });
function feedback(message, reaction = false) {
  $("message").classList.toggle("reaction", reaction);
  clearTimeout(messageTimer);
  $("message").hidden = false;
  $("message").textContent = message;
  messageTimer = setTimeout(() => $("message").hidden = true, 2800);
}
var picker = createPackPicker({
  sheet: sheet2,
  show,
  dismiss,
  current: () => view,
  read: (signal) => api("/api/relay/wordbanks?limit=100", { signal }),
  save: (relayPacks) => send("configure", { relayPacks })
});
var votes = manageVotes({ keyFor: (v) => entryStorageKey2(["relay-votes", v.roomId, v.matchId, v.selfId].join(".")), show, dismiss, draw: drawStage, send, feedback, sheet: sheet2 });
function dismiss() {
  picker.cancel();
  if (sheet2.open) sheet2.close();
  if ($("options").open) settings.close();
  $("contents").replaceChildren();
  sheet2.dataset.kind = "";
}
function show(title, html, kind = "info") {
  if ($("options").open) settings.close();
  sheet2.dataset.kind = kind;
  $("sheet-title").textContent = title;
  $("contents").innerHTML = html;
  if (!sheet2.open) sheet2.showModal();
  $("contents").scrollTop = 0;
}
function memberList() {
  if (!view) return "";
  const host = view.hostId === view.selfId;
  return `<ul class="members">${[...view.players, ...view.spectators || []].map((p, i) => `<li><b>${i + 1} · ${esc(p.name)}${view.selfId === p.id ? "（我）" : ""}</b>
    <span>${p.id === view.hostId && !practice ? "房主 " : ""}${i >= view.players.length ? "旁观" : practice ? "" : p.connected ? "在线" : "暂离"}</span>
    ${!practice && host && p.id !== view.selfId && i < view.players.length ? act("handover", "转交", `data-index="${i}"`) : ""}</li>`).join("")}</ul>
    <div class="actions">${act("help", "玩法")}${practice ? "" : act("invite", "复制邀请") + (view.hostCanTakeOver ? act("takeover", "接任房主") : "")}</div>`;
}
function drawBook(g, at2, free) {
  const entry = g.books[Math.floor(at2 / (g.length + 1))][at2 % (g.length + 1)];
  scene.innerHTML = bookPage(g, at2, free, votes.choices, practice);
  if (book !== null) {
    const bar = scene.querySelector(".gallery .actions");
    bar.insertAdjacentHTML("beforeend", act("follow", g.status === "finished" ? "结算" : g.stage === "vote" ? "投票" : "跟随"));
  }
  if ($("gallery-paper")) paint3($("gallery-paper"), entry.content);
}
function draftKey(v) {
  return entryStorageKey2(["party-v1", v.roomId, v.matchId, v.selfId, v.game.step].join("."));
}
function forgetDraft(v) {
  if (!v?.game || v.game.type !== "sketch-relay") return;
  try {
    sessionStorage.removeItem(draftKey(v));
  } catch {
  }
}
function drawWaiting(v, previous) {
  const html = waiting(v, rule.title);
  if (onlyPeerReadinessChanged(previous, v) && scene.querySelector("[data-act=ready]")) {
    const next = document.createElement("template");
    next.innerHTML = html;
    if (next.content.querySelector("[data-act=ready]")) {
      const list = scene.querySelector(".guestbook ol");
      const top = list.scrollTop;
      list.replaceChildren(...next.content.querySelector(".guestbook ol").childNodes);
      list.scrollTop = top;
      const note = ".start-actions > div:first-child";
      scene.querySelector(note).textContent = next.content.querySelector(note).textContent;
      return;
    }
  }
  scene.innerHTML = html;
}
function drawStage(force = false, previous = null) {
  const v = view, g = v?.game;
  if (!v) return;
  const relay = g?.type === "sketch-relay";
  const composing = relay && ["paint", "guess"].includes(g.stage) && v.phase === "playing";
  const fixedBoard = composing ? String(g.locked[g.seat]) : relay && g.stage === "show" ? "album" : v.revision;
  const signature = [stageKey, v.phase, fixedBoard, g?.at, book, v.passTo, v.conflict, v.hostId === v.selfId].join("/");
  if (force || signature !== boardKey) {
    boardKey = signature;
    sketch?.destroy();
    sketch = null;
    scene.dataset.stage = v.phase === "playing" ? g?.stage || "pass" : v.phase;
    if (v.passTo) scene.innerHTML = `<section class="center-note"><h3>请把设备交给</h3><h1>${esc(v.passTo)}</h1>${act("uncover", "我已接手，翻开", "", "primary")}${v.passReply ? replyBar(v.passReply.reply, v.passReply.cheers) : ""}</section>`;
    else if (v.phase === "waiting") drawWaiting(v, previous);
    else if (v.phase === "paused") scene.innerHTML = `<section class="center-note"><h2>本局已暂停</h2>${v.selfRole === "player" ? act("resume", "继续游戏", "", "primary") : "等玩家继续游戏"}</section>`;
    else if (v.phase === "aborted") scene.innerHTML = `<section class="center-note"><h2>本局已中止</h2><p>${esc(g?.result?.reason)} · 未计胜负</p>${v.selfId === v.hostId ? act("rematch", "再来一局", "", "primary") : act("exit", "返回大厅")}</section>`;
    else if (relay && g.stage === "vote" && book === null) {
      scene.innerHTML = voteBoard(g, votes.choices, v.selfId === v.hostId, practice);
      illustrate(scene, g);
    } else if (relay && g.books && (v.phase === "playing" || book !== null)) drawBook(g, book ?? g.at, book !== null);
    else if (v.phase === "finished") {
      scene.innerHTML = results(v);
      if (relay) illustrate(scene, g);
    } else if (type === "bull") scene.innerHTML = bullBoard(g, selected, row);
    else if (type === "avalon") scene.innerHTML = roundTable(g, seats);
    else if (composing) {
      scene.innerHTML = renderSketch(g, practice);
      const key = draftKey(v);
      let warned = false;
      const epoch = accountGeneration();
      const saveInk = practice || !g.social ? null : async (fields, keepalive) => {
        const current = view;
        if (!current || accountGeneration() !== epoch || current.selfId !== v.selfId || current.matchId !== v.matchId || current.game?.step !== g.step || current.game?.locked[g.seat]) return;
        await api("/api/rooms/" + code + "/actions", { method: "POST", keepalive, body: {
          ...fields,
          requestId: crypto.randomUUID(),
          expectedRevision: current.revision,
          matchId: g.matchId,
          step: g.step,
          type: "stash-ink"
        } });
      };
      sketch = mountSketch(scene, g, {
        action: handle,
        saveInk,
        send: (fields, auto) => send("send-page", fields, auto),
        stash: (value) => {
          try {
            if (value) sessionStorage.setItem(key, value);
            else sessionStorage.removeItem(key);
          } catch {
            if (!warned) feedback("浏览器未允许暂存画稿，请先交卷再离开。");
            warned = true;
          }
        },
        load: () => {
          try {
            return sessionStorage.getItem(key);
          } catch {
            return "";
          }
        }
      });
    }
  } else if (v.phase === "waiting" && !practice && previous !== v) {
    scene.querySelectorAll(".guestbook ol > li > span > small").forEach((label, i) => {
      const status = seatStatus(v.players[i], v.hostId);
      if (label.textContent !== status) label.textContent = status;
    });
  }
  if (relay && g.social) {
    if (g.books) syncCounts(scene, g, book ?? g.at);
    const place = scene.querySelector(".reply-place");
    if (place) {
      const html = replyBar(g.social.reply, g.social.cheers);
      if (place.dataset.state !== html) {
        place.dataset.state = html;
        place.innerHTML = html;
      }
    }
    if (!practice && composing) sketch?.tick?.(clock.display());
  }
  scene.classList.toggle("locked", locked);
  scene.setAttribute("aria-busy", String(busy));
  for (const el of scene.querySelectorAll(practice ? 'button:is([data-write],[data-act="seat"],[data-act="pick-row"],[data-act="pick-number"])' : "button[data-write]")) {
    if (!el.dataset.original) el.dataset.original = el.disabled ? "off" : "on";
    el.disabled = locked || el.dataset.original === "off";
  }
  if (g?.type === "sketch-relay" && g.stage === "show" && v.selfId !== v.hostId && !practice && book === null) {
    for (const el of scene.querySelectorAll(".book-label button,.leafs button")) el.disabled = true;
    const bar = scene.querySelector(".gallery .actions");
    if (bar && !bar.querySelector("[data-act=browse]")) bar.innerHTML = `<small>跟随房主翻册</small>${act("browse", "自己看")}`;
  }
}
function notice() {
  let html = "";
  if (view?.conflict) html = "另一页的进度更新了。" + act("refresh", "读取最新");
  else if (!practice) {
    if (connection?.pending && typeof connection.pending === "object") html = "上一步暂未确认 " + act("refresh", "核对") + act("retry", "重试原操作");
    else if (connection?.connection !== "online") html = "正在重连，暂存操作中 " + act("refresh", "刷新");
    else if (view?.pause && view.selfRole === "player") html = "申请暂停 " + view.pause.agreedIds.length + "/" + view.players.length + " " + act("pause", view.pause.agreedIds.includes(view.selfId) ? "撤回" : "同意");
  }
  $("status").hidden = !html;
  $("status").innerHTML = html;
}
function applyView(v, state) {
  const g = v.game;
  const key = [v.roomId, v.matchId, v.selfId, v.selfRole, g?.step, v.phase].join(":");
  const prev = view;
  if (key !== stageKey) {
    const keepRole = sheet2.dataset.kind === "role" && prev?.selfId === v.selfId && prev?.matchId === v.matchId && v.phase === "playing";
    const sameBook = prev?.matchId === v.matchId && prev.selfId === v.selfId && prev.game?.stage === "show" && g?.stage === "show" && v.phase === "playing";
    if (!["exit", "help"].includes(sheet2.dataset.kind) && !keepRole && !(sameBook && sheet2.dataset.kind === "nomination") && sheet2.open) dismiss();
    if (prev?.game && (prev.matchId !== v.matchId || g && prev.game.step !== g.step || prev.selfId !== v.selfId)) forgetDraft(prev);
    selected = null;
    row = null;
    seats = [];
    if (!sameBook) book = null;
    if (practice) $("count").value = v.players.length;
    stageKey = key;
  }
  if (g?.type === "sketch-relay" && g.locked[g.seat]) forgetDraft(v);
  if (!practice && oldClock !== v) {
    oldClock = v;
    const timing = v.turnClock;
    const saving = timing && g?.type === "sketch-relay" && g.stage === "paint" && g.social;
    clock.receive(saving ? { ...v, turnClock: {
      ...timing,
      remainingMs: Math.max(0, timing.remainingMs - graceMs),
      deadlineAt: timing.deadlineAt === null ? null : timing.deadlineAt - graceMs
    } } : v);
  }
  if (type === "sketch-relay") {
    if (sheet2.open && sheet2.dataset.kind === "timing" && (v.phase !== "waiting" || v.hostId !== v.selfId)) dismiss();
    votes.sync(v);
    const message = !practice && feedbackFor(prev?.game, g);
    if (message) feedback(message, true);
  }
  view = v;
  connection = state;
  busy = Boolean(state.pending);
  locked = busy || !state.canAct || !!v.conflict;
  $("code").textContent = practice ? "练习 · " + v.local : v.roomCode;
  $("state-dot").classList.toggle("away", state.connection !== "online" || !!v.conflict);
  const observe = v.selfRole === "spectator" ? "观战 · " : "";
  $("stage-label").textContent = observe + (v.phase === "waiting" ? "准备" : v.phase === "finished" ? "已结束" : g?.type === "bull" ? "第 " + g.deal + "/10 轮" : g?.type === "avalon" ? "第 " + (g.quest + 1) + " 次任务" : g?.books ? g.stage === "vote" ? "投票" : "翻画册" : g ? "第 " + g.page + "/" + g.length + " 页" : "");
  if (!practice) {
    $("room-note").textContent = "房间 " + v.roomCode + " · " + (state.connection === "online" ? "已连接" : "正在连接") + " · " + v.players.length + " 位玩家，" + v.spectators.length + " 位旁观";
    $("pause").hidden = v.phase !== "playing" || v.selfRole !== "player";
    $("pause").textContent = v.pause?.agreedIds.includes(v.selfId) ? "撤回暂停" : "申请暂停";
  }
  $("stage-label").dataset.short = g?.type === "bull" ? g.deal + "/10" : g?.type === "avalon" ? "任务" + (g.quest + 1) : g && !g.books ? g.page + "/" + g.length : g?.books ? g.stage === "vote" ? "投票" : "画册" : "";
  const strip = $("strip"), left = strip.firstChild?.scrollLeft || 0;
  strip.innerHTML = roster(v);
  if (strip.firstChild) strip.firstChild.scrollLeft = left;
  strip.hidden = !strip.firstChild;
  if (sheet2.open) picker.sync();
  if (sheet2.open && sheet2.dataset.kind === "members") $("contents").innerHTML = memberList();
  notice();
  drawStage(false, prev);
}
function conceal({ message, loginHref: loginHref2, reauthHref }) {
  sketch?.destroy();
  sketch = null;
  dismiss();
  view = null;
  stageKey = boardKey = "";
  oldClock = null;
  clock.receive(null);
  $("stage-label").dataset.short = "";
  $("code").textContent = $("stage-label").textContent = $("strip").textContent = "";
  $("strip").hidden = $("status").hidden = true;
  scene.innerHTML = `<section class="center-note"><p>${esc(message)}</p><div class="actions">${loginHref2 ? `<a href="${esc(loginHref2)}">登录</a>` : ""}${reauthHref ? `<a href="${esc(reauthHref)}">重新验证</a>` : ""}${act("recover", "重连")}<a href="./">返回大厅</a></div></section>`;
}
async function send(key, fields = {}, auto = false) {
  if (auto && (!view || locked)) return;
  if (!view || locked || expired && !auto) {
    feedback("请等当前操作确认，或刷新房间。");
    return;
  }
  const before = view;
  try {
    for (let retry = 0; ; retry++) {
      const previous = view;
      try {
        await controller.act(key, fields);
        break;
      } catch (e) {
        if (key !== "ready" || !fields.ready || retry >= 9 || e.code !== "REVISION_CONFLICT") throw e;
        await controller.refresh();
        if (!onlyPeerReadinessChanged(previous, view)) throw e;
      }
    }
    if (key === "send-page") forgetDraft(before);
    audio.play("commit");
    return true;
  } catch (e) {
    if (e.name !== "AbortError") {
      if (auto) return;
      if (key === "configure") return e.message;
      feedback(e.message);
    }
  }
}
function exitPrompt(where = "lobby") {
  if (practice || !view) {
    if (practice) controller.leave();
    else location.replace("./");
    return;
  }
  destination = where;
  const active = ["playing", "paused"].includes(view.phase) && view.selfRole === "player";
  const label = where === "agora" ? "退出并返回 Agora" : where === "logout" ? "退出登录" : "离开房间";
  show(label, `<p>${active ? "正式离开会中止这一局，其他人也不能继续。暂时离开请选择保留席位。" : "离开后将释放自己的位置。"}</p>
    <div class="actions">${where === "lobby" ? act("keep", "保留席位回大厅", "", "primary") : ""}${act("leave", label, "", active ? "danger" : "primary")}</div>`, "exit");
}
function handle(key, index) {
  const v = view, g = v?.game;
  if (key === "exit" || key === "logout" || key === "agora") {
    exitPrompt(key === "exit" ? "lobby" : key);
    return;
  }
  if (key === "close") {
    dismiss();
    return;
  }
  if (key === "recover" || key === "refresh" || key === "retry") {
    dismiss();
    void controller[key]();
    return;
  }
  if (key === "help") {
    show("怎么玩", howTo(type, v?.players.length, practice), "help");
    return;
  }
  if (!v) return;
  if (key === "timing" && v.phase === "waiting" && v.selfId === v.hostId && type === "sketch-relay") {
    configureTime({ v, show, sheet: sheet2, dismiss, send });
    return;
  }
  if (key === "reply-page" && v.passReply) {
    void send(key, { turn: v.passReply.reply.turn, mark: index });
    return;
  }
  if (["packs", "pack-choice", "use-packs"].includes(key) && type === "sketch-relay" && !practice) {
    void picker.handle(key, index);
    return;
  }
  if (key === "members") {
    show(practice ? "练习成员" : "房间 " + v.roomCode, memberList(), "members");
    return;
  }
  if (key === "invite") {
    if ($("options").open) settings.close();
    if (sheet2.open) dismiss();
    const link = new URL("./?room=" + v.roomCode, location.href).href;
    navigator.clipboard?.writeText(link).then(() => feedback("邀请已复制。"), () => feedback("房间号 " + v.roomCode)) ?? feedback("房间号 " + v.roomCode);
    return;
  }
  if (key === "keep" || key === "leave") {
    dismiss();
    void controller.leave({ keepSeat: key === "keep", destination });
    return;
  }
  if (key === "handover") {
    const p = v.players[index];
    if (p) show("转交房主", `<p>将房间交给 ${esc(p.name)}？</p>${act("transfer", "转交", 'data-player="' + esc(p.id) + '"', "primary")}`);
    return;
  }
  if (key === "start" || key === "resume" || key === "uncover") {
    void send(key);
    return;
  }
  if (key === "ready") {
    void send(key, { ready: !v.players.find((p) => p.id === v.selfId).ready });
    return;
  }
  if (key === "observe" || key === "join-seat") {
    void send("set-role", { role: key === "observe" ? "spectator" : "player" });
    return;
  }
  if (key === "takeover") {
    dismiss();
    void send("transferHost");
    return;
  }
  if (key === "pause") {
    dismiss();
    void send("pause", { agree: !v.pause?.agreedIds.includes(v.selfId) });
    return;
  }
  if (key === "restart") {
    show("重新开局", `<p>将用 ${$("count").value} 人新局替换这次练习。</p>${act("new-game", "重新开始", "", "primary")}`);
    return;
  }
  if (key === "new-game") {
    dismiss();
    void send("restart", { count: Number($("count").value) });
    return;
  }
  if (key === "rematch") {
    void send(practice ? "restart" : "rematch");
    return;
  }
  if (!g) return;
  if (key === "identity" && g.private) {
    show("仅自己可见", identity(g), "role");
    return;
  }
  if (key === "log") {
    show("任务记录", missionLog(g));
    return;
  }
  if (key === "last") {
    show("从小到大落牌", logBull(g));
    return;
  }
  if (key === "pick-number" || key === "pick-row" || key === "seat") {
    if (busy) return;
    if (key === "pick-number") selected = selected === index ? null : index;
    if (key === "pick-row") row = index;
    if (key === "seat") {
      const id = g.players[index].id;
      if (seats.includes(id)) seats = seats.filter((v2) => v2 !== id);
      else if (g.stage === "identify") seats = [id];
      else if (seats.length < g.needs[g.quest].size) seats.push(id);
      else {
        feedback("先点掉一位，再换人。");
        return;
      }
    }
    audio.play("select");
    drawStage(true);
    return;
  }
  if (key === "commit-number") {
    void send(key, { number: selected });
    return;
  }
  if (key === "take-row") {
    void send(key, { row });
    return;
  }
  if (key === "nominate") {
    void send(key, { team: seats });
    return;
  }
  if (key === "identify") {
    void send(key, { target: seats[0] });
    return;
  }
  if (key === "oppose" || key === "approve") {
    void send("team-vote", { approve: key === "approve" });
    return;
  }
  if (key === "fail" || key === "succeed") {
    void send("quest-vote", { fail: key === "fail" });
    return;
  }
  if (key === "palette" && sketch?.color !== void 0) {
    colorSheet(show, sketch.color);
    return;
  }
  if (key === "pick-paint") {
    dismiss();
    sketch?.apply("color", index);
    return;
  }
  if (key === "clear-confirm") {
    show("清空这张画？", act("wipe-now", "清空", "", "danger"));
    return;
  }
  if (key === "wipe-now") {
    dismiss();
    sketch?.apply(key);
    return;
  }
  if (type === "sketch-relay" && votes.handle(key, index, g, v)) return;
  if (key === "react-book" && g.stage === "show") {
    const at2 = book ?? g.at;
    if (g.social?.mine?.[at2] !== index) void send("react-book", { at: at2, mark: index });
    return;
  }
  if (key === "award-page" && g.status === "finished") {
    book = index;
    drawStage(true);
    return;
  }
  if (g.books) {
    const len = g.length + 1, total = g.books.length * len, now = book ?? g.at;
    let n = {
      "first-page": 0,
      "prev-page": now - 1,
      "next-page": now + 1,
      leaf: index,
      "next-book": (Math.floor(now / len) + 1) * len % total,
      "prev-book": ((Math.floor(now / len) - 1) * len + total) % total
    }[key];
    if (key === "browse" || key === "review" || key === "follow") {
      book = key === "browse" ? g.at : key === "review" ? 0 : null;
    } else if (Number.isInteger(n) && n !== now && n >= 0 && n < total) {
      if (book === null) {
        void send("flip-book", { at: n });
        return;
      }
      book = n;
    } else return;
    drawStage(true);
    return;
  }
  sketch?.apply(key, index);
}
var ui = { audio, applyView, feedback, leaveFailure: feedback, conceal, destroy() {
  sketch?.destroy();
  controls.destroy();
  settings.destroy();
  removeAppearance();
  viewport.destroy();
  clock.destroy();
  audio.destroy?.();
  clearTimeout(messageTimer);
  dismiss();
} };
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  e.preventDefault();
  if (b.dataset.act === "transfer") {
    dismiss();
    void send("transferHost", { playerId: b.dataset.player });
    return;
  }
  handle(b.dataset.act, Number(b.dataset.index));
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && sheet2.dataset.kind === "role") dismiss();
});
sheet2.addEventListener("close", () => {
  if (!sheet2.open) {
    picker.cancel();
    $("contents").replaceChildren();
    sheet2.dataset.kind = "";
  }
});
if (practice) controller = practiceTable(type, ui);
else {
  const RoomClient = withRoomVoice(BaseClient, { gameType: type, getAccount: accountState, document, window });
  const chat = mountRoomChat({ onCue: (kind) => audio.play(kind), onUnavailable: (e) => controller.unavailable(e) });
  const policy = {
    gameType: type,
    businessTypes: Object.keys(rule.actions),
    command: (g, key, fields) => ({ ...fields, matchId: g.matchId, step: g.step }),
    cues(before, after, id) {
      if (!before || !after || after.matchId !== before.matchId || after.step === before.step) return [];
      if (after.result) return [after.result.tie ? "draw-result" : after.result.winnerIds.includes(id) ? "win" : "loss"];
      return [type === "bull" ? "placement" : "flip"];
    }
  };
  controller = createCardRoomController({
    policy,
    roomCode: code,
    document,
    window,
    ui,
    chat,
    RoomClient,
    api,
    accountState,
    accountGeneration,
    onAccountChange,
    loadAccount,
    watchAccountLifecycle,
    loginHref,
    reauthenticationHref,
    logoutAccount,
    forgetMembership,
    roomHref,
    agoraHref: entryBase() === "/game/" ? "/#projects" : "https://agora.sumomoli.com/#projects"
  });
}
void controller.start().catch((e) => conceal({ message: e.message }));
if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("./sw.js").catch(() => {
});
