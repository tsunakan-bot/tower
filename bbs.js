const BBS_URL = [
  'https:/',
  'tsunakan27-default-rtdb.' + 'firebase' + 'io.com',
  'bbs'
].join('/');

const ADMIN_SECRET = '#admin27';
let isBbsAdmin = (localStorage.getItem('hexFormulaBbsAdmin') === '1');
let lastPostTime = 0;
let lastReplyTime = 0;
let replyingToKey = null;

(function hookPlayerNameAdmin() {
  const origSave = window.savePlayerName;
  window.savePlayerName = function() {
    const inp = document.getElementById('player-name-input');
    const val = inp ? inp.value.trim() : '';
    if (val === ADMIN_SECRET) {
      isBbsAdmin = !isBbsAdmin;
      localStorage.setItem('hexFormulaBbsAdmin', isBbsAdmin ? '1' : '0');
      inp.value = meta.playerName || 'PLAYER';
      showToast(isBbsAdmin ? '👑 掲示板・管理者モード ON' : '管理者モード OFF');
      playSe('clear');
      return;
    }
    if (typeof origSave === 'function') origSave();
  };
})();

function getPlayerRankTag() {
  const ew = (meta && meta.stats && meta.stats.bestEndlessWave) ? meta.stats.bestEndlessWave : 0;
  const nw = (meta && meta.stats && meta.stats.bestWave) ? meta.stats.bestWave : 0;
  const pr = (meta && meta.prestigeCount) ? meta.prestigeCount : 0;
  if (pr > 0) return '転' + pr + '/無W' + ew;
  if (ew > 0) return '無W' + ew;
  return '通W' + nw;
}

function hasNgWord(str) {
  const ngs = new Array('死ね', '殺す', 'ばか', 'バカ', 'アホ', 'ゴミ', 'カス');
  return ngs.some(w => str.indexOf(w) !== -1);
}

function formatBbsTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return m + '/' + day + ' ' + h + ':' + min;
}
async function openBbsModal() {
  replyingToKey = null;
  document.getElementById('bbs-modal').classList.add('active');
  playSe('coin');
  await loadBbsPosts();
}

async function submitBbsPost() {
  const inp = document.getElementById('bbs-input');
  const catSel = document.getElementById('bbs-category');
  const text = inp ? inp.value.trim() : '';
  if (!text) { showToast('本文を入力してください'); return; }
  if (hasNgWord(text)) { showToast('不適切な表現が含まれています'); return; }

  const now = Date.now();
  if (!isBbsAdmin && now - lastPostTime < 15000) {
    const wait = Math.ceil((15000 - (now - lastPostTime)) / 1000);
    showToast('連続投稿はあと' + wait + '秒お待ちください');
    return;
  }

  const payload = {
    uid: meta.deviceUid || 'anon',
    name: meta.playerName || 'PLAYER',
    tag: getPlayerRankTag(),
    cat: catSel ? catSel.value : '雑談',
    text: text.slice(0, 100),
    isAdmin: isBbsAdmin,
    createdAt: now
  };

  try {
    await fetch(BBS_URL + '.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    lastPostTime = now;
    inp.value = '';
    playSe('merge');
    showToast('掲示板に投稿しました！');
    await loadBbsPosts();
  } catch (e) {
    showToast('送信エラーが発生しました');
  }
}

async function submitBbsReply(postKey) {
  const inp = document.getElementById('bbs-reply-input');
  const text = inp ? inp.value.trim() : '';
  if (!text) { showToast('返信内容を入力してください'); return; }
  if (hasNgWord(text)) { showToast('不適切な表現が含まれています'); return; }

  const now = Date.now();
  if (!isBbsAdmin && now - lastReplyTime < 3000) {
    const wait = Math.ceil((3000 - (now - lastReplyTime)) / 1000);
    showToast('返信クールタイム: あと' + wait + '秒');
    return;
  }

  const payload = {
    uid: meta.deviceUid || 'anon',
    name: meta.playerName || 'PLAYER',
    tag: getPlayerRankTag(),
    text: text.slice(0, 80),
    isAdmin: isBbsAdmin,
    createdAt: now
  };

  try {
    await fetch(BBS_URL + '/' + encodeURIComponent(postKey) + '/replies.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    lastReplyTime = now;
    replyingToKey = null;
    playSe('coin');
    showToast('返信しました！');
    await loadBbsPosts();
  } catch (e) {
    showToast('返信エラーが発生しました');
  }
}

async function deleteBbsItem(path) {
  if (!isBbsAdmin) return;
  if (!confirm('この投稿を削除しますか？')) return;
  try {
    await fetch(BBS_URL + '/' + path + '.json', { method: 'DELETE' });
    playSe('hit');
    showToast('削除しました');
    await loadBbsPosts();
  } catch (e) {
    showToast('削除に失敗しました');
  }
}
let cachedBbsEntries = [];

async function loadBbsPosts() {
  const listEl = document.getElementById('bbs-list');
  if (!listEl) return;
  listEl.textContent = '掲示板データを読み込み中...';
  try {
    const res = await fetch(BBS_URL + '.json');
    const data = await res.json();
    if (!data) {
      cachedBbsEntries = [];
    } else {
      cachedBbsEntries = Object.entries(data)
        .filter(([k, v]) => v && typeof v === 'object' && v.text)
        .map(([k, v]) => Object.assign({ key: k }, v))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 30);
    }
    renderBbsList();
  } catch (e) {
    listEl.textContent = '通信エラーが発生しました';
  }
}

function renderBbsList() {
  const listEl = document.getElementById('bbs-list');
  listEl.innerHTML = '';

  const adminBar = document.getElementById('bbs-admin-status');
  if (adminBar) {
    adminBar.style.display = isBbsAdmin ? 'block' : 'none';
  }

  if (cachedBbsEntries.length === 0) {
    listEl.textContent = 'まだ書き込みがありません。最初の投稿をしてみよう！';
    return;
  }

  cachedBbsEntries.forEach(post => {
    const card = document.createElement('div');
    card.className = 'px-box-sm bbs-card';

    const head = document.createElement('div');
    head.className = 'bbs-head';

    const left = document.createElement('div');
    const catSpan = document.createElement('span');
    catSpan.className = 'bbs-cat';
    catSpan.textContent = '[' + (post.cat || '雑談') + '] ';
    left.appendChild(catSpan);

    const nameSpan = document.createElement('span');
    nameSpan.style.color = post.isAdmin ? 'var(--yellow)' : 'var(--cyan)';
    nameSpan.style.fontWeight = 'bold';
    nameSpan.textContent = post.name || 'PLAYER';
    left.appendChild(nameSpan);

    if (post.isAdmin) {
      const adm = document.createElement('span');
      adm.className = 'admin-badge';
      adm.textContent = 'ADMIN';
      left.appendChild(adm);
    }

    if (post.tag) {
      const tag = document.createElement('span');
      tag.className = 'rank-tag';
      tag.textContent = post.tag;
      left.appendChild(tag);
    }

    const right = document.createElement('div');
    right.style.color = 'var(--muted)';
    right.style.fontSize = '10px';
    right.textContent = formatBbsTime(post.createdAt);

    if (isBbsAdmin) {
      const delBtn = document.createElement('button');
      delBtn.className = 'px-btn pink';
      delBtn.style.padding = '1px 5px';
      delBtn.style.fontSize = '9px';
      delBtn.style.marginLeft = '4px';
      delBtn.textContent = '削除';
      delBtn.onclick = () => deleteBbsItem(encodeURIComponent(post.key));
      right.appendChild(delBtn);
    }

    head.appendChild(left);
    head.appendChild(right);
    card.appendChild(head);

    const body = document.createElement('div');
    body.className = 'bbs-body';
    body.textContent = post.text;
    card.appendChild(body);

    const foot = document.createElement('div');
    foot.style.display = 'flex';
    foot.style.justifyContent = 'flex-end';
    const repBtn = document.createElement('button');
    repBtn.className = 'px-btn';
    repBtn.style.padding = '2px 6px';
    repBtn.style.fontSize = '10px';
    repBtn.textContent = replyingToKey === post.key ? '× 閉じる' : '↩ 返信';
    repBtn.onclick = () => {
      replyingToKey = (replyingToKey === post.key) ? null : post.key;
      renderBbsList();
    };
    foot.appendChild(repBtn);
    card.appendChild(foot);

    if (post.replies && typeof post.replies === 'object') {
      const repList = Object.entries(post.replies)
        .filter(([rk, rv]) => rv && typeof rv === 'object' && rv.text)
        .map(([rk, rv]) => Object.assign({ rKey: rk }, rv))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      repList.forEach(rep => {
        const rBox = document.createElement('div');
        rBox.className = 'bbs-reply-item';

        const rHead = document.createElement('div');
        rHead.style.display = 'flex';
        rHead.style.justifyContent = 'space-between';
        rHead.style.fontSize = '10px';

        const rLeft = document.createElement('div');
        const rName = document.createElement('span');
        rName.style.color = rep.isAdmin ? 'var(--yellow)' : 'var(--green)';
        rName.style.fontWeight = 'bold';
        rName.textContent = '↳ ' + (rep.name || 'PLAYER');
        rLeft.appendChild(rName);

        if (rep.isAdmin) {
          const rAdm = document.createElement('span');
          rAdm.className = 'admin-badge';
          rAdm.textContent = 'ADMIN';
          rLeft.appendChild(rAdm);
        }

        const rRight = document.createElement('div');
        rRight.style.color = 'var(--muted)';
        rRight.textContent = formatBbsTime(rep.createdAt);

        if (isBbsAdmin) {
          const rDel = document.createElement('button');
          rDel.className = 'px-btn pink';
          rDel.style.padding = '0px 4px';
          rDel.style.fontSize = '9px';
          rDel.style.marginLeft = '4px';
          rDel.textContent = '削除';
          rDel.onclick = () => deleteBbsItem(encodeURIComponent(post.key) + '/replies/' + encodeURIComponent(rep.rKey));
          rRight.appendChild(rDel);
        }

        rHead.appendChild(rLeft);
        rHead.appendChild(rRight);
        rBox.appendChild(rHead);

        const rText = document.createElement('div');
        rText.style.fontSize = '11px';
        rText.style.marginTop = '2px';
        rText.textContent = rep.text;
        rBox.appendChild(rText);

        card.appendChild(rBox);
      });
    }

    if (replyingToKey === post.key) {
      const form = document.createElement('div');
      form.className = 'bbs-reply-form';
      const rInp = document.createElement('input');
      rInp.id = 'bbs-reply-input';
      rInp.className = 'px-input';
      rInp.style.flex = '1';
      rInp.style.fontSize = '11px';
      rInp.maxLength = 80;
      rInp.placeholder = '返信を入力(80文字まで)...';

      const rSend = document.createElement('button');
      rSend.className = 'px-btn green';
      rSend.style.padding = '4px 8px';
      rSend.style.fontSize = '11px';
      rSend.textContent = '送信';
      rSend.onclick = () => submitBbsReply(post.key);

      form.appendChild(rInp);
      form.appendChild(rSend);
      card.appendChild(form);
    }

    listEl.appendChild(card);
  });
}
