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
