# landing-humanizer

[English](README.md) | 日本語 | [ライブカタログ（GitHub Pages）](https://anyoneanderson.github.io/landing-humanizer/)

日本語のランディングページ、コーポレートサイト、ブランドサイト、イベントページ、採用ページから生成 AI 特有の定型表現（AI スロップ）を排除し、設計・実装・既存サイトの診断手直し・Next.js / Astro 本番移植までを行うエージェントスキルです。Claude Code、Codex CLI、Google Antigravity（`agy`）、Cursor など `SKILL.md` 形式を読むエージェントで動作します。

## 主な特徴

- **採寸済み 101 パーツ・9 完成見本・10 トークン系統**を備え、ヒーロー（`H01`〜`H20`）、ビジュアル展開（`V01`〜`V16`）、タイポグラフィ（`T01`〜`T11`）、実物証明（`U01`〜`U15`）、日程・一覧（`S01`〜`S09`）、ヘッダー・導線・フッター（`C01`〜`C11`）、アクセント・演出振付（`A01`〜`A06`、`M01`〜`M04`、`X01`〜`X09`）を 54 個の共通 CSS カスタムプロパティ（`--lp-*`）で統一しています。
- **用途に応じた 4 つの実行モード（`full` / `subpage` / `polish` / `audit`）**を切り替えて実行できます。
  - `full` は台本（`BRIEF.md`）と進行ボード（`BRIEF.review.html`）による合意形成、4役分業（ディレクター・コピーライター・3案並列デザイナー・映像クリエイター）、単一 HTML 確定後の Next.js / Astro 本番移植までを行います。
  - `subpage` はトップページで `:root` トークンと共通ヘッダー・フッターが固まった後の下層ページ構築向けで、ヒアリングや3案比較を省き、101パーツの採用骨格マッピングから CSS Modules / Astro `<style>` で組み上げるモードです。
  - `polish` と `audit` は公開 URL（`snapshot-url.mjs`）や既存の `.tsx`・`.astro`・`.module.css` ルートからスロップを検出し、配線を保ったまま手直しします。
- **静的検査と実ブラウザ描画検査の二段構え（`FAIL 0`）**で出力前に機械検収します。
  - `landing-humanizer-check.mjs` は HTML、`.tsx` / `.astro` の Tailwind クラス、`.module.css`（`--follow-imports` 対応）を検査する 34 規則の静的チェッカーです。
  - `render-check.mjs` は `1440×900` と `390×844` の実ブラウザ検査（横はみ出し、白背景で消える白塗り SVG ロゴ、10回 `Tab` の `:focus-visible`、モバイルボタン寸法、`--contact-sheet` 一覧画像、`--motion-strip` 連続コマ画像）を実行します。
  - `wiring-check.mjs` はリニューアルやフレームワーク移植の前後でリンク先 `href`、フォームの `name` / `register()`、`data-testid` が欠落していないかを照合します。

## 導入方法

```bash
npx skills add anyoneanderson/landing-humanizer -g -y
```

**humanizer シリーズ**の関連スキル:
- `dashboard-humanizer`: `npx skills add anyoneanderson/dashboard-humanizer -g -y`
- `video-humanizer`: `npx skills add anyoneanderson/video-humanizer -g -y`
- `ja-humanizer` / `copywriting-humanizer`: `npx skills add anyoneanderson/agent-skills -g -y`

## ライセンス

MIT
