# landing-humanizer

[English](README.md) | 日本語 | [ライブカタログ（GitHub Pages）](https://anyoneanderson.github.io/landing-humanizer/)

日本語のランディングページ、コーポレートサイト、ブランドサイト、イベントページ、採用ページを設計から実装、既存サイトの手直し、本番フレームワークへの移植まで一貫して組み上げ、静的検査と実ブラウザ検査が違反 0 件（`FAIL 0`）を返すまで出力を止めるエージェントスキルであり、Claude Code、Codex CLI、Google Antigravity（`agy`）、Cursor など `SKILL.md` 形式を読むエージェントであればそのまま動作します。

コーディングエージェントにランディングページをそのまま任せると、紫から藍色へ流れるネオングラデーションの冒頭画面、すべての章に繰り返される肩書きバッジと見出しと 2 文の言い換え説明文の三段重ね、根拠のない最上級表現（`No.1`、`99.9%`、`10,000社以上`）を並べたヒーロー直下の 4 列数値帯、丸枠の絵文字アイコンと左端の太い色線が付いた 3 列均等カードの連打、ボタン末尾の矢印記号や装飾用の `<ArrowUpRight />`、文節の途中で不自然に折り返す日本語見出しが繰り返し出力されがちです。

`landing-humanizer` はこうした定型の埋め草を後から削るのではなく、公開サイトから採寸した 10 系統の CSS 変数辞書（`--lp-*` と `--brand-*`）と 8 分類 101 種の空間・視覚・演出パーツを組み合わせて最初から人間のアートディレクションに近い構造で組み上げ、新規制作から既存 URL の手直しまで 4 つの実行モード（`full`、`subpage`、`polish`、`audit`）を使い分けたうえで、外部依存のない静的チェッカーとヘッドレス Chromium による描画・配線検査を通過したものだけを提示します。

![生成 AI の典型的なランディングページと landing-humanizer の比較](docs/images/hero-before-after.png)

## 導入方法

`skills` CLI を使っている環境であれば、次のコマンドでグローバルに導入できます。

```bash
npx skills add anyoneanderson/landing-humanizer -g -y
```

Claude Code のプラグインとして使う場合は、マーケットプレイスを指定すれば単体で登録が完了します。

```bash
claude plugin install landing-humanizer --marketplace anyoneanderson/landing-humanizer
```

Codex CLI で使う場合は、同梱のスキルインストーラにこのリポジトリのパスを渡すだけで導入されます。

```text
$skill-installer install https://github.com/anyoneanderson/landing-humanizer/tree/main/skills/landing-humanizer
```

## 4 つの実行モードと本番フレームワーク移植

新規ページの立ち上げなのか、既にデザイントークンが固まった本番サイトへの下層ページ追加なのか、稼働中ページの診断と手直しなのかによって必要な工程が異なるため、`SKILL.md` では依頼内容を最初に判定して最も軽い実行モードへ振り分けます。

| モード | 想定する場面 | 実行する工程と品質基準 |
| --- | --- | --- |
| `full` | 新規 LP の立ち上げ、ブランドサイトやトップページの全面刷新 | `BRIEF.md` と進行ボード（`BRIEF.review.html`）で訴求軸と章構成を合意し、Web ディレクター、コピーライター（`copywriting-humanizer`）、並列 3 案（A/B/C）のデザイナー、映像担当（`video-humanizer`）に分業して単体 HTML を `FAIL 0` で確定させた後、第 2 段階として本番フレームワークへ移植 |
| `subpage` | トップページで `:root` の `--lp-*` 変数と共通ヘッダーやフッターが確定した後の下層ページ（`/services`、`/cases`、`/company`、`/contact` など）の構築 | 初回ヒアリングや 3 案比較ボードを省いて既存サイトの `:root` 変数と共通枠に固定し、各章に 101 パーツの骨格（`data-part="<ID>"`）を割り当てて CSS Modules（`.module.css`）や Astro の `<style>` で採寸値を崩さず実装 |
| `polish` | 公開 URL または既存の `.tsx`、`.astro`、`.module.css` ルートに対するその場でのスロップ除去 | `snapshot-url.mjs` で公開画面を取得し、`wiring-check.mjs` で既存のリンク先 `href`、フォーム項目名（`register()`）、`data-testid` を照合しながら、色線の囲み箱や見出し下の冗長な説明文、矢印装飾を除去 |
| `audit` | 公開 URL、ステージング環境、リポジトリ内ルートの読み取り専用診断 | ファイルを一切書き換えずに `landing-humanizer-check.mjs` の行単位指摘と `render-check.mjs --contact-sheet` による `1440×900` と `390×844` の描画診断を出力し、適切な改修モードを提案 |

Next.js（App Router）、Astro、React、Vue、および Tailwind CSS や CSS Modules を使う本番リポジトリへ組み込む手順は `references/framework-porting.ja.md` にまとめており、`:root` の `--lp-*` 変数を `globals.css` に一元化し（`next/font` のフォント変数を `<html>` に接続）、非対称なパーツの寸法は汎用クラスへ無理に丸めず CSS Modules やスコープ付き `<style>` に保持し、`<video>` のループ再生や一回再生の契約を維持したまま、`landing-humanizer-check.mjs --follow-imports` と `render-check.mjs` と `wiring-check.mjs compare` の 3 点で単体 HTML との一致を検証します。

## 採寸済みの 10 トークン系統

すべてのパーツと完成見本は 54 個の共通 CSS カスタムプロパティ（`--lp-*` と `--brand-*`）だけを参照して組まれており、`/* TOKENS:BEGIN … */` から `/* TOKENS:END */` までのトークン区間と `<svg data-brand-logo>` の外には色コードやフォント名の直書きがありません。案件固有のブランド色が指定された場合も、`--brand-accent` 系 3 変数と `--brand-secondary` の 4 か所だけを上書きするため、トークン区間を差し替えるだけで書体、背景面、1px 罫線、角丸、写真上の暗幕がページ全体で破綻なく入れ替わります。

![同一の B2B SaaS 完成見本に 4 系統のトークンを当てた比較](docs/images/tokens-showcase.png)

| トークンファイル | 明暗 | 採寸元と特徴 |
| --- | --- | --- |
| `jp-saas-crisp.css` | ライト | Yoom、SmartHR 採寸。白地に鮮やかな青 `#0B5FFF`、Plus Jakarta Sans と Noto Sans JP、角丸 `6px / 10px / 16px` |
| `linear-obsidian.css` | ダーク | Linear 採寸。黒曜石 `#08090A` 背景に `1px` の構造罫線、発光を抑えたラベンダー `#5E6AD2` |
| `stripe-slate.css` | ライト | Stripe Japan 採寸。青みのあるスレート背景と藍色 `#4F46E5`、角丸 `4px / 8px / 14px` |
| `editorial-mincho.css` | ライト | モリサワ 2026、国内工芸ブランド採寸。生成りの紙色 `#FAF8F5` に Cormorant Garamond としっぽり明朝、弁柄色 `#8C3B2B` |
| `sanu-earth.css` | ライト | SANU SHELL、VUILD 採寸。麻色 `#F2EEE4` と炭色インク `#322E21` にテラコッタ `#D9532F` |
| `corporate-navy.css` | ライト | JAFCO、経営顧問サイト採寸。信頼感を優先した白と濃紺 `#1E40AF`、引き締まった角丸 `2px / 4px / 6px` |
| `recruit-vivid.css` | ライト | アフラック採用、Goodpatch 採寸。ジャンプ率の大きい見出しと澄んだ青 `#096FC8` |
| `clinic-gentle.css` | ライト | 国内クリニック、地域店舗サイト採寸。Zen Maru Gothic の丸ゴシック見出しと落ち着いた緑 `#277363` |
| `architect-mono.css` | ライト | JAFCO、都内技術カンファレンス採寸。Space Grotesk、角丸 `0px` のモノクロ細線グリッドに信号赤 `#DC2626` |
| `emerald-cloud.css` | ダーク | Supabase、データ基盤 LP 採寸。深緑のダーク `#0A0E0D` に `1px` 罫線とエメラルド `#10B981` |

## 101 パーツと 9 種の組み上げ完成見本

ページ構成は 5 軸のハッシュタグ（`purpose`、`domain`、`visual`、`motion`、`tone`）で方向を定めたうえで、8 ファイル 101 種の `<section data-part="<ID>">` から章の役割に合う骨格だけを選んでつなぎ、同じ骨格の連続や表・一覧セクションの偏り（全体の 3 分の 1 以下）を規則で抑えています。全 101 パーツと 9 種の完成見本は、[GitHub Pages のライブカタログ](https://anyoneanderson.github.io/landing-humanizer/) でハッシュタグによる複数軸の絞り込みと 10 トークンの即時切り替えを動かしながら見比べられます。

![4 種の組み上げ完成見本：B2B SaaS、縦書き明朝の工芸ブランド、モノクロ技術カンファレンス、すりガラスヘッダーの写真 Bento](docs/images/showcases-showcase.png)

### パーツカタログ（`references/parts/`）

| カタログファイル | 番号帯 | 収録している空間・視覚・演出パーツ |
| --- | --- | --- |
| `01-heroes.html` | `H01`〜`H20` | 色面抜き文字ポスター、画面端 50:50 分割、スイス幾何学キャンバス、14px 額縁インセット、余白フォトコラージュ、斜めマスク切り抜き、下端浮上コンソール窓、全面写真と下段白抜き文字、超巨大英字の重ね合わせ、四隅ピン留め建築グリッド、縦書き明朝と接写、実機フレームとステッカー、上下 2 色境界跨ぎ写真、会期・会場バー一体型、アーチ人物写真と現場記録カード、床目線写真と傾きラベル帯、モアレ線束とバーコード券帯、仮映像ステージ、3 場面切替シネマと英語 1 行宣言、1px 細線枠の写真 Bento |
| `02-visual-spreads.html` | `V01`〜`V16` | 引きと寄りの段違い 2 枚組、スクロール連動の幕開きマスク、3 章見出しと大判写真クロスフェード、行ホバー写真切替索引、横スクロールフィルムレール、非対称マガジンモザイク、円弧パス文字（SVG `textPath`）の落款、全面シネマティック幕間、タブ切替 16:9 ギャラリー、大小 2 枚重ねの浅い視差、マスキングテープ留め作業スナップ、全体像と質感マクロのルーペ枠、縦英字背表紙と左右交互断ち切り写真、説明帯を挟まない連続積層ルックブック、左右逆方向に流れる異サイズ写真レール、外側縦英字背表紙の段違い 2 列カード |
| `03-editorial-type.html` | `T01`〜`T11` | 大判宣言文と行動原則、ポスター数字、縦書きと横書きの対比、明暗反転バンド、斜め線と波形の場面転換、SVG ロゴ横流し、抜き文字ハイライト、余白に置く 3 つの大数字、中央英語の章見出し、細線分割の章見出し、細線と名詞だけの章見出し |
| `04-product-and-proof.html` | `U01`〜`U15` | 操作ピン付き画面、3 節点の直交 SVG 構成図、導入前後の切替比較、粘着カード積層、1 行 CLI 差分検査、現場肖像と証言、SVG エンブレム壁、1 行で理由を書く正直な比較表、圏外から本社へ同期するタブレット実演、API 契約検査、面積差をつけた優先度 Bento、稼働ログ窓を添えた主張、比例スケール比較、L 字切り欠き棚の作品集 Bento、縦見出しのフォルダタブ事業レール |
| `05-schedules-and-lists.html` | `S01`〜`S09` | トラック絞り込み付き 5 列タイムテーブル、正方形の登壇者肖像グリッド、1 行募集職種一覧、診療・営業時間の丸印表、SVG 会場図と 4 行アクセス案内、標準 `<details>` の FAQ、講演を選んで `.ics` 書き出しできる個人時間割、職種名を面談 `<dialog>` へ引き継ぐ求人一覧、白黒の代表肖像と 1px 罫線の経歴表 |
| `06-conversion-and-shell.html` | `C01`〜`C11` | 1 列の空室検索バー、サイズ・釉薬切替付き D2C 購入枠、人数スライダー付き 2 プラン料金表、入力検証付き相談フォーム、締めの行動喚起帯、固定ヘッダーと 3 列フッター、斜め冊子写真と控えめな 20px 見出しの資料請求、写真上に浮くすりガラスヘッダー、左 44% を余白にした 3 列サイトマップの反転フッター、大判ワードマークのコロフォンフッター、ライブプレビュー付きメガメニューの 3 区画ヘッダー |
| `07-cta-and-marks.html` | `A01`〜`A06`、`M01`〜`M04` | 主導線ボタン 6 種（条件チップ付き立体キーキャップ、キーキャップと控えめな副ピル、二重輪メダリオン、角欠き写真リンク、行全体の細線リンク、ミシン目バーコード券）と印・バッジ 4 種（ロゼット印、縦書き落款、稼働状態ピル、画面端の縦注記） |
| `08-choreography.html` | `X01`〜`X09` | 左右シャッター開幕イントロ、2 動画と光学ブラー筆跡キャッチ、静止ゴシック見出しと枠を破る手書きストローク、ベースラインせり上がりと横テープワイプ、額縁から全面へ広がる Living-Still 幕間、50:50 固定メディア舞台と焦点索引、逆位相で散る Living-Still 動画スロット、1 本の動画を共有する多角形シャード窓、導入カットから待機ループへ継ぐ 2 段映像舞台とカーテン引き上げ式コロフォンフッター |

### 組み上げ完成見本（`references/showcases/`）

| 番号 | ファイル | 既定トークン | 冒頭画面と章構成の設計 |
| --- | --- | --- | --- |
| `01` | `01-saas-kiroku.html` | `jp-saas-crisp` | アーチ切り抜きの現場担当者写真と重なる点検記録カード、圏外同期タブレット実演（`C06 H15 A02 M03 U09 C03 C05`） |
| `02` | `02-tech-split-architecture.html` | `linear-obsidian` | 昼光の設計スタジオ写真と `1px` 座標グリッド暗色面の 50:50 分割、API 契約構成図（`C06 H02 T01 V04 U02 U05 T04 C04`） |
| `03` | `03-recruit-aoba.html` | `recruit-vivid` | 床目線のロボット開発フロア写真と傾きラベル帯、面談ダイアログ連携の職種一覧（`C06 H16 V11 T05 U06 S08 A03`） |
| `04` | `04-craft-vertical-editorial.html` | `editorial-mincho` | 湯気が立つ全面ドリップ接写と縦書き明朝、スクロール幕開きと立面図付き購入枠（`C06 H11 V02 V01 V07 C02`） |
| `05` | `05-hospitality-retreat.html` | `sanu-earth` | 14px 額縁の森とキャビン映像、1 列の空室検索バーとタブ切替の客室ギャラリー（`C06 H04 C01 V02 V01 V09 S05`） |
| `06` | `06-conference-event.html` | `architect-mono` | 満席のホール写真と枠囲みの会期・会場バー、登壇者肖像と 5 列タイムテーブル（`C06 H14 S02 S01 V01 S05 C03 S06`） |
| `07` | `07-print-shift.html` | `stripe-slate` | 大判モアレ線束活字ポスター、`.ics` 保存つきの個人時間割、ミシン目チケット（`C06 H17 T01 S07 A06`） |
| `08` | `08-brand-studio-agency.html` | `linear-obsidian` | 3 場面切替シネマと英語 1 行宣言、L 字切り欠き棚の作品集と大判コロフォン（`C06 H19 U14 V13 S09 C07 C10`） |
| `09` | `09-luxury-editorial-showcase.html` | `architect-mono` | すりガラスヘッダーと 1px 写真 Bento、左右断ち切りから段違い 2 列カードへの展開（`C08 H20 V14 V13 V16 V15 C07 C09`） |

## 静的チェッカーと実ブラウザ検収

制作または改修したページを提示する前に、静的チェッカーと（ブラウザ実行環境がある場合は）ヘッドレス Chromium による描画・配線チェッカーを実行し、終了コード `0`（`FAIL 0`）になるまで修正する運用を `SKILL.md` で義務づけています。

```bash
# 単体 HTML モック、JSX / TSX / Astro / Vue コンポーネント、CSS Modules の静的検査
node skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs path/to/landing.html
node skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs --follow-imports src/app/services/page.tsx

# ヘッドレス Chromium による 1440x900・390x844 の描画・コントラスト・フォーカス・一覧画像・連続コマ検査
node skills/landing-humanizer/references/scripts/render-check.mjs path/to/landing.html \
  --settle-ms 600 --contact-sheet contact-sheet.png --motion-strip motion-strip.png

# 公開 URL のスナップショット取得と、改修・移植前後のリンク・フォーム・data-testid 配線照合
node skills/landing-humanizer/references/scripts/snapshot-url.mjs https://example.com/lp snapshot.html --screenshot before-1440.png
node skills/landing-humanizer/references/scripts/wiring-check.mjs extract src/app/services --out before-wiring.json
node skills/landing-humanizer/references/scripts/wiring-check.mjs compare --before before-wiring.json --after src/app/services
```

| 検査系統と対象 | 機械検出する主な違反規則と保証内容 |
| --- | --- |
| トークン・配色・装飾の抑制（`landing-humanizer-check.mjs`） | `hardcoded-hex-outside-tokens`（トークン区間外の色コードや `font-family` 直書き、カタログ `[data-part]` 未採用）、`missing-hashtag-meta`、`neon-purple-gradient-slop`、`rounded-single-side-accent-border`（HTML、Tailwind、`.module.css` 上の `blockquote` 以外の片側色線付き要約ボックス）、`emoji-as-feature-icon`、`arrow-glyph-in-cta`（末尾の文字矢印および `<ArrowRight>` や `<ArrowUpRight>` などの装飾矢印アイコン） |
| 画面構成とセクション律動（`landing-humanizer-check.mjs`） | `stacked-three-card-grids`（3 列カードの連続）、`abstract-hero-no-visual`、`under-hero-kpi-stamp`（ヒーロー直下の 4 列以上の罫線数値帯）、`plain-text-ticker-strip`、`table-heavy-page-ratio`（表・定義リスト・FAQ が 4 割超）、`repeated-hairline-row-sections`（罫線テキスト行セクションの 3 連続）、`stacked-two-line-row-cell`、`metric-bottom-caption`、`footer-address-or-tagline-slop` |
| 文字量予算・組版・根拠の誠実さ（`landing-humanizer-check.mjs`） | `eyebrow-heading-caption-sandwich`（肩書き＋見出し＋説明段落の三段重ね、説明なしパーツへの `<p>` 追加、数値の重複要約枠）、`hero-copy-and-assure-clutter`（ヒーロー可視文字 120 字超、安心チェックリスト、ボタン 3 個以上）、`prose-paragraph-overbudget`、`ai-poem-headline`、`ungrounded-hype-statistic`、`dishonest-comparison-table`、`cliche-dummy-copy`、`section-footnote-disclaimer`（`BRIEF.md` の注記やボタン内の残り件数表記の露出）、`missing-japanese-heading-wrap`（`word-break: auto-phrase` と `text-wrap: balance`）、`wide-japanese-letter-spacing` |
| 写真・動画・動き・アクセシビリティ（`landing-humanizer-check.mjs`） | `photo-tag-without-media`、`placeholder-image-service`、`fake-avatar-testimonial`、`image-missing-dimensions-or-alt`、`video-missing-poster-or-attrs`、`hero-media-without-scrim`、`infinite-cta-pulse`、`excessive-reveal-motion`、`misused-aria-or-custom-modal` |
| 実ブラウザ描画と機能配線の保全（`render-check.mjs`、`wiring-check.mjs`） | `1440×900` と `390×844` の両画面で `render-page-error`、`render-horizontal-overflow`、`render-hero-fold-bleed`、`render-invisible-logo-or-text`（明るい背景の上で消える白塗り SVG ロゴなど）、`render-focus-visible-missing`（`Tab` 10 回のフォーカス枠確認）、`render-mobile-tap-target`（44px 以上の操作寸法とモバイル全幅ボタン）を検査し、あわせて `href` リンク先、`<form>` や `register()` の項目名、`data-testid` の欠落 0 件を照合 |

## リポジトリ自身のテスト

トークン、パーツカタログ、完成見本、チェッカーを編集したときは、次のスクリプトで全 10 トークン系統×8 パーツカタログ（101 パーツ）と 9 完成見本の総当たり検査、全 34 規則の陽性・陰性テスト（HTML、JSX / TSX / Astro、`.module.css` の `--follow-imports`）、描画・配線契約テスト、および日英ドキュメントの見出し整合を一括検証できます。

```bash
bash skills/landing-humanizer/references/scripts/tests/run_tests.sh
```

## 関連スキルとライセンス

生成 AI 特有の定型崩れを領域ごとに取り除く **humanizer** シリーズとして、次の姉妹スキルを公開しています。

- [anyoneanderson/dashboard-humanizer](https://github.com/anyoneanderson/dashboard-humanizer)（日本語の業務管理画面・B2B ダッシュボード向け。画面骨格 12 種、差し込み部品 21 種、採寸済み 11 トークン系統、`dashboard-humanizer-check.mjs` を収録）
- [anyoneanderson/video-humanizer](https://github.com/anyoneanderson/video-humanizer)（Web ヒーロー映像と Living-Still 演出向け。`S01`〜`S14` の映像標本、生成前に動きを確認するゼロクレジット絵コンテゲート、Kling / Veo プロンプト骨格、映像・HTML チェッカーを収録）
- [anyoneanderson/agent-skills](https://github.com/anyoneanderson/agent-skills) 内の `copywriting-humanizer` と `ja-humanizer`（ランディングページの章役割別コピーライティングと、日本語の PR・Issue 本文、設計書、解説記事、業務メールから生成 AI 特有の文体癖を取り除く文章規範および機械チェッカー）

ライセンスはいずれも [MIT License](LICENSE) です。
