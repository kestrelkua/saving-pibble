// =====================================================================
//  Pibble Quiz — a live class quiz. The host (you, on the big screen)
//  runs it; classmates who have the game open get a "Join" button and
//  answer on their phones. Without a live room it still works as a
//  projector quiz (the class shouts the answer).
//  Questions live in story.js → quiz.
// =====================================================================
(() => {
'use strict';
const S = window.STORY, Q = S.quiz, E = window.__Q;
if (!Q || !E) return;
const SHAPES = ['▲', '◆', '●', '■'], COLS = ['#e5484d', '#3e7bfa', '#f0a400', '#2fb36d'];
const $ = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const jp = o => E.ruby(o.jp || ''), en = o => E.esc(o.en || '');
const bi = (o, big) => `<span class="qjp">${jp(o)}</span>${big !== false ? '<br>' : ' '}<span class="qen">${en(o)}</span>`;

// ---------------------------------------------------------------- overlay
const ov = $('div', 'hidden'); ov.id = 'quiz'; document.body.appendChild(ov);
const banner = $('div', 'hidden'); banner.id = 'qbanner'; document.body.appendChild(banner);
let mode = null;            // 'host' | 'player' | null
function open(m) { mode = m; ov.className = m; E.G.paused = true; E.audioInit(); }
function close() { mode = null; ov.className = 'hidden'; ov.innerHTML = ''; E.G.paused = false; }
const pib = (cls = '') => `<div class="qpib ${cls}"><div></div></div>`;

// ---------------------------------------------------------------- the room (lights up when available)
let room = null, live = null;   // live: the last state heard from a host
(async () => {
  try { if (!window.claude || typeof window.claude.use !== 'function') return; room = await window.claude.use('room'); } catch (e) { room = null; }
  if (!room) return;
  room.on('pq', msg => { if (msg.sameTab) return; onHostState(msg.data, msg.peer); }, () => { });
  room.onPeers(ch => { if (mode === 'host') hostPeers(ch.peers); if (live && ch.left.some(p => p.peer === live.from)) hostGone(); }, () => { });
})();

// ================================================================= HOST
let H = null;
function newHost() {
  const n = Math.min(Q.rounds || 6, Q.questions.length);
  const pool = Q.questions.map((_, i) => i); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { id: Math.random().toString(36).slice(2, 8), s: 'lobby', live: false, n: -1, of: n, order: pool.slice(0, n), ord: [0, 1, 2, 3], t0: 0, left: 0,
    players: {}, answers: {}, solo: null, timer: null, tick: null };
}
async function hostStart() {
  if (mode) return;
  H = newHost(); open('host'); E.setMusic('train');
  if (room) { try { await room.emit('pq', hostMsg()); H.live = true; } catch (e) { H.live = false; } }
  hostRender();
  H.tick = setInterval(hostTick, 250);
}
function hostMsg() {
  const sc = {}; for (const p in H.players) { const P = H.players[p]; sc[p] = [P.score, P.gain, P.rank, P.right ? 1 : 0]; }
  return { id: H.id, s: H.s, n: H.n, of: H.of, qi: H.n >= 0 ? H.order[H.n] : -1, ord: H.ord, left: Math.ceil(H.left), sec: Q.seconds, sc };
}
let lastSend = 0;
function send(force) { if (!H || !H.live) return; const now = Date.now(); if (!force && now - lastSend < 1000) return; lastSend = now; room.emit('pq', hostMsg()).catch(() => { }); }
function hostPeers(peers) {
  if (!H) return; let changed = false;
  for (const p of peers) {
    const d = p.presence && p.presence.pq; if (!d || d.id !== H.id || typeof d.name !== 'string') continue;
    const name = d.name.slice(0, 14).trim() || 'Player';
    if (!H.players[p.peer]) { H.players[p.peer] = { name, score: 0, gain: 0, rank: 0, right: false }; changed = true; E.sfx.coin(); }
    else if (H.players[p.peer].name !== name) { H.players[p.peer].name = name; changed = true; }
    if (H.s === 'q' && d.n === H.n && typeof d.c === 'number' && d.c >= 0 && d.c < 4 && !(p.peer in H.answers)) {
      H.answers[p.peer] = { c: d.c, at: (Date.now() - H.t0) / 1000 }; changed = true; E.sfx.blip();
    }
  }
  for (const id in H.players) if (!peers.some(p => p.peer === id)) { delete H.players[id]; changed = true; }
  if (changed) { if (H.s === 'q' && nPlayers() && Object.keys(H.answers).length >= nPlayers()) hostReveal(); else hostRender(); }
}
const nPlayers = () => Object.keys(H.players).length;
function hostTick() {
  if (!H) return;
  if (H.s === 'q') {
    const prev = Math.ceil(H.left); H.left = Math.max(0, Q.seconds - (Date.now() - H.t0) / 1000);
    const now = Math.ceil(H.left); if (now !== prev) { if (now <= 5 && now > 0) E.tone(880, 0.06, 'square', 0.04); const el = ov.querySelector('.qtime'); if (el) el.textContent = now; }
    const bar = ov.querySelector('.qbar i'); if (bar) bar.style.width = (H.left / Q.seconds * 100) + '%';
    if (H.left <= 0) hostReveal();
  }
  send(false);
}
function hostNext() {
  if (!H) return;
  if (H.s === 'lobby' || H.s === 'board' || (H.s === 'reveal' && !H.live)) {
    if (H.n + 1 >= H.of) { H.s = 'final'; E.sfx.ok(); hostRender(); send(true); return; }
    H.n++; H.s = 'q'; H.answers = {}; H.solo = null; H.t0 = Date.now(); H.left = Q.seconds;
    H.ord = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [H.ord[i], H.ord[j]] = [H.ord[j], H.ord[i]]; }
    for (const p in H.players) { H.players[p].gain = 0; H.players[p].right = false; }
    E.sfx.warp(); hostRender(); send(true);
  } else if (H.s === 'q') hostReveal();
  else if (H.s === 'reveal') { H.s = 'board'; hostRender(); send(true); }
  else if (H.s === 'final') hostExit();
}
function hostReveal() {
  if (H.s !== 'q') return;
  H.s = 'reveal'; const ok = H.ord.indexOf(0);
  for (const p in H.answers) { const a = H.answers[p], P = H.players[p]; if (!P) continue; P.right = a.c === ok; P.gain = P.right ? Math.round(1000 * (1 - Math.min(1, a.at / Q.seconds) / 2)) : 0; P.score += P.gain; }
  const list = Object.entries(H.players).sort((a, b) => b[1].score - a[1].score); list.forEach(([, P], i) => P.rank = i + 1);
  (H.solo == null || H.solo === ok) ? E.sfx.ok() : E.sfx.bad();
  hostRender(); send(true);
}
function hostExit() {
  if (!H) return; H.s = 'off'; send(true); clearInterval(H.tick); H = null; close();
  E.transition('#000', 0.4, () => E.setScene(E.TitleScene(true)));
}
function hostRender() {
  if (!H) return;
  const q = H.n >= 0 ? Q.questions[H.order[H.n]] : null, ok = H.ord.indexOf(0);
  const players = Object.entries(H.players).sort((a, b) => b[1].score - a[1].score);
  let h = '';
  if (H.s === 'lobby') {
    h = `<div class="qtop"><div class="qtitle">${bi(Q.title)}</div></div>${pib('big')}
      <div class="qhow">${H.live ? bi({ jp: 'ゲームのリンクを[開|ひら]いて、「Join」をおしてください！', en: 'Open the game link on your phone and tap “Join”!' }) : bi({ jp: 'こたえを[大|おお]きい[声|こえ]で言ってください！', en: 'Shout out your answer!' })}</div>
      ${H.live ? `<div class="qcount">${nPlayers()} ${nPlayers() === 1 ? 'player' : 'players'}</div><div class="qnames"></div>` : ''}
      <div class="qbtns"><button class="qb go" data-a="next">Start ▶</button><button class="qb" data-a="exit">Exit</button></div>`;
  } else if (H.s === 'q' || H.s === 'reveal') {
    const counts = [0, 0, 0, 0]; for (const p in H.answers) counts[H.answers[p].c]++;
    h = `<div class="qtop"><span class="qnum">${H.n + 1} / ${H.of}</span><div class="qq">${bi(q.q)}</div>
        ${H.s === 'q' ? `<span class="qtime">${Math.ceil(H.left)}</span><button class="qb" data-a="next" title="Show answer">Skip ▶</button>` : `<button class="qb go" data-a="next">Next ▶</button>`}</div>
      ${H.s === 'q' ? '<div class="qbar"><i></i></div>' : ''}
      <div class="qmid"><img class="qphoto" src="${E.esc(q.src)}" alt="">${pib(H.s === 'reveal' ? 'hop' : '')}
        ${H.live ? `<div class="qans">${Object.keys(H.answers).length}<small>/${nPlayers()}<br>answers</small></div>` : ''}</div>
      <div class="qgrid">${H.ord.map((ci, p) => `<button class="qt ${H.s === 'reveal' ? (p === ok ? 'ok' : 'no') : ''} ${H.solo === p ? 'pick' : ''}" data-t="${p}" style="--c:${COLS[p]}">
        <b>${SHAPES[p]}</b><span>${bi(q.c[ci])}</span>${H.s === 'reveal' && H.live ? `<em>${counts[p]}</em>` : ''}${H.s === 'reveal' && p === ok ? '<i>✓</i>' : ''}</button>`).join('')}</div>`;
  } else if (H.s === 'board') {
    h = `<div class="qtop"><div class="qtitle">${bi({ jp: 'ランキング', en: 'Leaderboard' })}</div><button class="qb go" data-a="next">Next ▶</button></div>
      <div class="qboard">${pib('side')}<ol class="qlist"></ol></div>`;
  } else if (H.s === 'final') {
    h = `<div class="qtop"><div class="qtitle">${bi({ jp: 'おめでとう！', en: 'Congratulations!' })}</div></div>
      <div class="qpod">${players.length ? [1, 0, 2].map(i => players[i] ? `<div class="qp p${i + 1}"><div class="qpn"></div><div class="qps">${players[i][1].score}</div><div class="qpb">${i + 1}</div></div>` : '').join('') : ''}</div>
      ${pib(players.length ? 'small' : 'big')}${players.length ? '' : `<div class="qhow">${bi({ jp: 'みんな、ありがとう！', en: 'Thanks, everyone!' })}</div>`}
      <div class="qbtns"><button class="qb go" data-a="again">Play again ↺</button><button class="qb" data-a="exit">Exit</button></div>`;
  }
  ov.innerHTML = h;
  // names are other people's typing: set them as text only
  const box = ov.querySelector('.qnames'); if (box) players.forEach(([, P]) => box.appendChild($('span', 'qchip', P.name)));
  const ol = ov.querySelector('.qlist'); if (ol) players.slice(0, 5).forEach(([, P]) => { const li = $('li'); li.appendChild($('span', 'qn', P.name)); li.appendChild($('span', 'qs', P.score + (P.gain ? `  +${P.gain}` : ''))); ol.appendChild(li); });
  if (ol && !players.length) ol.appendChild($('li', 'qempty', 'No players yet'));
  ov.querySelectorAll('.qpod .qp').forEach((el, k) => { const i = [1, 0, 2].filter(i => players[i])[k]; el.querySelector('.qpn').textContent = players[i][1].name; });
}
ov.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; E.audioInit();
  if (mode === 'host') {
    const a = b.dataset.a;
    if (a === 'next') hostNext(); else if (a === 'exit') hostExit();
    else if (a === 'again') { const old = H; clearInterval(old.tick); H = newHost(); H.id = old.id; H.live = old.live; for (const p in old.players) H.players[p] = { name: old.players[p].name, score: 0, gain: 0, rank: 0, right: false }; H.tick = setInterval(hostTick, 250); hostRender(); send(true); }
    else if (b.dataset.t != null && H.s === 'q' && !H.live) { H.solo = +b.dataset.t; hostReveal(); }
    else if (b.dataset.t != null && H.s === 'q' && H.live && !nPlayers()) { H.solo = +b.dataset.t; hostReveal(); }
  } else if (mode === 'player') playerClick(b);
});
document.addEventListener('keydown', e => {
  if (mode === 'host') { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') { e.preventDefault(); e.stopPropagation(); hostNext(); } else if (e.code === 'Escape') hostExit(); return; }
  if (!mode && e.code === 'KeyQ' && document.querySelector('#center .quizchip')) { e.preventDefault(); hostStart(); }
}, true);
document.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('.quizchip'); if (c && !mode) { e.preventDefault(); e.stopPropagation(); hostStart(); } }, true);

// ================================================================= PLAYER
let me = { name: '', ans: -1, n: -1, shownN: -2, lastS: '' }, hostGoneT = null;
function onHostState(d, from) {
  if (!d || typeof d !== 'object' || typeof d.s !== 'string' || mode === 'host') return;
  if (d.s === 'off') { live = null; banner.className = 'hidden'; if (mode === 'player') { playerEnd(); } return; }
  const fresh = !live || live.id !== d.id;
  live = Object.assign({}, d, { from, at: Date.now() });
  if (mode !== 'player') { showBanner(); return; }
  if (fresh && me.name) room.presence({ pq: { id: d.id, name: me.name, n: -1, c: -1 } }).catch(() => { });
  playerRender();
}
function hostGone() { live = null; banner.className = 'hidden'; if (mode === 'player') playerEnd(); }
function showBanner() {
  if (banner.className !== 'hidden') return;
  banner.innerHTML = `<span>📣 ${jp(Q.title)} ・ ${en(Q.title)}</span><button>Join ▶</button>`;
  banner.className = '';
}
banner.addEventListener('click', () => { banner.className = 'hidden'; open('player'); playerRender(); });
function playerEnd() { ov.innerHTML = `<div class="qhow">${bi({ jp: 'クイズはおわりました！', en: 'The quiz is over!' })}</div>${pib('big')}`; setTimeout(() => { if (mode === 'player') close(); }, 2500); if (room) room.presence({ pq: null }).catch(() => { }); }
function playerRender() {
  if (!live) return;
  if (!me.name) {
    if (ov.querySelector('.qjoin')) return;
    ov.innerHTML = `<div class="qtitle">${bi(Q.title)}</div>${pib('big')}<div class="qjoin"><input maxlength="14" placeholder="Your name / なまえ" autocomplete="off"><button class="qb go" data-a="join">Join ▶</button></div>`;
    const inp = ov.querySelector('input'); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') playerJoin(); }); return;
  }
  const d = live, my = d.sc && d.sc[room && myPeer()] || null, q = d.qi >= 0 ? Q.questions[d.qi] : null;
  const key = d.s + ':' + d.n + ':' + (d.s === 'q' && me.n === d.n ? 'a' : '') + ':' + (my ? my.join() : '');
  if (key === me.lastKey) { const t = ov.querySelector('.qtime'); if (t) t.textContent = Math.max(0, d.left); return; }
  me.lastKey = key;
  let h = `<div class="qme"></div>`;
  if (d.s === 'lobby') h += `${pib('big')}<div class="qhow">${bi({ jp: '[大|おお]きいスクリーンを[見|み]てください！', en: 'You’re in! Look at the big screen.' })}</div>`;
  else if (d.s === 'q' && q) {
    if (me.n === d.n) h += `${pib('hop')}<div class="qhow">${bi({ jp: 'こたえました！', en: 'Answer sent!' })}</div>`;
    else h += `<div class="qtop small"><span class="qnum">${d.n + 1} / ${d.of}</span><div class="qq">${bi(q.q)}</div><span class="qtime">${d.left}</span></div>
      <div class="qgrid phone">${d.ord.map((ci, p) => `<button class="qt" data-t="${p}" style="--c:${COLS[p]}"><b>${SHAPES[p]}</b><span>${bi(q.c[ci])}</span></button>`).join('')}</div>`;
  } else if (d.s === 'reveal' || d.s === 'board') {
    const right = my && my[3];
    h += `<div class="qres ${right ? 'ok' : 'no'}">${right ? bi({ jp: 'せいかい！', en: 'Correct!' }) : bi({ jp: 'ざんねん…', en: 'Not this time…' })}</div>
      ${my ? `<div class="qhow">+${my[1]}<br><b>${my[0]}</b> pts ・ #${my[2]}</div>` : ''}${pib(right ? 'hop' : '')}`;
  } else if (d.s === 'final') h += `${pib('big')}<div class="qhow">${bi({ jp: 'おつかれさまでした！', en: 'Great game!' })}${my ? `<br><b>#${my[2]}</b> ・ ${my[0]} pts` : ''}</div>`;
  ov.innerHTML = h; ov.querySelector('.qme').textContent = me.name;
}
let myPeerId = null;
function myPeer() { if (myPeerId) return myPeerId; const p = room.peers().find(p => p.sameTab); return myPeerId = p ? p.peer : null; }
function playerJoin() {
  const inp = ov.querySelector('.qjoin input'); const name = (inp && inp.value || '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, '').trim().slice(0, 14);
  if (!name) { inp && inp.focus(); return; }
  me.name = name; me.n = -1; E.sfx.coin();
  room.presence({ pq: { id: live.id, name, n: -1, c: -1 } }).catch(() => { });
  playerRender();
}
function playerClick(b) {
  if (b.dataset.a === 'join') return playerJoin();
  if (b.dataset.t != null && live && live.s === 'q' && me.n !== live.n) {
    me.n = live.n; E.sfx.blip();
    room.presence({ pq: { id: live.id, name: me.name, n: live.n, c: +b.dataset.t } }).catch(() => { });
    playerRender();
  }
}
setInterval(() => { if (mode === 'player' && live) { const t = ov.querySelector('.qtime'); if (t && live.s === 'q') t.textContent = Math.max(0, live.left - Math.floor((Date.now() - live.at) / 1000)); } }, 300);

window.QUIZ = { host: hostStart, get state() { return { mode, H, live, me }; } };
})();
