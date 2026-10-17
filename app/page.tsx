/**
 * Atlas — トップ
 *
 * 🔴 ここは以前 create-next-app 由来の天気プロトタイプ（Open-Meteo を直接叩く
 *   329 行のデモ）だった。共有リンクのエラーページから「トップへ戻る」で
 *   そこへ着地し、いまの Atlas とは別物の画面が公開されていた。
 *
 * 置き換えの方針: 共有ページ（app/plan/[token]）と同じ palette・同じ字送りで、
 * 「Atlas とは何か」と規約・問い合わせだけを置く。アプリの機能は web で再現しない。
 */
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { pickLang, strings, C } from '@/lib/strings';

export const metadata: Metadata = {
  title: 'Atlas',
  description: 'Weather-aware travel planning for iPhone.',
};

export default async function Home() {
  const lang = pickLang((await headers()).get('accept-language'));
  const s = strings(lang);

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-6 py-16"
      style={{ backgroundColor: C.canvas }}
    >
      <div className="w-full max-w-[560px]">
        <p className="text-[13px] font-semibold tracking-tight" style={{ color: C.inkFaint }}>
          Atlas
        </p>
        <h1
          className="mt-3 text-[26px] font-bold leading-[1.35] tracking-tight"
          style={{ color: C.ink }}
        >
          {s.homeTagline}
        </h1>
        <p className="mt-4 text-[14.5px] leading-[1.75]" style={{ color: C.inkSub }}>
          {s.homeBody}
        </p>

        {/* ⚠ terms / privacy の HTML はリポジトリ直下にあるが public/ に無く、
            いまの配信では 404 になる。死んだリンクを置かないので、ここでは出さない
            （App Store 提出までに配信先を決める。別件） */}
        <div
          className="mt-10 border-t pt-6 text-[13.5px]"
          style={{ borderColor: C.line }}
        >
          <a href="mailto:atlas.app.support@gmail.com" className="underline underline-offset-2" style={{ color: C.accentText }}>
            {s.homeContact}
          </a>
        </div>
      </div>
    </main>
  );
}
