# 承認済み LP HTML から Next.js・Astro・React・Tailwind CSS への本番移植規約

`landing-humanizer` で新規作成やトップページの全面リニューアル（`full` モード）を行うときは、対象リポジトリが Next.js・Astro・React・Vue・Tailwind CSS で構築されていても、必ず最初に依存ゼロの単一 HTML で台本（`BRIEF.md`）、3案比較、全章実装、34 規則の静的検査（`landing-humanizer-check.mjs` `FAIL 0`）を完了させる（トップページ側で `:root` `--lp-*` トークンと共通ヘッダー・フッターが確立済みのサイトに下層ページを追加・再構築するときは、単一 HTML `.lh-work/<slug>-spec.html` で引き算と第4役の敵対的検収を終えてから移植する `references/unslop-audit.ja.md` の **`subpage` モード** を、章レイアウトがそのまま使える既存ルートの外科的修正には **`polish` モード** を使う）。最終 HTML（`full` の `index.html` または `subpage` の `Gate 1` 通過済み `.lh-work/<slug>-spec.html`）が承認された後に、採寸トークンの精度を丸めず、未移行ルートへ影響を出さず、テンプレスロップへ劣化させないまま本番フレームワークへ 1:1 で実装する手順をここに定める。

## 1. `full` 構築時の二段階進行と下層ページ向け `subpage` 短縮経路

1. **「React / Next.js リポジトリだから HTML スキルは対象外」と判断してスキップしない。** 台本やカタログパーツへの対応付けを省いて依頼文からいきなり JSX と Tailwind クラス列を書き起こすと、学習データ内の典型的な SaaS LP テンプレート（`max-w-7xl grid-cols-3 rounded-2xl shadow-lg bg-gradient-to-r py-20`）や第2世代スロップ（左太線つきの要約囲み枠、全リンクへの `<ArrowUpRight />` 添付、数値台帳直上の重複要約箱）へ引き戻される。
2. **第1段階（`full` 構築時の単一 HTML での設計・比較・検収）を完了する。** 新規作成やトップページ全面刷新では、アプリのルーター外に作業ディレクトリ（例として `.lh-work/output/` や `mocks/`）を切り、`BRIEF.md`、`BRIEF.review.html`、第1パスの `preview-a/b/c.html`、第2パスの `index.html` を作る。既存の本番ルートを置き換える場合は、着手前に `node <skill-dir>/references/scripts/wiring-check.mjs extract <route-dir> --out .lh-work/before-wiring.json` で現行のリンク、フォーム項目、テスト属性を記録しておく。`landing-humanizer-check.mjs`（動画を含む場合は `video-humanizer-check.mjs`）を `FAIL 0` で通し、1440px と 390px の実画面で利用者の合意を取る。
3. **第2段階（承認済み単一 HTML `index.html` または `subpage` の `.lh-work/<slug>-spec.html` からの 1:1 本番移植）へ進む。** 承認済みの単一 HTML を視覚・組版の基準ファイルとし、原稿や飾りを勝手に足さずトークン、章コンポーネント、画像・映像、対話部品を本番ルートへ 1:1 で移植する。すでに `globals.css` の `:root` `--lp-*` トークンと共通 `<SiteHeader>`（`C08` / `C11`）・`<SiteFooter>`（`C09` / `C10`）が確立済みのサイトで下層ページ（`/services`・`/cases`・`/company`・`/media` 等）を組む **`subpage` モード**（`references/unslop-audit.ja.md` 1節）では、第1段階の4問ヒアリング・3案比較ボード・動画絵コンテだけを省略し、役割分担（Web ディレクターのカタログパーツ対応表、コピーライターの `COPY-<slug>.md`、デザイナーの単一 HTML `.lh-work/<slug>-spec.html` での `1440×900` 引き算、および `references/adversarial-evaluator.ja.md` の敵対的検収官 `Gate 1` `VERDICT: PASS`）を通したうえで、各 `<section data-part="<ID>">` の構造 CSS を同階層の CSS Modules（`*.module.css`）または Astro `<style>` へ 1:1 で移植する。

### `DESIGN.md` のルート種別契約（`site-unified` と `standalone-lp`）

複数ページの Next.js・Astro リポジトリでは、企業・ブランド下層ルートの統一性とキャンペーン単体 LP の例外範囲をリポジトリの `DESIGN.md` 1箇所で宣言する。

```markdown
## ルート種別契約（`landing-humanizer`）
- 旗艦参照ルート: `/`（参照スライス: `.lh-work/top-slices/`、トークン正本: `app/globals.css` `:root` `--lp-*`）
- `site-unified`（既定のサイト共通系・トップページを100%継承）: `/services`, `/cases`, `/company`, `/media`, `/contact`
  - 見出し言語と無言規約: 英語単独 `<h2>`（`Overview`, `Career`, `Practice`, `Contact`）、直下の説明 `<p>` なし
  - 外部・SNS リンク部品: アイコン単独の共通 `<LinkedInIcon />` / `<GitHubIcon />`（`aria-label` 指定、表示文字なし）
- `standalone-lp`（明示軸のみ例外許可・15項目スロップ減点基準は100%適用）:
  - `/lp/enterprise-audit`: 日本語の便益訴求 `<h1>`/`<h2>` を許可、メガナビなしの最小 LP ヘッダー、`--brand-accent: #B91C1C`
```

## 2. トークン接続と Tailwind・shadcn 共存時の段階移行隔離

1. **`globals.css` には `:root` の `--lp-*`・`--brand-*` カスタムプロパティだけを置く。** 承認済み HTML の `:root { ... }` ブロック（`TOKENS:BEGIN` から `TOKENS:END` まで。`--brand-*` 上書きや明暗反転用の変数を含む）だけを `app/globals.css` や `src/styles/global.css` へ転記する。複数ページの段階移行中に、単一 HTML モックの `body`、`h1, h2, h3`、`ul, ol`、`.container`、全称セレクタ `*` の `prefers-reduced-motion` リセットを `globals.css` へそのまま流し込むと、未移行の下層ページの表示が崩れ、Tailwind 標準の `1400px` `.container` とも衝突する。ベース文字組やコンテナ幅、動きを止める規則はページ外枠クラス（`.lpRoot`）または章ごとの CSS Modules に閉じ込める。
2. **shadcn/ui（`html.dark` と `@layer base`）との共存時は CSS Modules 側で `border-color: var(--lp-border)` を明示する。** Tailwind v3/v4 と shadcn/ui を併用するリポジトリでは、`html.dark` 変数と `@layer base { * { @apply border-border; } }` が全要素に当たっている。CSS Modules で `1px` 細線を引くときは `border-color: var(--lp-border)` を明示宣言（または `border` / `border-top` / `border-bottom` 一括指定に `var(--lp-border)` を含めて記述）し、`@layer base` による枠線色の上書きを防ぐ。`--lp-*` の色や細線、`clamp()` の字寸段階を Tailwind 標準の `gray` / `slate` や余白クラスへ丸め直してはならない。

### フォント変数のスコープ（`<html>` への `next/font` 付与または Astro 設定）

`next/font` の `${font.variable}` クラスは `<body>` ではなく必ず `<html>`（`<html lang={locale} className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}>`）へ付与する。`--lp-font-display: var(--font-...)` は `:root`（すなわち `<html>`）で宣言されるため、`<body>` 側に `${font.variable}` を付けると `:root` 時点でフォント変数が解決できずシステムフォントへ落ちてしまう。

### Tailwind CSS v4（`@theme`）と v3（`tailwind.config`）

```css
/* globals.css — :root の --lp-* 変数宣言と @theme 対応付けのみを置き、要素タグや .container のリセットは書かない */
@theme inline {
  --color-lp-bg: var(--lp-bg);
  --color-lp-bg-alt: var(--lp-bg-alt);
  --color-lp-surface: var(--lp-surface);
  --color-lp-surface-elevated: var(--lp-surface-elevated);
  --color-lp-ink: var(--lp-ink);
  --color-lp-ink-secondary: var(--lp-ink-secondary);
  --color-lp-border: var(--lp-border);
  --color-brand-accent: var(--brand-accent);
  --font-display: var(--lp-font-display);
  --font-sans: var(--lp-font-sans);
  --font-mono: var(--lp-font-mono);
}
```

Tailwind v3 の場合は `tailwind.config.{js,ts}` の `theme.extend.colors` と `theme.extend.fontFamily` から同じ `var(--lp-*)` を参照させる。

## 3. 章単位のコンポーネント分割と組版 CSS の保持

1. **章および `[data-part]` の区切りでコンポーネントを分割する。** `SiteHeader`・`HeroSection`・`ServicesSection`・`WorksSection`・`OpenSourceSection`・`PrincipalSection`・`ContactSection`・`SiteFooter` のように章単位で切り出し、各カードが完全に同じ構造を持つ一覧（支援事例・年表・FAQ 等）だけを型付きデータ配列にする。
2. **エディトリアル組版の CSS を無理に長い Tailwind クラス列へ崩さない。** 外側の縦英字背表紙と断ち切り配置（`V13`・`V16`）、L字切り欠きベントー（`U14`）、すりガラスやライブプレビュー付きメガヘッダー（`C08`・`C11`）、スクロール・文字演出（`X01`〜`X09`）、白黒反転セクションは、20 個以上の Tailwind クラスへ置き換えると比率と余白が崩れる。
   - **Astro** では、各パーツの構造 CSS を `.astro` ファイル内のスコープ付き `<style>` に `var(--lp-*)` のまま収める。
   - **Next.js / React** では、各章の構造 CSS を同階層の CSS Modules（`HeroSection.module.css` 等）に `var(--lp-*)` のまま保持し、Tailwind は外枠の配置やトークン接続済みクラスだけに使う。なお Tailwind CSS v3 環境で PostCSS に `tailwindcss/nesting` が入っていない場合は、ビルド時の PostCSS 警告を避けるため `.module.css` 内では `&` ネストを使わず `.card:hover` のように平展開で書く。

## 4. Radix 直結・動画再生契約・複数ルート共通ヘッダーの極性制御

1. **`components/ui/*` の shadcn ラッパーを通さず `@radix-ui/*` プリミティブへ直結する。** 事例詳細モーダル、メガドロップダウン、`[data-ui-preview]` のタブ切替、FAQ 開閉は `@radix-ui/react-dialog`・`@radix-ui/react-navigation-menu`・`@radix-ui/react-tabs`・`@radix-ui/react-accordion` を直接読み込み、章の CSS Modules（`var(--lp-*)`）で装飾する。`components/ui/dialog.tsx` 等の shadcn ラッパーを挟むと、固定の余白や角丸、背景アニメーション、重複する `×` 閉じるボタンが注入され、事例ドシエの細線組版や `12px` 透明 `::before` ホバーブリッジ、`250ms` のホバー・クリック競合ガードが崩れる。
2. **承認済みモックの `<video>` 再生契約を一字一句そのまま引き継ぐ。** すべてのヒーロー `<video>` に機械的に `loop` を付けてはならない。承認済み HTML の再生仕様を確認し、次のとおり区別して移植する。
   - **環境ループ映像（`H04`、`X05`、`X07` 等）** は `autoplay muted loop playsinline preload="metadata" poster="..."` と `[data-video-toggle]` の一時停止切替を維持する。
   - **1回再生のシネマ演出（`S10` の開口部通り抜け、`X09` の導入から待機への切替等）** はモックに合わせて `loop` を省き、最終フレームで静止させたうえで `[data-video-toggle]`（`aria-pressed` / `aria-label`）からの再再生に対応させ、再生開始のもたつきを防ぐため `preload="auto"` を指定する。`prefers-reduced-motion: reduce` 時は自動再生せず静止ポスターを表示する。
3. **単一ページ用フロートヘッダー（`C08` / `C11`）を複数ルート共通の `<SiteHeader>` へ適応させる。**
   - ヒーローへ重ねる負の下マージン（`margin-bottom: calc(var(--hdr-h) * -1)`）は全面ヒーローを持つルート（`/` 等）だけに限定し、下層ページ（`/services`・`/cases`・`/contact` 等）では通常の `position: sticky; top: 0` フローで配置する。
   - 白地で始まる下層ページでは初期の明暗極性（ライト地用の濃色文字・濃色ロゴ）を SSR 時点で確定させ、ハイドレーション前の白文字消失を防ぐ。
   - スクロール連動の明暗判定はページ全体の `[data-surface]` ではなく `main [data-surface]` のみを監視対象に絞り、画面下部に入った暗い `<footer>`（`data-surface="dark"`）に反応して白地下層ページのヘッダーが反転する誤動作を防ぐ。
4. **後続の PR や Issue で実装予定の未作成ルートを指す `<Link>` には `prefetch={false}` を付ける。** Next.js App Router の `<Link>` はリンクが画面内に入った時点で遷移先の RSC ペイロードを先読みするため、遷移先ルートが未作成だと `404 (Not Found)` の通信失敗とコンソールエラーが出る。対象ルートを実装する PR が入るまでは `<Link href="..." prefetch={false}>` で先読みを止め、ルート開通後に外す。

## 5. 多言語（`i18n`）対応と言語別組版スコープ

`next-intl` や Astro の多言語ルーティングへ組み込むときは、翻訳辞書と組版指定を言語ごとに分離する。

- 翻訳辞書（`messages/ja.json`、`messages/en.json`）は平文の単一文字列へ潰さず、`<span className="ib">` の文節チャンクやインラインの `<code>` を `t.rich(...)` 等で保持できる構造にする。
- `word-break: auto-phrase` は `:lang(ja)` セレクタ配下（`:lang(ja) .heading { word-break: auto-phrase; text-wrap: balance; }`）に限定し、英語ルート（`/en`）では `text-wrap: balance` のみを当てて不自然な途中改行を防ぐ。
- 英語文言は日本語より横幅が 25〜40% 伸びやすいため、`1440px` と `390px` の両方で `/en` ルートのメガメニュー、キーキャップ CTA、ベントー棚（`U14`）、`1px` 表セルに折り返し衝突やボタン欠けがないことを確かめる。

## 6. 移植時のスロップ再発防止と `public` アセット配置

1. **承認済みモックの全素材を `public/` の実パスへ漏れなく配置する。** 画像、動画、`poster.jpg` に加え、明暗切替ヘッダー用の濃色・淡色双方の公式ロゴ、白地セクション上で `filter: brightness(0)`（または濃色 `fill`）を要する白塗り支援先 SVG ロゴまで漏れなく `public/`（または `src/assets/`）へ配置し、`next/image` や `astro:assets` の `<Image />` に正確な画素数の `width`・`height` と具体的な `alt` を渡す（画面外の下層画像には `priority` を付けない）。
2. **JSX・CSS Modules・Astro 実装時に禁止スロップを再混入させない。** 案内見出しや Contact の `<h2>` 直下の説明 `<p>` や、直下の `<dl>`・数値帯と同じ数字を繰り返す導入要約箱を置かず（`eyebrow-heading-caption-sandwich`）、`.module.css` や Tailwind で `blockquote` 以外の左太線＋背景塗りの要約囲み枠を作らず（`rounded-single-side-accent-border`）、文字付きリンク・ボタンに `<ArrowRight />` や `<ArrowUpRight />` を添えず（`arrow-glyph-in-cta`）、追加読み込みボタンに `さらに表示（残り {remaining} 件）` のような残件数の括弧書きを詰め込まず（`section-footnote-disclaimer`）、フッターに住所・郵便番号・キャッチコピー文を足さず（`footer-address-or-tagline-slop`）、全面ヒーローに `820px`〜`900px` の高さ上限を掛けず（`min-height: max(620px, 100svh); min-height: max(620px, 100dvh);`）、`[data-ui-preview]` 内の CSS Grid 子要素に `min-width: 0` を残し、モバイル（`width <= 640px`）のカード・Contact 帯 CTA を `width: 100%; min-height: 48px`（アイコン操作は `44px` 以上）に保ち、PR 作成前に `#demo-controls` と `.lh-work/` の一時出力を整理する（`mocks/` を残す慣例のリポジトリを除く）。

## 7. 配線差分検証と 1440px・390px の実画面同等性検収

開発サーバーまたはプレビューサーバーを起動し、PR を開く前にソース静的検査、実ブラウザ描画検査、配線差分検査を通す。

```bash
node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir>
node <skill-dir>/references/scripts/render-check.mjs <dev-url> \
  [--settle-ms 2800] \
  --contact-sheet .lh-work/after-sheet.png \
  --slices-dir .lh-work/after-slices
node <skill-dir>/references/scripts/wiring-check.mjs compare \
  --before .lh-work/before-wiring.json \
  --after <chrome-dir> <route-dir> \
  --compare-html .lh-work/compare.html
```

あわせて `--contact-sheet` 単独ではなく `.lh-work/after-slices/` の等倍スライス（`1440×900`・`390×844`）を **第4役（独立した敵対的検収官、`references/adversarial-evaluator.ja.md` の `Gate 2`）** に渡し、次の同等性項目とともに `VERDICT: PASS` を確認する。

- 全ロケールで、明暗の面、`1px` 細線（`border-color: var(--lp-border)`）、`:root` でのフォント解決、章の上下余白（白黒反転ページでの固定ヘッダー遷移時の食い込み防止を含む）、ロゴの視認性が承認済み `index.html` と一致している。
- 既存ルート置換時にリンク、フォーム `name` / `register()`、`data-testid` の欠落が 0 件であり、`1440px`・`390px` の両方で横スクロールが 0（`documentElement.scrollWidth <= innerWidth`）、画像・動画のリンク切れが 0、コンソールエラーおよびハイドレーション警告が 0 件である。
- メガメニューのホバー・フォーカス切替、直結した Radix `<Dialog>` の開閉と ESC 閉じ、実物 UI 窓のタブ切替、1回再生またはループ動画の再再生・一時停止ボタンがマウスとキーボードの双方で動作する。
