# 既存 URL とフレームワーク実装ルートのスロップ診断・修正手順

本番公開中の URL、ステージング環境、ローカル開発 URL、または既存の Next.js・Astro・React ルート（例として `https://example.com/services` や `src/app/services/page.tsx`）を対象に、AI 生成特有の配置・文字組・配色・動きの癖を検出して直すときにこの手順を使う。

## 1. 4つの参入モード（`audit`・`polish`・`subpage`・`full`）の選択基準

対象ページの状態とサイト基盤の整備状況に応じて、目的を満たす最も軽いモードを選ぶ。

- **`audit`（読み取り専用の診断）** は、リポジトリのファイルを一切書き換えず、静的検査（読み込まれる `.module.css` / `.css` を含む）の `file:line` 指摘、`1440×900` と `390×844` の実ブラウザ描画検査、コンタクトシート画像（`.lh-work/before-sheet.png`）、および推奨する最小限のモード（`polish`・`subpage`・`full`）だけを報告する。
- **`polish`（既存ルートの外科的な表層・スロップ修正）** は、既存の章レイアウト、構成順、確定済みの事実がそのまま成立している場合に選ぶ。編集に入る前に `references/landing-rules.ja.md` を必ず通読し（章の空間骨格を差し替える場合は `references/parts-index.ja.md` と対象の `references/parts/*.html` も必読とし、骨格差し替えや原稿書き換えを伴う構造的な `polish` では `.tsx` を触る前に `.lh-work/<slug>-spec.html` の引き算と第4役の検収ゲートを通す）、既存の遷移リンクやフォーム項目名、事業上の確定事実をすべて維持したまま、表層および第2世代のスロップをその場で除去する。
- **`subpage`（既存ブランドサイトにおける下層ページのカタログ再構築・新規追加）** は、トップページ側で `:root` の `--lp-*` トークン（`globals.css` / `DESIGN.md`）、共通 `<SiteHeader>`（`C08` または `C11`）、共通 `<SiteFooter>`（`C09` または `C10`）、ブランドの方向性がすでに固まっているサイトで、下層ページ（`/services`、`/cases`、`/company`、`/media`、`/contact` 等）を追加または組み直すときに選ぶ。最初に対象ルートの種別を `DESIGN.md` で確認・宣言し、旗艦トップページを100%継承する **`site-unified`（サイト共通系）** か、`DESIGN.md` 明示軸のみ例外を許しスロップ減点基準は100%適用する **`standalone-lp`（独立 LP 例外系）** かを確定させる。下層ページごとに `full`（4問のヒアリング、A/B/C 3案比較ボード、動画絵コンテ）を回すのは過剰である一方、原稿執筆・装飾の引き算・`.tsx` 実装を1つのセッションに詰め込むと TypeScript や多言語辞書・CSS Modules のコンパイル通しに追われて視覚的な引き算が抜け落ちる。そのため `subpage` ではトップページ用の企画儀式だけを省き、役割分担（Web ディレクター、コピーライター、単一 HTML `.lh-work/<slug>-spec.html` で引き算するデザイナー、独立した敵対的検収官 `Gate 1`、フレームワーク移植担当、敵対的検収官 `Gate 2`）は厳格に維持する。`references/landing-rules.ja.md`、`references/parts-index.ja.md`、採用対象の `references/parts/*.html`、および `references/adversarial-evaluator.ja.md` の通読を必須とする。
- **`full`（新規作成・トップページ全面リニューアル工程）** は、新規 LP の立ち上げや、サイト全体のストーリー順・商材の切り口・視覚設計を一から組み直す場合に選び、`SKILL.md` 本体の全工程（`BRIEF.md` の合意から進行ボード、3案 HTML 比較、`FAIL 0` と第4役の敵対的検収を通過した単一 HTML 完成、`references/framework-porting.ja.md` による本番移植まで）を通す。

### subpage モードの手順（既存ブランドサイトの下層ページ）

原稿執筆、カタログ装飾の引き算、本番 `.tsx` / `.astro` 実装を1つのセッションへ混在させてはならない。`subpage` モードでは次の4役（サブエージェントを起動できない単一エージェント環境でも、HTML 引き算と検収を終えるまで `.tsx` に触れない厳格な逐次パス）を順番どおりに実行する。

1. **第1役（Web ディレクター）がトップページ向けの企画儀式だけを省き、ルート種別とサイト共通の不変条件を固定してカタログパーツ対応表を出す。** 4問のブランドヒアリング、A/B/C 3案比較ボード、動画絵コンテは省略し、`DESIGN.md` で対象ルートが `site-unified`（標準のサイト共通系）か `standalone-lp`（独立 LP 例外系）かを確認・宣言する。章設計に入る前に旗艦トップページを確認し、`site-unified` では全項目を100%継承する（`standalone-lp` でも `DESIGN.md` 未記載の軸はすべて継承する）。`:root` `--lp-*` / `--brand-*` 変数と明暗の面切り替え間隔、共通 `<SiteHeader>`（`C08` / `C11`、下層用の通常 `sticky` フロー）と共通 `<SiteFooter>`（`C09` / `C10`）、章見出しの言語と無言規約（トップページが `Service`、`Works`、`Open Source`、`Principal`、`Contact` のような導入 `<p>` なしの英語単独見出しで統一されているなら、`site-unified` の下層ページも `会社概要`・`経歴`・`専門分野` の日本語見出しや右上埋め草リンクへ戻さず `Overview`、`Career`、`Practice`、`Focus`、`Criteria`、`Contact` の英語単独見出しに揃え、逆にトップが日本語見出しなら日本語で統一する）、外部・SNS リンク部品の流儀（トップページが `aria-label` つき単色正方形アイコンボタン `<LinkedInIcon />` / `<GitHubIcon />` を使っているなら、文字ボタンの `LinkedIn`・`GitHub` を別造りせず同じ部品を再利用する）を固定する。既存の下層ルートを置き換える場合は `wiring-check.mjs extract` で現行リンク・フォーム項目・テスト属性を記録して確定事実を整理し、`references/landing-rules.ja.md`・`references/parts-index.ja.md`・対象の `references/parts/*.html` を読んだうえで、1画面の章別カタログパーツ対応表を出力する。

   | 章 | 採用カタログパーツ ID | 空間骨格 | 視覚メディア |
   | --- | --- | --- | --- |
   | 直接の導入見開き | `H02` / `V13` | 50:50 断ち切り分割または外側縦英字の断ち切り（ページ内 `#anchor` 目次なし） | 実写写真 / 製品プレート |
   | 主要な支援事例 | `U14` / `U11` | L字切り欠きまたは面積差ベントーとアイコン単独の `.u14__go`（`aria-label` 指定） | 製品 UI / 実写写真 |
   | 事業領域と構成 | `V16` | 外側背表紙つき段違い2列の非対称ペア | 構造 SVG 図解 |
   | 会社経歴・年表 | `S09` | 細線 `<dl>` 台帳（1ページ最大1箇所、各 `<dd>` は1句に絞り直上に要約枠を置かない） | 組版と単色肖像写真 |
   | 末尾の相談導線 | `C05` / `C07` | 最小クロージング帯または斜め冊子プレートの相談見開き | 冊子ビジュアルと導線リンク |

2. **第2役（コピーライター、`copywriting-humanizer`）が `.lh-work/COPY-<slug>.md` を執筆する（省略厳禁の前提工程）。** HTML や JSX を書く前に、履歴を持たないコピーライターサブエージェント（単一セッション時は独立した原稿執筆パス）へ章対応表、確定した事業事実、`DESIGN.md` のルート種別規則（`site-unified` の英語単独見出し・無言規約、または `standalone-lp` の明示例外）を渡し、`copywriting-check.mjs` が警告 0 件で通る `.lh-work/COPY-<slug>.md` を確定させる。ディレクターや進行役が第2役（`copywriting-humanizer`）を省略し、第3役（デザイナー）に HTML 内で見出しや本文を直接作文させることは厳禁とする（AI 造語・直訳見出しの原因になり、`Gate 1` で即 `VERDICT: REJECT` となる）。また LP 本文へバックエンド内部実装の自己防衛的な免責説明（`回数制限のため、接続元IPに基づく識別子…をメモリ内で管理`、`DNS照会、TLS接続、決められたパスへのGETで確認` 等）を持ち込んではならない（法的記載が要るデータ取り扱いは `/privacy` へ分離する）。
3. **第3役（デザイナー）が単一 HTML 引き算仕様 `.lh-work/<slug>-spec.html` を組み、第4役の `Gate 1` を通過させる。** `.tsx`・`.astro`・`.module.css` に一切触れる前に、履歴を持たないデザイナーサブエージェントがサイトの `:root` `--lp-*` トークンと `COPY-<slug>.md`（独自作文せず確定原稿をそのまま配置）を取り込んだ単一 HTML `.lh-work/<slug>-spec.html`（従来の `.lh-work/subpage-mock.html` をルート単位に定式化した仕様ファイル）を `data-part="<ID>"` 付きで組み、`1440×900` でカタログ見本装飾の引き算ゲートを適用する。`full` モードが成功する理由は本番移植の前に単一 HTML で引き算を終える点にあるため、カルーセル操作のない `01 — 06` / `01 / 04` 等の範囲カウンタ（`hero-copy-and-assure-clutter`、`render-duplicate-adjacent-copy`）、ヒーローの `<form>` や主 CTA 直下に添えた1行の安心書き・安全性マイクロコピー帯（`登録不要・受動確認のみ・結果非保存 · 確認範囲と安全性` 等、`hero-copy-and-assure-clutter` および `render-hero-reassurance-clutter` で検出し、入力欄・主ボタンの下は何もない余白にする）、`<h1>` や `<h2>` 横の求められていない右上補助リンク、直後の章の `<h2>` と同じ題名を繰り返す写真下端キャプション帯（`eyebrow-heading-caption-sandwich`、`render-duplicate-adjacent-copy`）、主要根拠の数字に基づかない定型3枠の KPI 帯（`1/3 · 1/2 · ...`）をすべて削ぎ落とす。下層ページでの単調化を防ぐ4つの禁止事項として、（1）冒頭 `<h1>` セクション内へのページ内 `#anchor` 目次・索引リストの設置禁止（`hero-copy-and-assure-clutter`）、（2）3列カードを避けるために `T10` + `S09` / `T11` の横罫線行セクションばかりを並べる単調構成の禁止（`table-heavy-page-ratio`、`repeated-hairline-row-sections`、`<dl>` / `S09` 台帳は1ページ最大1箇所にとどめ、会社概要に「サービスを見る」のような埋め草リンクを足さず不要なら `T10` の右上補助リンクを省略する）、（3）順序性のない並列項目へ `01 / 02 / 03` のゼロ埋め連番を機械的に振る装飾の禁止（`repeated-hairline-row-sections`）、（4）`border-left` と背景塗りの要約囲み枠、3列カードの連打、文字付きボタンへの `<ArrowUpRight />` / `<ArrowRight />` 添付、装飾アイコン帯の禁止を徹底する。`landing-humanizer-check.mjs .lh-work/<slug>-spec.html` と `render-check.mjs .lh-work/<slug>-spec.html --slices-dir .lh-work/spec-slices` を `FAIL 0` で通したうえで、バックエンドや API 保安のコードレビューを担当していない初見来訪者視点の **第4役（独立した敵対的検収官、`references/adversarial-evaluator.ja.md` の `Gate 1`）** に `.lh-work/spec-slices/` と警告 0 件の `.lh-work/COPY-<slug>.md` を渡し、`VERDICT: PASS` が出るまで本番フレームワーク移植へ進まない。
4. **フレームワーク移植担当（`references/framework-porting.ja.md`）が本番ルートへ 1:1 移植し、第4役の `Gate 2` を通過させる。** `Gate 1` を通過した `.lh-work/<slug>-spec.html` を視覚・組版の基準ファイルとし、原稿の改変や削った装飾の再追加を一切行わずに、各 `<section data-part="<ID>">` と構造 CSS を Next.js・Astro・React コンポーネントと同階層の CSS Modules（`*.module.css`）または Astro `<style>`（`var(--lp-*)` 参照）へ 1:1 で移植する。`landing-humanizer-check.mjs --follow-imports <route-dir-or-page.tsx>`（`.tsx`、同階層の `layout.tsx`、読み込まれる `.module.css` / `.css` を検査）、既存ルート置換時の `wiring-check.mjs compare`、および `render-check.mjs --contact-sheet .lh-work/after-sheet.png --slices-dir .lh-work/after-slices` をすべて `FAIL 0` で通す。最後に `--contact-sheet` 単独ではなく `.lh-work/after-slices/` の等倍スライス（`1440×900` の `desktop-01-fold.png`、`desktop-02.png`… と `390×844` の `mobile-01-fold.png`）を **第4役（独立した敵対的検収官、`references/adversarial-evaluator.ja.md` の `Gate 2`）** に渡し、`VERDICT: PASS` を確認してから完了報告または PR 作成に進む。

### 過剰修正の抑止ガード

静的検査（`landing-humanizer-check.mjs`）と実ブラウザ描画検査（`--render` / `render-check.mjs`）の指摘がともに 0 件で、`1440px` と `390px` の視覚階層にも崩れがない場合は、コードを書き換えて差分を作らず直ちに停止する。検査通過を報告したうえで、希望があれば選べる微調整案を2〜3件示すにとどめる。

## 2. 公開 URL からローカルルートへの対応付けと事前記録

1. **リポジトリ内の対応ルートを特定する。** 渡された URL のパス（`https://example.com/services` や `http://localhost:3000/services` の `/services` 等）から、ルートの入口ファイルと呼び出し先の章コンポーネント（`src/app/**/services/**`、`app/**/services/**`、`src/pages/services.*`、`src/components/**`）を特定する。
2. **描画済み DOM のスナップショットと修正前スクリーンショットを保存する。** ローカルにソースがある場合も、手元にリポジトリがない外部 URL を扱う場合も、まず `.lh-work/` に単一 HTML スナップショットとデスクトップ・モバイル双方の修正前画像を保存する。

   ```bash
   node <skill-dir>/references/scripts/snapshot-url.mjs <url> .lh-work/snapshot.html \
     --screenshot .lh-work/before-1440.png \
     --mobile-screenshot .lh-work/before-390.png
   ```

   対象 URL のローカルリポジトリが存在しない場合は、`.lh-work/snapshot.html` を作業用コピー（`.lh-work/polished.html` 等）へ複製し、単一 HTML のまま `polish` 編集を行う。
3. **編集前の配線契約を記録する。** マークアップに触る前に、既存のリンク先（`{ href: '...' }` の配列定義を含む）、`<form>` の送信先や `fetch('/api/...')` エンドポイントと入力欄の `name`（React Hook Form の `register("...")` 指定を含む）、`data-testid`、静的見出しを JSON へ書き出す。共通ヘッダーやフッターがルート外のフォルダにある場合は、対象パスを並べて一括抽出する。

   ```bash
   node <skill-dir>/references/scripts/wiring-check.mjs extract <chrome-dir> <page-dir> \
     --out .lh-work/before-wiring.json
   ```

## 3. 三層の機械スロップ検出

JSX や Tailwind の記述上の癖と、ブラウザ計算後のレイアウト破綻の両方を拾うため、三層の検査を順に実行する。

1. **JSX・Astro・CSS Modules・Tailwind ソースへの直接検査を実行する。**

   ```bash
   node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir-or-tsx>
   ```

   親ルート配下に対象外の子ルート（例: `app/services/` や `app/cases/` 配下の `cases/[slug]/`）が含まれる場合は、フォルダではなく対象ルートの入口ファイル（`app/services/page.tsx --follow-imports`）を渡すと、同じフォルダ内の `layout.tsx` / `layout.jsx` と読み込まれる部品・`.module.css` / `.css` を自動で含めつつ、子ルートを除外して検査範囲を絞れる（`TOKENS:BEGIN...TOKENS:END` の `:root` 領域、`node_modules`、`.next` は除外される）。紫・インディゴ系のネオングラデーション（`to-[#7D4AEA]` のような任意 16 進数の色指定を含む）、`animate-pulse` 付きボタン、`transition-all` と `hover:scale` / `group-hover:scale` の拡大バウンス、`mt-[13px]` のようなグリッド外の端数指定、入れ子角丸の不整合、`uppercase tracking-widest` の肩見出しと `h2` と説明 `p` の三段重ね、連続する `grid-cols-3` の箱並び、冒頭 `<h1>` セクション内のページ内 `#anchor` 目次リストやヒーロー `<form>`・CTA 直下の1行安心書き帯（`hero-copy-and-assure-clutter`）、順序性のない並列項目への `01 / 02 / 03` ゼロ埋め連番や複数セクションにわたる `<dl>` / `S09` / `T11` の横罫線行の連続（`repeated-hairline-row-sections`、`table-heavy-page-ratio`）、絵文字アイコン、ボタン末尾の `→` 記号や文字付きリンク・ボタンに添えた `<ArrowRight />`・`<ArrowUpRight />`・`<MoveRight />`・`lucide-arrow-*`・`data-lucide="arrow-*"`（`arrow-glyph-in-cta`）、`blockquote` 以外で `2px`〜`8px` の実線 `border-left` / `border-inline-start` と背景塗りを組み合わせた AI 特有の要約囲み枠（`.module.css`・`<style>`・Tailwind の `border-l-*` + `bg-*`、`rounded-single-side-accent-border`）、直下の数値帯や `<dl>` と同じ数値・比率（`1/3`、`1/2`、`−62%` 等）を2つ以上繰り返す重複要約枠（`eyebrow-heading-caption-sandwich`）、`さらに表示（残り {remaining} 件）` のようなボタン内の残件数括弧書きやバックエンド内部仕様の自己防衛的な免責説明文（`section-footnote-disclaimer`）、根拠のない誇張統計、フッターの住所表記をソース行番号つきで検出する。
2. **スナップショット HTML・CSS の全体検査を実行する。**

   ```bash
   node <skill-dir>/references/scripts/landing-humanizer-check.mjs .lh-work/snapshot.html
   ```

   複数コンポーネントを結合したページ全体に対して、散文の文字数超過、表・一覧セクションの比率過多、日本語見出しの文節改行漏れ、ヒーローの情報詰め込み、罫線行ばかりの連続セクションを検査する。
3. **ヘッドレスブラウザによる実画面描画検査と等倍スライス出力（`1440×900`・`390×844`）を実行する。**

   ```bash
   node <skill-dir>/references/scripts/render-check.mjs <url-or-html> \
     [--settle-ms 2800] \
     --contact-sheet .lh-work/before-sheet.png \
     --slices-dir .lh-work/before-slices
   ```

   実ブラウザでデスクトップ幅とモバイル幅を描画し（1回再生の動画ヒーロー等でタイトルが遅れて出現する場合は `--settle-ms <ms>` で静止まで待機する）、俯瞰シートとあわせて無縮小の等倍スライス画像（`1440×900` の `desktop-01-fold.png`、`desktop-02.png`… と `390×844` の `mobile-01-fold.png`…）を書き出す。縦 8,000px のページを横 400〜600px に縮小した `--contact-sheet` だけでは、`40px` 差で重複する見出し、`01 — 06` の飾りカウンタ、浮いた右上補助リンク、広大な空白地帯が潰れて判読できないため、視覚診断では必ず `--slices-dir` の等倍スライスを読む。機械検査では `404` 等の失敗リソース URL、横スクロールのはみ出し、コード・UI 窓内の右端ボタン欠け、全画面ヒーロー下端への次章の食い込み、白地セクションで消える白塗り SVG ロゴ、直後の `<h2>` / `<h3>` と重複する写真下端キャプションやカルーセルなしの `01 — 06` 冒頭カウンタ（`render-duplicate-adjacent-copy`）、ヒーローの `<form>` や主 CTA 直下に置かれた安心書きマイクロコピー帯（`render-hero-reassurance-clutter`）、`:focus-visible` 枠の欠落、`44×44px` 未満のモバイルタップ領域を洗い出す。

## 4. 既存サイトのトークン基盤への固定と複数ページの一貫性

下層ページ（`/services`、`/cases`、`/company`、`/contact`）を修正するときは、トップページと同じサイトの紙面として統一感を保つ。

1. **導入済みの `--lp-*` トークンと共通シェルをそのまま継承する。** `app/globals.css`、`src/styles/global.css`、`design.md`、または先行移植済みのトップページに `:root` の `--lp-*`・`--brand-*` 変数がある場合は、そのトークン定義、フォント変数接続、共通 `<SiteHeader>`（`C08` または `C11`）、共通 `<SiteFooter>`（`C09` または `C10`）をそのまま使う。下層ルートごとに別系統のトークンや独自の配色を足してはならない。
2. **`--lp-*` 未導入サイトでは実 CSS からブランド値を採取する。** サイト全体にまだ `--lp-*` がない場合は、モデルの記憶や推測で色・書体を決めず、稼働中の CSS や計算済みスタイルから実際のブランド色 16 進数、背景の明暗、フォント名を読み取る。採取した値に最も近い `references/tokens/*.css` を 1 つ選び、`--brand-*` の 4 変数だけを上書きして接続する。
3. **`DESIGN.md` で全ルートを `site-unified`（サイト共通系）と `standalone-lp`（独立 LP 例外系）に区分する。** 企業・ブランドサイトの下層ルート（`/services`、`/cases`、`/company`、`/media`、`/contact`）は標準で **`site-unified`** とし、旗艦トップページの `:root` `--lp-*` トークン、明暗の面切り替え間隔、見出し言語と無言規約、引き算の余白密度、ボタン造形、アイコン単独の外部・SNS ボタン（`<LinkedInIcon />` / `<GitHubIcon />`）を100%継承させる。キャンペーンや催事の単体獲得ページ（`/lp/*` 等）だけを `DESIGN.md` 上で **`standalone-lp`** と宣言でき、`DESIGN.md` に明記した軸（日本語の便益訴求見出し、キャンペーン用の `--brand-accent`、最小 LP ヘッダー等）に限って変更を認め、未宣言の軸は `site-unified` を継承したうえで16項目スロップ減点基準（`references/adversarial-evaluator.ja.md`）を100%適用する。

## 5. React・Next.js・Astro ルートのスロップ除去パターン

対象ルートのコンポーネントとスコープ付き CSS に対して、構造と装飾の両面から修正を入れる。

- 連続する `grid-cols-3` のアイコン箱セクションは、章ごとの CSS Modules（`*.module.css`）または Astro のスコープ付き `<style>` で `var(--lp-*)` を参照するカタログ骨格へ組み替える。題材に応じて、外側縦英字と断ち切り配置（`V13`）、外側背表紙つき段違い2列（`V16`）、面積差や切り欠きベントー（`U11`、`U14`）、導入前後の同時比較バー（`U13`）、端正な日程・一覧・FAQ（`S01`〜`S09`）を使い分ける。
- 案内見出しや Contact の `<h2>` 上下に置かれた `.eyebrow`（`uppercase tracking-widest` の小バッジ）と導入説明の `<p>`、`blockquote` 以外の左太線＋背景塗りの要約囲み枠（`rounded-single-side-accent-border`）、および直下の `<dl>` や数値帯にある数字（`1/3`、`1/2`、`−62%` 等）を言い直すだけの導入要約枠（`eyebrow-heading-caption-sandwich`）を削り、単独見出し（`T09`〜`T11`）から直接カード、数値台帳、フォーム、導線ボタンへ入るように整える。
- 文字ラベルを持つリンクやボタンは行き先または動作の平易な言葉だけにし、`→` を消した代わりに `<ArrowRight />`・`<ArrowUpRight />`・`<MoveRight />`・`data-lucide="arrow-*"` 等の装飾矢印アイコンへ置き換えることも禁止する（矢印アイコンは `U14` の `.u14__go` のように表示文字を持たず `aria-label` のみを持つアイコン操作だけに限定する）。一覧の追加読み込みボタンは `さらに表示（残り {remaining} 件）` ではなく動作のみの `さらに表示` に絞って件数表示は一覧ヘッダー側の1か所に集約する（`section-footnote-disclaimer`）。
- 紫・シアン系の文字グラデーションや発光シャドウを剥がし、単色の `--lp-ink`、`--lp-surface`、`1px` の `--lp-border` 細線に置き換える。入れ子の角丸は `inner = max(4px, outer - padding)` に揃え、`transition-all` とホバー拡大バウンスは `--lp-ease-ui`（`160ms`〜`240ms`）の明示プロパティ指定（`transition-[color,background-color,border-color,opacity,transform]`）へ書き換える。
- `[data-ui-preview]` や折り返し禁止のコマンド行を含む CSS Grid 子要素には `min-width: 0` を指定して右端ボタンの欠けを防ぎ、`width <= 640px` のモバイル幅ではカード・各章・Contact の CTA を `width: 100%; min-height: 48px`（アイコン操作は `44px` 以上）へ広げる。

## 6. 修正後の再検査・配線差分検証・敵対的検収官ゲート

`polish` や `subpage` の完了報告や PR 作成の前に、次の 4 工程をすべて通す。

1. **静的検査の再実行を通す。** `node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir>`（単一 HTML 編集時は `.lh-work/polished.html`）を実行し、`FAIL 0` を確認する。
2. **実画面描画・等倍スライス・モーション検査を通す。** `node <skill-dir>/references/scripts/render-check.mjs <dev-url-or-html> [--settle-ms <ms>] --contact-sheet .lh-work/after-sheet.png --slices-dir .lh-work/slices`（遅延出現する動画ヒーローでは `--settle-ms <ms>`、スクロール・開幕演出 `X01`〜`X09` や対話型 SVG 演出を含む場合は `--motion-strip .lh-work/motion.png` も併用）を実行し、`1440px` と `390px` で `404` リソース失敗、レイアウト崩れ、コントラスト不足、隣接文言重複、フォーカス枠欠落が 0 件であることを確かめたうえで、`desktop-01-fold.png`、`desktop-02.png`…（`1440×900` 等倍）と `mobile-01-fold.png`（`390×844` 等倍）を直接目視する（`--contact-sheet` 単独での承認は禁止する）。
3. **配線差分検査と修正前後比較ボードを生成する。** 共通シェルとページディレクトリの双方を `--after` に渡し、修正の過程でリンク、フォーム入力欄、`fetch('/api/...')` 送信先、`register()` 名、テスト用属性が 1 件も欠落していないことを機械検証する。

   ```bash
   node <skill-dir>/references/scripts/wiring-check.mjs compare \
     --before .lh-work/before-wiring.json \
     --after <chrome-dir> <page-dir> \
     --compare-html .lh-work/compare.html \
     --before-shot .lh-work/before-1440.png \
     --after-shot .lh-work/after-1440.png
   ```

4. **第4役（独立した敵対的検収官、`references/adversarial-evaluator.ja.md`）による等倍スライス検収を通す。** バックエンド実装や API 保安レビューに関与しておらず、制作経緯や言い訳も一切受け取らない初見来訪者視点の読み取り専用サブエージェントを起動し、`--contact-sheet` 単独ではなく `.lh-work/after-slices/`（または `.lh-work/slices/`）の等倍スライス画像群（`1440×900` の `desktop-01-fold.png`、`desktop-02.png`… と `390×844` の `mobile-01-fold.png`）、旗艦トップページの等倍参照スライス（`standalone-lp` では `DESIGN.md` の例外ブロック）、見出し・本文を執筆・改稿した場合は警告 0 件の `.lh-work/COPY-<slug>.md`、およびルート種別と16項目減点基準（`references/adversarial-evaluator.ja.md`）だけを渡す。`VERDICT: PASS` が返るまで（サブエージェント非対応環境では独立した読み取り専用の16項目点検パスで欠陥が 0 件になるまで）差し戻し修正を繰り返してから、利用者への提示や PR 作成に進む。
