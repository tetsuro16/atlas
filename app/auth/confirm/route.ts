// A standalone, QA-only document. No shared Next.js layout, trackers, cookies,
// service role key, session persistence or user-supplied redirect destinations.
import { randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function GET(request: Request) {
  const host = request.headers.get('host')?.toLowerCase();
  const qa = 'atlas-share-qa.vercel.app';
  const branch = process.env.VERCEL_BRANCH_URL;
  const allowedBranch = branch && branch.startsWith('atlas-share-qa-git-feature-share-qa-') &&
    branch.endsWith('.vercel.app') && process.env.VERCEL_GIT_COMMIT_REF === 'feature/share-qa';
  if (host !== qa && !(allowedBranch && host === branch)) {
    return new Response('Not found', { status:404, headers:{'Cache-Control':'no-store'} });
  }
  const nonce = randomBytes(24).toString('base64');
  const csp = [
    "default-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'none'",
    "connect-src https://mxakvinusbknsvsdwbvx.supabase.co",
    "script-src 'nonce-" + nonce + "'", "style-src 'nonce-" + nonce + "'",
  ].join('; ');
  return new Response(page.replaceAll('__NONCE__',nonce), {headers:{
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'private, no-store, max-age=0',
    'Content-Security-Policy':csp,
    'Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY',
    'X-Robots-Tag':'noindex, nofollow, noarchive',
    'Cross-Origin-Opener-Policy':'same-origin',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  }});
}

// Public browser key for the QA project only.
const page = String.raw`<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Atlas Team QA · メールの確認</title>
<script nonce="__NONCE__">
'use strict';
(function () {
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const invalid = [hash, query].some(p => p.has('error') || p.has('error_code') || p.has('error_description'));
  let access = hash.get('access_token');
  const intent = hash.get('type');
  const unique = hash.getAll('access_token').length === 1 && hash.getAll('type').length === 1;
  hash.delete('access_token');
  hash.delete('refresh_token');
  try { history.replaceState(null, '', location.pathname); } catch { access = null; }
  const base = 'https://mxakvinusbknsvsdwbvx.supabase.co/auth/v1/';
  const key = 'sb_publishable_sABp2OZVt4zbP1ujCOXPZQ_5KvwuYFH';
  const api = (path, method, data) => fetch(base + path, {
    method, cache: 'no-store', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { apikey: key, Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
    keepalive: path.startsWith('logout'),
  });
  document.addEventListener('DOMContentLoaded', async () => {
    const byId = id => document.getElementById(id);
    const form = byId('reset'), first = byId('password'), second = byId('repeat');
    const save = byId('save'), message = byId('error'), again = byId('retry');
    let person, timer, pending = false, finished = false, until;
    function show(title, note, status) {
      byId('title').textContent = title;
      byId('note').textContent = note;
      byId('mark').textContent = status;
      document.title = 'Atlas · ' + title;
    }
    function clear() { first.value = ''; second.value = ''; }
    function release() {
      if (access && person) void api('logout?scope=local', 'POST').catch(() => {});
      person = null;
      access = null;
      clear();
      clearTimeout(timer);
      finished = true;
    }
    function end(title, note, icon) {
      release();
      form.hidden = again.hidden = true;
      byId('open').hidden = false;
      show(title, note, icon);
    }
    const expired = () => end('リンクを確認してください', '有効期限が切れたか、使用済みの可能性があります。登録済みならログインを、再設定なら最新のメールをお試しください。', '!');
    window.addEventListener('pagehide', release);
    window.addEventListener('pageshow', e => { if (e.persisted) expired(); });
    if (invalid || !unique || !access || !['signup','recovery'].includes(intent)) {
      if (!invalid && !access && !intent) end('メールから開いてください', 'Atlas Team QAで届いた最新の確認メールか、パスワード再設定メールのリンクを開いてください。', 'i');
      else expired();
      return;
    }
    async function check() {
      if (pending || finished) return;
      pending = true;
      again.hidden = true;
      show('確認しています', 'このままお待ちください。', '…');
      try {
        const res = await api('user', 'GET');
        if (finished) return;
        if (res.status >= 500 || res.status === 429) throw Error();
        if (!res.ok) return expired();
        const u = await res.json();
        if (finished) return;
        if (!u.id || !u.email_confirmed_at || u.is_anonymous) return expired();
        person = u.id;
        if (intent === 'signup') return end('登録が完了しました', 'Atlas Team QAに戻り、登録したメールアドレスとパスワードでログインしてください。', '✓');
        const mask = typeof u.email === 'string' && u.email.includes('@') ? u.email.slice(0,1) + '•••@' + u.email.split('@').pop() + ' の' : '';
        show('パスワードの再設定', mask + '新しいパスワードを入力してください。', '↻');
        until = Date.now() + 600000;
        timer = setTimeout(() => { if (!pending) expired(); },600000);
        form.hidden = false;
      } catch {
        if (finished) return;
        show('通信を確認してください', '接続が戻ったら、もう一度お試しください。', '!');
        again.hidden = false;
      } finally { pending = false; }
    }
    again.addEventListener('click', check);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (finished || pending || !person || intent !== 'recovery') return;
      if (Date.now() >= until) return expired();
      message.textContent = '';
      if (first.value.length < 6) { message.textContent = '6文字以上で入力してください。'; return; }
      if (first.value !== second.value) { message.textContent = 'パスワードが一致しません。'; return; }
      pending = save.disabled = first.disabled = second.disabled = true;
      save.textContent = '保存しています…';
      try {
        const res = await api('user', 'PUT', {password:first.value});
        if (finished) return;
        if (res.status === 401 || res.status === 403) return expired();
        if (res.status >= 500) throw Error();
        const result = await res.json().catch(() => ({}));
        if (finished) return;
        if (res.ok && result.id === person) return end('保存しました', 'Atlas Team QAに戻り、新しいパスワードでログインしてください。', '✓');
        if (res.ok) return expired();
        if (res.status === 429) message.textContent = '少し時間をおいてお試しください。';
        else if (result.code === 'same_password') message.textContent = '以前と異なるパスワードにしてください。';
        else message.textContent = '別の長いパスワードでお試しください。';
      } catch {
        if (!finished) message.textContent = '保存結果を確認できませんでした。接続を確認して再試行するか、アプリでログインをお試しください。';
      } finally {
        pending = save.disabled = first.disabled = second.disabled = false;
        save.textContent = '保存する';
        if (!finished && Date.now() >= until) expired();
      }
    });
    await check();
  }, {once:true});
})();
</script>
<style nonce="__NONCE__">
:root{font:16px/1.65 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;color:#14233f;background:#f4f8ff}
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:28px 16px;background:radial-gradient(ellipse at 82% 8%,#b8deff,transparent 59%),linear-gradient(165deg,#deedff,#f7faff 77%)}main{width:min(100%,410px);min-width:0}header{display:flex;align-items:center;justify-content:space-between;padding:0 6px 20px}strong{font-size:32px;letter-spacing:-1.5px;color:#0e48ab}small{color:#405776;font-weight:600;letter-spacing:.05em}
section{background:white;border-radius:26px;padding:clamp(20px,6vw,32px);box-shadow:0 15px 50px #1a4a9418;overflow-wrap:anywhere}
#mark{display:grid;place-items:center;background:#e9f2ff;color:#0759df;border-radius:50%;width:52px;height:52px;font:700 29px/1 sans-serif}
h1{font-size:clamp(19px,5.5vw,24px);line-height:1.45;margin:19px 0 8px;letter-spacing:-.04em}p{color:#475e7f;margin:0;font-size:15px}label{display:block;font-size:14px;margin-top:15px;font-weight:600}
input,button,a{appearance:none;display:block;font:inherit;border-radius:14px;width:100%;padding:13px 14px}input{border:1px solid #c5d4e9;background:#f8fbff;color:inherit;margin-top:5px}button,a{border:0;background:#0759df;color:white;cursor:pointer;text-align:center;font-weight:700;text-decoration:none;margin-top:22px}button:disabled{opacity:.65}button:active,a:active{background:#053f9b}#error{color:#b62535;margin-top:10px;font-size:14px}[hidden]{display:none!important}footer{font-size:13px;color:#455d7d;margin:16px 8px;line-height:1.7}
@media(prefers-color-scheme:dark){body{background:linear-gradient(165deg,#123667,#0e1729);color:#edf4ff}section{background:#192842}small,footer,p{color:#c0cfe6}strong{color:#a4d1ff}input{background:#111c31;border-color:#536480}#error{color:#ffafb1}}
</style>
</head>
<body>
<main>
<header><strong>Atlas</strong><small>Team QA</small></header>
<section>
<div id="mark" aria-hidden="true">…</div>
<div role="status" aria-live="polite"><h1 id="title">メールの確認</h1><p id="note">確認しています…</p></div>
<noscript>JavaScriptを有効にして、メールのリンクを開き直してください。</noscript>
<form id="reset" hidden method="post" autocomplete="off">
<label>新しいパスワード<input type="password" id="password" autocomplete="new-password" required></label>
<label>もう一度入力<input type="password" id="repeat" autocomplete="new-password" required></label>
<p role="alert" id="error"></p>
<button type="submit" id="save">保存する</button>
</form>
<button hidden id="retry">もう一度確認する</button>
<a hidden id="open" href="atlasteamqa://login?mailDone=1">Atlasに戻る</a>
</section>
<footer>ボタンで戻れない場合は、Atlas Team QAを直接開いてください。</footer>
</main>
</body></html>
`;
