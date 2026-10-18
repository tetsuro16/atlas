/**
 * 共有ページの文言（ja / en）
 *
 * アプリは ja / en を公開しているので、リンクを受け取る側も両方に備える
 * （行き先を共有する相手が日本語話者とは限らない）。
 *
 * ⚠ 判定は Accept-Language だけ。cookie も URL も使わない
 *   （共有リンクは未ログインで開かれる。状態を持たせない）。
 */
export type Lang = 'ja' | 'en';

/** Accept-Language から ja / en を決める。判定できなければ en */
export function pickLang(acceptLanguage: string | null): Lang {
  if (!acceptLanguage) return 'en';
  // "ja,en-US;q=0.9" のような並びの先頭の主要言語だけ見る
  const first = acceptLanguage.split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('ja') ? 'ja' : 'en';
}

export type Strings = {
  monthDays: (month: number, days: number) => string;
  lunch: string; dinner: string;
  notFoundTitle: string; notFoundSubtitle: string; notFoundHint: string;
  expiredTitle: string; expiredSubtitle: string; expiredHint: string;
  revokedTitle: string; revokedSubtitle: string; revokedHint: string;
  backHome: string;
  homeTagline: string; homeBody: string;
  homeTerms: string; homePrivacy: string; homeTokusho: string; homeSupport: string; homeContact: string;
  /** 共有ページの「自分でもつくる」導線 */
  shareInviteLead: string; shareOpenAppStore: string; shareComingSoon: string;
  shareCtaTitle: string; shareCtaBody: string; shareFooter: string;
  /** OG / <title> 用。行き先と月を言語に合わせて並べる */
  metaWhen: (destination: string, month: number) => string;
  metaFallbackTitle: string;
};

const JA: Strings = {
  monthDays: (month: number, days: number) => `${month}月 · ${days}日間`,
  lunch: 'ランチ',
  dinner: 'ディナー',
  notFoundTitle: 'プランが見つかりません',
  notFoundSubtitle: 'このリンクは存在しないか、すでに削除されています。',
  notFoundHint: 'URL が正しいか確認してください。',
  expiredTitle: 'このリンクは期限切れです',
  expiredSubtitle: '共有リンクの有効期限が過ぎています。',
  expiredHint: 'プランを共有した本人に新しいリンクを発行してもらってください。',
  revokedTitle: 'このリンクは無効化されました',
  revokedSubtitle: '共有者がリンクを無効化しました。',
  revokedHint: 'プランを共有した本人に連絡してみてください。',
  backHome: 'Atlas について',
  // トップページ
  homeTagline: '旅の天気から、着るものと行き先を決める。',
  homeBody: 'Atlas は、旅先の天気に合わせて服装と行程を組み立てる iPhone アプリです。共有されたリンクを開くと、その旅の行程をそのまま読めます。',
  homeTerms: '利用規約',
  homePrivacy: 'プライバシーポリシー',
  homeTokusho: '特定商取引法に基づく表記',
  homeSupport: 'サポート',
  homeContact: 'お問い合わせ',
  // 共有ページの導線
  shareInviteLead: '自分の旅もAtlasでつくる',
  shareOpenAppStore: 'App Storeで開く',
  shareComingSoon: 'iPhoneアプリ（近日公開）',
  shareCtaTitle: 'Atlasで旅を計画する',
  shareCtaBody: '行き先を決めると、旅程と持ち物がまとまります。',
  shareFooter: 'Atlasアプリで作成した旅行プランのスナップショットです',
  metaWhen: (d, m) => `${d} ${m}月`,
  metaFallbackTitle: 'Atlas — 旅行プラン',
};

const EN: Strings = {
  monthDays: (month: number, days: number) =>
    `${['January','February','March','April','May','June','July','August','September','October','November','December'][month - 1]} · ${days} ${days === 1 ? 'day' : 'days'}`,
  lunch: 'Lunch',
  dinner: 'Dinner',
  notFoundTitle: 'Plan not found',
  notFoundSubtitle: 'This link does not exist, or it has been deleted.',
  notFoundHint: 'Check that the URL is correct.',
  expiredTitle: 'This link has expired',
  expiredSubtitle: 'The sharing link is past its expiry date.',
  expiredHint: 'Ask the person who shared it for a new link.',
  revokedTitle: 'This link was turned off',
  revokedSubtitle: 'The person who shared it has disabled the link.',
  revokedHint: 'Get in touch with them if you still need it.',
  backHome: 'About Atlas',
  homeTagline: 'Decide what to wear and where to go, from the weather where you are going.',
  homeBody: 'Atlas is an iPhone app that builds your clothing and your itinerary around the weather at your destination. Open a shared link and you can read that trip exactly as it was planned.',
  homeTerms: 'Terms of Service',
  homePrivacy: 'Privacy Policy',
  homeTokusho: 'Specified Commercial Transactions',
  homeSupport: 'Support',
  homeContact: 'Contact',
  shareInviteLead: 'Plan your own trip with Atlas',
  shareOpenAppStore: 'Open in the App Store',
  shareComingSoon: 'iPhone app — coming soon',
  shareCtaTitle: 'Plan a trip with Atlas',
  shareCtaBody: 'Pick a destination and Atlas lays out the itinerary and what to pack.',
  shareFooter: 'A snapshot of a trip planned in the Atlas app',
  metaWhen: (d, m) => `${d}, ${['January','February','March','April','May','June','July','August','September','October','November','December'][m - 1]}`,
  metaFallbackTitle: 'Atlas — Travel plan',
};

export function strings(lang: Lang): Strings {
  return lang === 'ja' ? JA : EN;
}

/** アプリの v1.1 light palette（atlas-app/lib/v11.ts）と同じ値 */
export const C = {
  canvas: '#FBF9F6',
  sheet: '#FFFFFF',
  ink: '#14161A',
  inkSub: '#565C65',
  inkFaint: '#6C7178',
  line: 'rgba(20,22,26,0.09)',
  accentText: '#2B5FC7',
  accentSoft: '#E5EEFD',
} as const;
