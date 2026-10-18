/**
 * Atlas — Shared Plan Web Viewer
 *
 * Server Component: fetches shared plan via service_role (bypasses RLS).
 * The anon client cannot read shared_plans — only the owner can.
 * This page uses the service_role key to look up by share_token.
 *
 * ⚠ 見せるのは「その旅程そのもの」だけ（P3.3.2）。
 *   共有相手が知りたいのは、どこへ、いつ、何時に、どこへ行くか。
 *   マッチ度・ハイライト・AI の解説文は共有相手の役に立たず、
 *   「AI が作った旅程」の見た目を強くするだけなので出さない。
 * ⚠ activity.tips / transport は出さない。
 *   Atlas は Routes API を使っておらず、移動手段・所要時間を保証できない。
 *   保存済みの古い payload にも残っているので、**受け手側でも描かない**。
 * ⚠ 見た目はアプリ（P2.1 Trip Overview / P3 Day Detail）に合わせる。
 *   明るい面・細いヘアライン・落ち着いた文字色。色で飾らない。
 */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { supabaseAdmin, type SharedPlanRow, type TripDayPlan } from '@/lib/supabase-server';
import { pickLang, strings, C, type Lang } from '@/lib/strings';

/**
 * 🔴 App Store の URL は env でだけ渡す（`NEXT_PUBLIC_APP_STORE_URL`）。
 *   以前はここに `id0000000000` のプレースホルダが直書きされていて、
 *   production の共有ページが**存在しない App Store ページ**へのリンクを
 *   全員に出していた。App Store の ID が決まるまでリンクを張らない
 *   （未設定なら「近日公開」とだけ出す）。
 */
const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || null;

// palette と文言は lib/strings.ts（トップページと共有）

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const s = strings(pickLang((await headers()).get('accept-language')));
  const { data } = await supabaseAdmin
    .from('shared_plans')
    // 🔴 ページ本体と同じ 3 つの条件で判定する。`is_active` だけを見ていた頃は、
    //   期限切れのリンクでも <title> と OG に行き先・プラン名が出ていた
    //   （本文は「期限切れ」と出しているのに、タイトルだけ中身を漏らす）。
    .select('plan_data, destination, month, is_active, revoked_at, expires_at')
    .eq('share_token', token)
    .maybeSingle<SharedPlanRow>();

  const readable =
    !!data &&
    data.is_active &&
    !data.revoked_at &&
    (!data.expires_at || new Date(data.expires_at) >= new Date());

  if (!data || !readable) return { title: s.metaFallbackTitle };
  const plan = data.plan_data;
  const description = `${s.metaWhen(data.destination, data.month)} · ${plan.tagline}`;
  return {
    title: `${plan.name} — Atlas`,
    description,
    openGraph: { title: `${plan.name} — Atlas`, description },
  };
}

export default async function SharedPlanPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  // 共有リンクは未ログインで開かれる。言語は Accept-Language だけで決める
  const lang = pickLang((await headers()).get('accept-language'));
  const s = strings(lang);

  const { data, error } = await supabaseAdmin
    .from('shared_plans')
    .select('*')
    .eq('share_token', token)
    .maybeSingle<SharedPlanRow>();

  // トークンが存在しない
  if (error || !data) {
    return (
      <ErrorPage lang={lang} title={s.notFoundTitle} subtitle={s.notFoundSubtitle} hint={s.notFoundHint} />
    );
  }

  // 期限切れ
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return (
      <ErrorPage lang={lang} title={s.expiredTitle} subtitle={s.expiredSubtitle} hint={s.expiredHint} />
    );
  }

  // 無効化済み
  if (!data.is_active || data.revoked_at) {
    return (
      <ErrorPage lang={lang} title={s.revokedTitle} subtitle={s.revokedSubtitle} hint={s.revokedHint} />
    );
  }

  const plan = data.plan_data;
  const dates = s.monthDays(data.month, plan.days.length);

  return (
    <div className="min-h-screen" style={{ backgroundColor: C.canvas }}>
      {/* 共有先はほぼスマートフォン。読み幅を決めて中央に置く */}
      <div className="mx-auto w-full max-w-[640px] px-5">
        {/* ── 1. どんな旅か ──
            行き先 → 日程 → 行程名。飾りを挟まずに行程へ続ける */}
        <header className="pt-9 pb-1">
          <p className="text-[13px] font-semibold tracking-tight" style={{ color: C.inkFaint }}>
            Atlas
          </p>
          <h1
            className="mt-4 text-[26px] font-bold leading-tight tracking-tight"
            style={{ color: C.ink }}
          >
            {data.destination}
          </h1>
          <p className="mt-1.5 text-[14px]" style={{ color: C.inkSub }}>
            {dates}
          </p>
          {!!plan.name && (
            <p className="mt-0.5 text-[13.5px]" style={{ color: C.inkFaint }}>
              {plan.name}
            </p>
          )}
        </header>

        {/* ── 2. 小さな導線 ──
            長い旅程では最後まで行かない人がいるので上にも置く。
            ただし旅程より目立たせない（1 行のリンクに留める） */}
        <div
          className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-b py-3"
          style={{ borderColor: C.line }}
        >
          <span className="text-[13px]" style={{ color: C.inkSub }}>
            {s.shareInviteLead}
          </span>
          {APP_STORE_URL ? (
            <a
              href={APP_STORE_URL}
              className="text-[13px] font-semibold underline underline-offset-2"
              style={{ color: C.accentText }}
            >
              {s.shareOpenAppStore}
            </a>
          ) : (
            <span className="text-[13px] font-semibold" style={{ color: C.inkFaint }}>
              {s.shareComingSoon}
            </span>
          )}
        </div>

        {/* ── 3. 旅程 ── */}
        <div className="pt-2 pb-10">
          {plan.days.map((day: TripDayPlan) => (
            <DaySection
              key={day.day}
              day={day.day}
              // ⚠ day をそのまま渡さない。描画しなくても RSC のペイロードに
              //   tips / dayTips が載ってブラウザまで届く。使う値だけを渡す。
              activities={(day.activities ?? []).map(a => ({
                time: a.time, name: a.name, duration: a.duration,
              }))}
              lunch={day.lunch}
              dinner={day.dinner}
              lang={lang}
            />
          ))}
        </div>

        {/* ── 4. 最後の導線 ── */}
        <div
          className="rounded-2xl border px-5 py-6 text-center"
          style={{ borderColor: C.line, backgroundColor: C.sheet }}
        >
          <p className="text-[15.5px] font-bold" style={{ color: C.ink }}>
            {s.shareCtaTitle}
          </p>
          <p className="mt-1 text-[13px] leading-relaxed" style={{ color: C.inkSub }}>
            {s.shareCtaBody}
          </p>
          {APP_STORE_URL ? (
            <a
              href={APP_STORE_URL}
              className="mt-4 inline-block rounded-full px-6 py-3 text-[14px] font-bold"
              style={{ backgroundColor: C.accentSoft, color: C.accentText }}
            >
              {s.shareOpenAppStore}
            </a>
          ) : (
            <p className="mt-4 text-[13px] font-semibold" style={{ color: C.inkFaint }}>
              {s.shareComingSoon}
            </p>
          )}
        </div>

        <p className="py-8 text-center text-[11.5px]" style={{ color: C.inkFaint }}>
          {s.shareFooter}
        </p>
      </div>
    </div>
  );
}

/**
 * 1 日ぶんの予定。
 *
 * カードで括らず、日付の見出しと縦に並ぶ予定だけにする（アプリの Day Detail と同じ考え方）。
 * 出すのは時刻・名前・滞在時間・食事まで。AI の解説文（dayTips）や
 * 施設ごとの tips は出さない。
 */
function DaySection({
  day, activities, lunch, dinner, lang,
}: {
  day: number;
  activities: { time: string; name: string; duration: string }[];
  lunch?: string;
  dinner?: string;
  lang: Lang;
}) {
  const s = strings(lang);
  return (
    <section className="pt-7">
      <h2 className="text-[17px] font-bold tracking-tight" style={{ color: C.ink }}>
        Day {day}
      </h2>

      <div className="mt-2">
        {activities.map((act, i) => (
          <div
            key={i}
            className="flex items-baseline gap-3 border-t py-3"
            style={{ borderColor: C.line }}
          >
            <span
              className="w-[46px] shrink-0 text-[12px] font-semibold tabular-nums"
              style={{ color: C.inkFaint }}
            >
              {act.time}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15.5px] font-semibold leading-snug" style={{ color: C.ink }}>
                {act.name}
              </p>
              {!!act.duration && (
                <p className="mt-0.5 text-[12.5px]" style={{ color: C.inkFaint }}>
                  {act.duration}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {(lunch || dinner) && (
        <div
          className="flex flex-wrap gap-x-8 gap-y-2 border-t pt-3"
          style={{ borderColor: C.line }}
        >
          {lunch && (
            <div>
              <p className="text-[11.5px]" style={{ color: C.inkFaint }}>{s.lunch}</p>
              <p className="mt-0.5 text-[14px]" style={{ color: C.inkSub }}>{lunch}</p>
            </div>
          )}
          {dinner && (
            <div>
              <p className="text-[11.5px]" style={{ color: C.inkFaint }}>{s.dinner}</p>
              <p className="mt-0.5 text-[14px]" style={{ color: C.inkSub }}>{dinner}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ErrorPage({ lang, title, subtitle, hint }: {
  lang: Lang; title: string; subtitle: string; hint?: string;
}) {
  // 🔴 以前の href="/" は create-next-app 由来の天気プロトタイプに着地していた。
  //   いまの `/` は共有ページと同じ見た目の Atlas の案内なので、そのままでよい。
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
      style={{ backgroundColor: C.canvas }}
    >
      <p className="text-[13px] font-semibold tracking-tight" style={{ color: C.inkFaint }}>
        Atlas
      </p>
      <h1 className="mt-3 text-[19px] font-bold tracking-tight" style={{ color: C.ink }}>
        {title}
      </h1>
      <p className="mt-2 text-[14px]" style={{ color: C.inkSub }}>{subtitle}</p>
      {hint && <p className="mt-1 text-[12.5px]" style={{ color: C.inkFaint }}>{hint}</p>}
      <a
        href="/"
        className="mt-8 text-[13.5px] font-semibold underline underline-offset-2"
        style={{ color: C.accentText }}
      >
        {strings(lang).backHome}
      </a>
    </div>
  );
}
