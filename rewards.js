/* =====================================================================
   rewards.js — Thưởng "nhanh tay" ở câu 3, 7, 9 + chức năng rủ đồng nghiệp
   Cách dùng: đặt file này cùng thư mục với index.html, rồi thêm 1 dòng
       <script src="rewards.js"></script>
   NGAY TRƯỚC thẻ </body> (sau thẻ <script> chính của game).

   Quy tắc:
   - Trả lời ĐÚNG và trong vòng CFG.fast giây ở các câu CFG.rewardQ (câu 3, 7, 9)
     => được chọn 1 trong 3 phần thưởng:
        1) 💰 Cộng điểm
        2) ⏰ Tan ca sớm hơn N phút (so với mốc 16:00), mỗi phút sớm = ptsPerMin điểm
        3) 😈 Rủ 1 đồng nghiệp trong phòng "làm gì đó" => người bị rủ tan ca muộn + bị trừ điểm
   - Trả lời trong CFG.superFast giây => SIÊU NHANH, phần thưởng 1 và 2 được nhân đôi (hoặc gần gấp đôi).
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- CẤU HÌNH (đổi số ở đây cho vừa ý) ---------- */
  const CFG = {
    rewardQ: [2, 6, 8],     // vị trí câu hỏi (bắt đầu từ 0): câu 3, 7, 9
    fast: 10,               // đúng trong <= số giây này mới được nhận quà
    superFast: 5,           // <= số giây này là "siêu nhanh"
    pts: 100,               // quà 1: điểm cộng (siêu nhanh x2)
    early: 6,               // quà 2: số phút tan sớm
    earlySuper: 10,         // quà 2 khi siêu nhanh
    ptsPerMin: 15           // mỗi phút tan sớm hơn 16:00 được bao nhiêu điểm
  };
  // Hoạt động để rủ. m = phút tan ca bị muộn thêm, p = điểm bị trừ.
  // (Số thật do Apps Script quyết định, giữ 2 bên giống nhau cho đỡ nhầm.)
  const ACTS = [
    { id: "tr", ic: "☕", t: "Rủ order trà sữa", lbl: "order trà sữa", m: 5, p: 50 },
    { id: "hc", ic: "🗣️", t: "Rủ hóng chuyện", lbl: "hóng chuyện", m: 8, p: 80 },
    { id: "av", ic: "🍜", t: "Rủ ăn vặt cả nhóm", lbl: "ăn vặt cả nhóm", m: 6, p: 60 },
    { id: "gl", ic: "😆", t: "Rủ trò chuyện giải lao", lbl: "trò chuyện giải lao", m: 4, p: 40 },
    { id: "nl", ic: "🎄", t: "Rủ chụp hình Noel", lbl: "chụp hình Noel", m: 6, p: 60 }
  ];

  /* ---------- CSS ---------- */
  const css = `
.rwhint{background:var(--note);color:var(--noteink);border:2px dashed var(--noteink);border-radius:12px;padding:6px 10px;font-size:13px;font-weight:600;margin:0 0 10px;animation:pop .3s}
.rw{margin-top:12px;padding:12px;border:3px dashed var(--red);border-radius:16px;background:var(--note);color:var(--noteink);animation:rwin .55s}
.rw .opt{background:var(--card);color:var(--ink)}
.rw .opt:disabled{opacity:.55}
.rw small{color:var(--mut)}
.rw p{margin:4px 0 10px}
.rw .btn{font-size:15px;padding:8px 16px;margin-top:6px}
.btn.ghost{background:transparent;color:inherit;border:2px solid currentColor;box-shadow:none}
.rwmiss{margin-top:10px;padding:8px 12px;border-radius:12px;background:var(--bad);font-size:14px;font-weight:600;animation:pop .3s}
.pgrid{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}
.pcard{width:86px;background:var(--card);color:var(--ink);border:2px solid var(--line);border-radius:12px;padding:6px 4px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;transition:transform .12s,border-color .12s}
.pcard:hover:not(:disabled){border-color:var(--red);transform:translateY(-3px)}
.pcard:focus-visible,.rw .btn:focus-visible{outline:3px solid var(--pa);outline-offset:2px}
.pcard .av{width:48px}
.pcard span{max-width:78px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pcard small{font-weight:400}
@keyframes rwin{from{transform:scale(.8) rotate(-2deg);opacity:0}60%{transform:scale(1.04)}}
.cf{position:fixed;top:-16px;width:9px;height:14px;z-index:70;pointer-events:none;animation:cfall 2s linear forwards}
@keyframes cfall{to{transform:translate3d(var(--dx),108vh,0) rotate(720deg);opacity:.9}}
.clockdown{animation:cdown .9s}
@keyframes cdown{30%{transform:translateX(-50%) scale(1.45);background:#c8f7da;color:#1f9d55}}
.clockup{animation:cup .9s}
@keyframes cup{20%,60%{transform:translateX(-56%) scale(1.25);background:#fde0e4;color:#e4002b}40%,80%{transform:translateX(-44%) scale(1.25);background:#fde0e4;color:#e4002b}}
.ovl{position:fixed;inset:0;background:rgba(10,16,35,.62);z-index:80;display:grid;place-items:center;padding:16px;animation:ovin .25s}
.inv{background:var(--card);color:var(--ink);border:3px solid var(--ink);border-radius:20px;box-shadow:6px 6px 0 var(--ink);padding:20px 18px;max-width:380px;width:100%;text-align:center;animation:invin .55s}
.inv .invic{font-size:64px;line-height:1;display:inline-block;animation:wig .6s ease-in-out infinite}
.inv h3{font-size:22px;margin:8px 0}
.inv p{margin:4px 0}
.inv .cost{display:flex;gap:10px;justify-content:center;margin:12px 0;font:800 17px "Baloo 2",sans-serif}
.inv .cost span{background:var(--bad);border-radius:12px;padding:4px 12px}
@keyframes ovin{from{opacity:0}}
@keyframes invin{from{transform:translateY(-90px) scale(.8);opacity:0}70%{transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){.cf{display:none}}
`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- tiện ích ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const X = () => S.x || (S.x = { early: 0, bonus: 0, sent: [], recv: 0, late: 0, lost: 0 });

  function confetti(n) {
    const cols = ["#e4002b", "#1f9d55", "#ffe27a", "#5b4bdb", "#ff8fa3", "#2bb3b3"];
    for (let k = 0; k < (n || 44); k++) {
      const d = document.createElement("i");
      d.className = "cf";
      d.style.left = Math.random() * 100 + "vw";
      d.style.background = cols[k % cols.length];
      d.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      d.style.animationDuration = (1.4 + Math.random() * 1.4) + "s";
      d.style.animationDelay = Math.random() * .3 + "s";
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 3300);
    }
  }
  function emojiBurst(el, list, n, down) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    for (let k = 0; k < n; k++) {
      const s = document.createElement("span");
      s.className = "fx";
      s.textContent = list[k % list.length];
      s.style.left = (down ? Math.random() * innerWidth : r.left + r.width / 2) + "px";
      s.style.top = (down ? 40 : r.top + r.height / 2) + "px";
      s.style.setProperty("--x", (Math.random() * 280 - 140) + "px");
      s.style.setProperty("--y", (down ? 260 + Math.random() * 200 : -70 - Math.random() * 140) + "px");
      s.style.setProperty("--r", (Math.random() * 360 - 180) + "deg");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 950);
    }
  }
  function beep(freqs) {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const ctx = beep.c || (beep.c = new C());
      if (ctx.state === "suspended") ctx.resume();
      let t = ctx.currentTime;
      freqs.forEach(f => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.15, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + .18);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + .2);
        t += .11;
      });
    } catch (e) { }
  }
  function clockFx(cls) {
    const c = $(".clock");
    if (!c) return;
    c.classList.remove("clockdown", "clockup");
    void c.offsetWidth;
    c.classList.add(cls);
    setTimeout(() => c.classList.remove(cls), 1000);
  }

  /* ---------- Sửa avatar nữ bị hói (màn chờ phòng, màn host, bảng chọn người rủ) ---------- */
  window.waitAvatar = function (g, color) {
    const sk = "#f2c29b", hair = "#3b2a20";
    const badge = OUTFITS[(hashId(color + "x") + 3) % OUTFITS.length];
    const f = g == "f";
    // tóc dài phía sau đầu (nữ) / tóc ngắn phía trên (nam)
    const back = f ? `<path d="M22 26Q20 4 40 4Q60 4 58 26L62 50Q52 46 50 40L30 40Q28 46 18 50Z" fill="${hair}"/>` : "";
    const front = f
      ? `<path d="M25 25Q26 8 40 9Q54 8 55 25Q47 14 40 18Q33 14 25 25Z" fill="${hair}"/><circle cx="53" cy="15" r="4" fill="#ffe27a" stroke="#16233b" stroke-width="1.2"/>`
      : `<path d="M25 24Q26 8 40 9Q54 8 55 24Q48 15 40 17Q32 15 25 24Z" fill="${hair}"/>`;
    return `<svg class="mate wavt" viewBox="0 0 80 100" role="img" aria-label="Nhân viên"><path d="M10 60Q10 38 40 38Q70 38 70 60Z" fill="${color}"/>${back}<circle cx="40" cy="26" r="15" fill="${sk}"/>${front}<circle cx="34" cy="27" r="2" fill="#16233b"/><circle cx="46" cy="27" r="2" fill="#16233b"/><path d="M36 33Q40 36 44 33" stroke="#7a2a1a" stroke-width="2" fill="none"/><rect x="2" y="58" width="76" height="8" rx="3" fill="#8a6b4a"/><rect x="2" y="66" width="6" height="30" fill="#6b5237"/><rect x="72" y="66" width="6" height="30" fill="#6b5237"/><rect x="20" y="44" width="40" height="16" rx="3" fill="${badge}"/><circle cx="40" cy="52" r="2.5" fill="#fff"/></svg>`;
  };

  /* ---------- 1. Đồng hồ câu hỏi + gợi ý câu thưởng ---------- */
  function updQ() {
    const e = $("#qtm");
    if (!e) return;
    const s = (Date.now() - qStart) / 1000;
    const rq = CFG.rewardQ.includes(S.i);
    e.textContent = "⏱ " + Math.floor(s) + "s" + (rq ? (s <= CFG.fast ? " 🎁" : " 🎁✖") : "");
  }

  const _mission = window.mission;
  window.mission = function () {
    _mission();
    startInbox();
    const inEv = EV[S.i] && !S.ev[S.i];   // đang ở màn sự cố thì chưa gắn gì
    if (inEv) return;
    if (CFG.rewardQ.includes(S.i)) {
      const tb = $(".tb");
      if (tb) tb.insertAdjacentHTML("afterbegin",
        `<div class="rwhint">🎁 <b>Câu thưởng!</b> Trả lời đúng trong ≤ ${CFG.fast}s để chọn quà: cộng điểm, tan ca sớm hoặc rủ đồng nghiệp.</div>`);
    }
    clearInterval(qTimer);
    updQ();
    qTimer = setInterval(updQ, 1000);
  };

  /* ---------- 2. Sau khi trả lời: xét thưởng ---------- */
  const _ans = window.ans;
  window.ans = function (i, btn) {
    const good = !!(fix[i] && fix[i].ok);
    const secs = (Date.now() - qStart) / 1000;
    const idx = S.i;
    _ans(i, btn);
    if (CFG.rewardQ.includes(idx) && good) rewardFlow(secs);
  };

  function rewardFlow(secs) {
    const nx = $("#nx");
    if (!nx || S.m >= 180) return;
    if (secs > CFG.fast) {
      nx.insertAdjacentHTML("beforebegin",
        `<div class="rwmiss">🎁 Câu thưởng: bạn đúng nhưng mất ${secs.toFixed(1)}s (cần ≤ ${CFG.fast}s) nên chưa nhận được quà. Câu sau nhanh tay hơn nhé!</div>`);
      return;
    }
    const sup = secs <= CFG.superFast;
    const pts = CFG.pts * (sup ? 2 : 1);
    const em = sup ? CFG.earlySuper : CFG.early;
    const ep = em * CFG.ptsPerMin;

    nx.style.display = "none";
    const box = document.createElement("div");
    box.className = "rw";
    box.id = "rw";
    nx.before(box);
    confetti(26);
    beep([523, 659, 784]);

    const qt = $("#qtm");
    if (qt) qt.textContent = "⏱ " + secs.toFixed(1) + "s ✔";   // chốt thời gian trả lời
    const head = `<b class="hd" style="font-size:22px">🎁 Quà nhanh tay!</b><p>Đúng trong <b>${secs.toFixed(1)}s</b>${sup ? " ⚡ <b>SIÊU NHANH</b>" : ""}. <small>⏸ Đồng hồ đã dừng, cứ thong thả chọn quà nhé.</small><br>Chọn 1 phần thưởng:</p>`;
    const finish = html => {
      box.innerHTML = html;
      nx.style.display = "";
      nx.focus();
      if (ROOM) pushProgress(false);
    };

    function menu() {
      box.innerHTML = head +
        `<button class="opt" data-r="pts"><span class="k">💰</span><span><b>Cộng điểm +${pts}</b><br><small>Điểm cộng thẳng vào bảng xếp hạng</small></span></button>` +
        `<button class="opt" data-r="early"><span class="k">⏰</span><span><b>Tan ca sớm hơn ${em} phút</b><br><small>Sớm hơn mốc 16:00 nên được +${ep} điểm (${CFG.ptsPerMin} điểm mỗi phút)</small></span></button>` +
        `<button class="opt" data-r="inv"${ROOM ? "" : " disabled"}><span class="k">😈</span><span><b>Rủ một đồng nghiệp “làm gì đó”</b><br><small>${ROOM ? "Người bị rủ sẽ tan ca muộn hơn và bị trừ điểm" : "Chỉ dùng được khi chơi trong phòng nhóm (nhập mã phòng lúc vào game)"}</small></span></button>`;
      box.querySelectorAll(".opt").forEach(b => b.onclick = () => choose(b.dataset.r));
    }

    function choose(r) {
      if (r === "pts") {
        S.score += pts; X().bonus += pts;
        tick();
        confetti(60); beep([784, 988, 1175]);
        toast("💰 +" + pts + " điểm!");
        emojiBurst(box, ["💰", "🪙", "✨", "🎉"], 18);
        finish(`<b class="hd" style="font-size:20px">💰 +${pts} điểm!</b><p>Tổng điểm của bạn bây giờ là <b>${S.score}</b>.</p>`);
      } else if (r === "early") {
        const mins = Math.min(em, Math.max(0, S.m));
        const gain = mins * CFG.ptsPerMin;
        S.m -= mins; S.score += gain;
        const x = X(); x.early += mins; x.bonus += gain;
        tick(); clockFx("clockdown");
        confetti(40); beep([880, 1047, 1319]);
        toast("⏰ Tan ca sớm " + mins + " phút! +" + gain);
        emojiBurst($(".clock") || box, ["⏰", "🏃", "🏠", "🎉"], 16);
        const ahead = Math.max(0, 120 - S.m);
        finish(`<b class="hd" style="font-size:20px">⏰ Tan ca sớm hơn ${mins} phút!</b><p>Dự kiến tan ca lúc <b>${clk()}</b>, sớm hơn mốc 16:00 là <b>${ahead} phút</b>. Bạn được <b>+${gain} điểm</b>.</p>`);
      } else if (r === "inv") {
        actMenu();
      }
    }

    function actMenu() {
      box.innerHTML = head + `<p><b>😈 Chọn hoạt động để rủ:</b></p>` +
        ACTS.map(a => `<button class="opt" data-a="${a.id}"><span class="k">${a.ic}</span><span><b>${a.t}</b><br><small>Người bị rủ: tan ca muộn thêm ${a.m} phút, -${a.p} điểm</small></span></button>`).join("") +
        `<button class="btn ghost" id="rwbk">← Chọn quà khác</button>`;
      box.querySelectorAll("[data-a]").forEach(b => b.onclick = () => pickTarget(ACTS.find(a => a.id === b.dataset.a)));
      box.querySelector("#rwbk").onclick = menu;
    }

    async function pickTarget(act) {
      box.innerHTML = head + `<p>Đang tìm đồng nghiệp trong phòng…</p>`;
      const rows = await roomList(ROOM);
      const cand = rows.filter(o => o.id !== UID && !o.done);
      box.innerHTML = head + `<p><b>${act.ic} ${act.t}</b>: chọn người bạn muốn rủ</p>`;
      if (!cand.length) {
        box.insertAdjacentHTML("beforeend", `<p>Chưa có đồng nghiệp nào khác đang làm việc để rủ 😅</p>`);
      } else {
        const grid = document.createElement("div");
        grid.className = "pgrid";
        cand.forEach(o => {
          const b = document.createElement("button");
          b.className = "pcard";
          const color = OUTFITS[hashId(String(o.id || "")) % OUTFITS.length];
          b.innerHTML = `<div class="av">${waitAvatar(o.g == "f" ? "f" : "m", color)}</div><span></span><small></small>`;
          b.querySelector("span").textContent = String(o.name || "?").slice(0, 12);
          b.querySelector("small").textContent = o.score + " điểm";
          b.onclick = () => send(act, o);
          grid.appendChild(b);
        });
        box.appendChild(grid);
        const rnd = document.createElement("button");
        rnd.className = "btn ghost";
        rnd.textContent = "🎲 Rủ ngẫu nhiên";
        rnd.onclick = () => send(act, cand[Math.floor(Math.random() * cand.length)]);
        box.appendChild(rnd);
        box.appendChild(document.createTextNode(" "));
      }
      const bk = document.createElement("button");
      bk.className = "btn ghost";
      bk.textContent = "← Chọn hoạt động khác";
      bk.onclick = actMenu;
      box.appendChild(bk);
    }

    async function send(act, o) {
      box.querySelectorAll("button").forEach(b => b.disabled = true);
      const note = document.createElement("p");
      note.textContent = "Đang gửi lời rủ…";
      box.appendChild(note);
      const r = await sendInvite(act, o);
      if (r && r.ok) {
        X().sent.push({ to: o.name, ic: act.ic, lbl: act.lbl });
        emojiBurst(box, [act.ic, "😈", "🤭"], 18);
        beep([660, 880, 660]);
        toast(act.ic + " Đã rủ " + String(o.name).slice(0, 12) + "!");
        finish(`<b class="hd" style="font-size:20px">${act.ic} Đã rủ ${esc(o.name)} ${esc(act.lbl)}!</b><p>${esc(o.name)} sẽ tan ca muộn thêm <b>${act.m} phút</b> và bị trừ <b>${act.p} điểm</b> 😈</p>`);
        return;
      }
      const msg = r && r.error === "limit" ? "Bạn này đã bị rủ đủ nhiều lần rồi, tội nghiệp! Chọn người khác nhé."
        : r && r.error === "done" ? "Bạn này đã làm xong việc rồi, chọn người khác nhé."
        : r && r.error === "bad action" ? "Apps Script chưa được cập nhật bản mới (thiếu chức năng rủ). Nhờ admin deploy lại nhé."
        : "Chưa gửi được lời rủ, thử lại hoặc chọn người khác nhé.";
      await pickTarget(act);
      box.insertAdjacentHTML("afterbegin", `<div class="rwmiss">${msg}</div>`);
    }

    menu();
  }

  async function sendInvite(act, o) {
    if (!apiOn()) return { error: "net" };
    try {
      const r = await fetch(SHEET_API, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "invite", room: ROOM, id: UID, name: S.name, to: o.id, toName: o.name, act: act.id })
      });
      return await r.json();
    } catch (e) { return { error: "net" }; }
  }

  /* ---------- 3. Người bị rủ: nhận thông báo ---------- */
  let inboxTimer = null, polling = false, ovlOpen = false;
  const inQ = [];

  function startInbox() {
    if (!ROOM || inboxTimer || !apiOn()) return;
    inboxTimer = setInterval(pollInbox, 3500);
  }
  function stopInbox() { clearInterval(inboxTimer); inboxTimer = null; }

  async function pollInbox() {
    if (polling || !ROOM || !S || S.fin) return;
    polling = true;
    try {
      const r = await fetch(SHEET_API + "?action=inbox&room=" + encodeURIComponent(ROOM) + "&id=" + encodeURIComponent(UID));
      const a = await r.json();
      if (Array.isArray(a) && a.length) { inQ.push(...a); showInv(); }
    } catch (e) { }
    polling = false;
  }

  function closeOvl() {
    const o = $("#ovl");
    if (o) o.remove();
    ovlOpen = false;
  }

  function showInv() {
    if (ovlOpen || !inQ.length || !S || S.fin) return;
    const v = inQ.shift();
    ovlOpen = true;
    const mins = +v.mins || 0, pen = +v.pen || 0, t0 = Date.now();
    const x = X();
    S.m += mins;
    S.score = Math.max(0, S.score - pen);
    x.recv++; x.late += mins; x.lost += pen;
    try { tick(); clockFx("clockup"); } catch (e) { }

    const o = document.createElement("div");
    o.className = "ovl"; o.id = "ovl";
    o.setAttribute("role", "alertdialog");
    o.setAttribute("aria-live", "assertive");
    o.innerHTML = `<div class="inv"><div class="invic"></div><h3 class="hd"></h3><p>Lỡ vui quá nên việc bị chậm lại rồi…</p><div class="cost"><span>⏰ +${mins} phút</span><span>📉 -${pen} điểm</span></div><button class="btn" id="ivok">Ôi trời, đành chịu 😩</button></div>`;
    o.querySelector(".invic").textContent = v.icon || "☕";
    o.querySelector("h3").textContent = (v.fromName || "Đồng nghiệp") + " rủ bạn " + (v.lbl || "đi chơi") + "!";
    document.body.appendChild(o);
    emojiBurst(o, [v.icon || "☕", "💦", "😵"], 14, true);
    beep([392, 330, 262]);
    const ok = o.querySelector("#ivok");
    ok.focus();
    ok.onclick = () => {
      qStart += Date.now() - t0;          // thời gian đọc thông báo không tính vào giờ trả lời
      closeOvl();
      try { tick(); } catch (e) { }
      if (ROOM) pushProgress(false);
      setTimeout(showInv, 350);
    };
  }

  /* ---------- 4. Màn kết thúc: tóm tắt thưởng / bị rủ ---------- */
  const _end = window.end;
  window.end = function (dead) {
    if (S) S.fin = true;
    stopInbox();
    closeOvl();
    _end(dead);
    const x = S && S.x;
    if (!x) return;
    const lines = [];
    if (x.bonus) lines.push(`🎁 Quà nhanh tay: <b>+${x.bonus} điểm</b>${x.early ? `, tan ca sớm thêm <b>${x.early} phút</b>` : ""}`);
    if (!dead && S.m < 120) lines.push(`🌅 Tan ca lúc <b>${clk()}</b>, sớm hơn mốc 16:00 là <b>${120 - S.m} phút</b>`);
    if (x.sent.length) lines.push(`😈 Bạn đã rủ: ${x.sent.map(s => s.ic + " " + esc(s.to) + " " + esc(s.lbl)).join(", ")}`);
    if (x.recv) lines.push(`🥲 Bạn bị rủ ${x.recv} lần: tan ca muộn <b>${x.late} phút</b>, mất <b>${x.lost} điểm</b>`);
    const stats = document.querySelector(".stats");
    if (stats && lines.length) stats.insertAdjacentHTML("afterend", `<div class="cmp">${lines.map(l => `<div>${l}</div>`).join("")}</div>`);
  };
})();
