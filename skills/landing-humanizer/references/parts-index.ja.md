# パーツ索引: 空間・視覚・演出パーツ 101 種、完成見本 9 種、トークン 10 系統

ページは業種の型から始めず、`BRIEF.md` に書いた章立て（`page-brief.ja.md`）から組み、その章にヒーローの構図1つと本文のパーツを割り当てます。各パーツは `references/parts/` の HTML に `<section data-part="<ID>" id="<ID>">` として入っていて、セクション、ID の注釈の下の CSS、同じ注釈の下のスクリプトを写して使います。

## 1. 使い方

1. 先に `page-brief.ja.md` に従って `BRIEF.md` を固めます。台本の5節にある納得の階段が、この索引を引くときの入力です。
2. 台本から5軸のハッシュタグを決めます。
3. 2節からヒーローの構図を1つ選びます。台本に書いた流入の温度、中心に見せる素材、勢いで選びます。場面に合う構図がなければ、参考サイトや商材に固有の造形で `Custom` のヒーローを組むか、ヒーローを置かず作品や本題から始めます。
4. 納得の階段の各章に、読む順に3節のパーツを当てます。パーツは「1章につき1パーツ固定」の縦割りではなく、空間の骨組み（`H18`、`V16`、`U14` など）、文字とスクロールの演出（`X01`〜`X09`。`H18` の映像ヒーローに `X03` の枠破り演出を掛け合わせるときにマーカーの手書き文字をそのまま写さず、明朝イタリックと `1px` の光学照準枠へ置き換えるように、筆致と書体はブランドの調子へ合わせる）、4種の視覚メディア（実写写真、構造 SVG 図解、イラストやスタジオ造形、動く組版 UI）の3面で組み合わせる仕組みです。空間の骨組みと見本の中身も切り離して扱います。`V16` は「吹き出し専用パーツ」ではなく外側背表紙つきの約 180px 段違い2列の非対称な器であり、`V13` や `U11` と同じくカードの中身は領域に合う写真、構造 SVG 図解、動く UI 窓、仕様への差し替えが可能です。合うパーツがない章は、別の用途のパーツに押し込まず、`--lp-*` と `--brand-*` の変数で `Custom` の区画を組み、6節の決まりで確かめてください。
   中盤で判断を決める章は、外部の参照や商材に固有の造形で組む `Custom` も最初から候補に入れます。料金、FAQ、比較、職種一覧、写真の見開き、面積差の区画のような実務の区画は、白紙から書くと凡庸な形になりやすいので、パーツの骨格から組み、比率や要素は案件に合わせて調整可能です。大きく作り替えたら `data-part` を外して `Custom` 扱いです。
5. 4節の完成見本のうち、構成が近いものを土台にするか、パーツを空の HTML に並べます。
6. 5節からトークンを1系統選び、ブランド色は `--brand-*` の4つだけを上書きします。

## 2. ヒーローの構図（`01-heroes.html`、`H01`–`H20`）

既定のトークンは `jp-saas-crisp` です。どの構図も `data-hero` を持ち、表示文字は UI の模型の文字も含めて 120 字以内、`<table>` と `<dl>` は置きません。

表のハッシュタグはよく使う組み合わせの目安で、業種の制限ではありません。`BRIEF.md` に書いた流入の温度、中心に見せる素材、勢い（大胆か、端正か、静かか）で選びます。現場や開発チームの写真で勢いを見せるベンチャーのサービスページなら、`H08` や `H16` を使ってかまいません。検索広告から複数社を比べに来る温度の低い読み手のページには、ボタンのない静かなヒーロー（`H02`、`H04`、`H11`）を当てません。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `H01` | `color-poster-knockout` | 色面ポスター＋白座布団の抜き文字 | 全面の差し色に白座布団の見出しを置き、人物の切り抜きを添える | #recruit #photo-heavy #high-jump | `recruit-rooftop-portrait.png` |
| `H02` | `edge-split-slab` | 画面端 50:50 断ち切りスプリット | 左に空間・建築の断ち切り写真、右にその空間を語る静かな見出しだけを置くボタンなしの左右二分割 | #corporate #photo-heavy #sharp-grid | `corp-boardroom-minimal.png` |
| `H03` | `swiss-geometric-canvas` | 左上1行見出し＋7割スイス幾何学キャンバス | 左上に1行の見出しとボタン1つ、下の7割を円と細線の幾何学で埋める | #service-site #typography-led #sharp-grid | — |
| `H04` | `inset-frame-media` | 額縁インセット全面ビジュアル＋左下2行コピー | 14px の額縁の内側に全面ビジュアル、左下だけの陰影、2行の見出しと一時停止ボタン | #hospitality-space #video-loop #immersive-hero | `cabin-hero-poster.png` |
| `H05` | `whitespace-photo-collage` | 余白フォトコラージュ＋中央タイポグラフィ | 中央の2行の見出しを、大きさと位置の違う5枚の写真で囲む | #brand-site #photo-heavy #natural-warm | `recruit-candid-discussion.png` `d2c-scene-morning.png` `cabin-terrace-dusk.png` `recruit-hands-prototype.png` `corp-boardroom-minimal.png` |
| `H06` | `diagonal-clip-hero` | 斜めマスク切り抜き＋対角コピー | 写真を斜めの多角形で切り抜き、反対の角に1行のコピーとボタン1つ | #service-site #photo-heavy #high-jump | `recruit-studio-whiteboard.png` |
| `H07` | `centered-rising-window` | 中央ミニマル見出し＋下端浮上ウィンドウ | 中央の見出しと影なしのボタン2つの下から、HTML で組んだ管理画面の一覧がせり上がる | #lp #ai-saas #interactive-ui | — |
| `H08` | `fullbleed-bottom-stencil` | 全面人物写真＋下段横断の大判白抜き文字 | 全面の人物写真の下端に、横幅いっぱいの白抜き文字を置く | #recruit #photo-heavy #high-jump | `recruit-candid-discussion.png` |
| `H09` | `giant-display-overlap` | 超巨大英字オーバーラップ＋中央ビジュアル | 中央の写真枠に超大判の英字を重ね、日本語の副題を1行添える | #brand-site #typography-led #high-jump | `corp-timber-architecture.png` |
| `H10` | `corner-pinned-grid` | 四隅ピン留め建築グリッド | 1px の方眼の上に、大きな文字を四隅へ留める | #corporate #typography-led #sharp-grid | — |
| `H11` | `vertical-mincho-sizzle` | 縦書き明朝スタンプ＋全面シズル接写 | 全面の接写写真に縦書きの明朝と小さな落款を置く | #ec-d2c #sizzle-mood #editorial-mincho | `d2c-hero-pour.png` |
| `H12` | `device-sticker-collage` | スマホ実機フレーム＋周囲ステッカー散らし | 中央のスマホの枠の周りに、傾けたステッカー3枚と線画を散らす | #btoc #ui-diagram-led #high-jump | — |
| `H13` | `two-tone-color-block` | 上下2色ブロッキング＋境界跨ぎ写真 | 上下2色の面の境目に、写真をまたがせて置く | #service-site #photo-heavy #clean-gothic | `saas-warehouse-tablet.png` |
| `H14` | `event-venue-bar-hero` | 会期・会場バー一体型のイベント会場ヒーロー | 会場写真に大きな催事名、枠で囲んだ会期と会場、チケットのボタン1つ | #event-campaign #photo-heavy #sharp-grid | `conf-hero-hall.png` |
| `H15` | `arch-portrait-record-card` | アーチ切り抜き人物写真＋重なる現場記録カード | アーチ形に抜いた現場担当者の写真に実際の記録カードを重ね、左に条件の札つき立体キーキャップと副ピルを置く | #lp #btob #ai-saas #photo-heavy | `kiroku.jpg` |
| `H16` | `floor-perspective-skew-band` | 床目線の全面写真＋傾きラベル帯と大見出し | 床の高さから撮った作業風景の全面写真に、少し傾けた白地ラベル帯と大きな見出しを重ねる | #recruit #photo-heavy #immersive-hero #high-jump | `floor.jpg` |
| `H17` | `moire-poster-ticket-bar` | モアレ線束の大判活字ポスター＋会期バーコード券帯 | 紙面いっぱいの極太英字と SVG モアレ線束の下に、会期・会場とミシン目バーコード券ボタンの帯を継ぐ | #event-campaign #typography-led #high-jump | — |
| `H18` | `standin-film-scene-hero` | 場面の静止画を主役にした仮映像ステージ | 本編の映像がまだない段階で、何がどこで何をしている瞬間かを写した1枚を上下の帯で挟み、ゆっくりした縦移動、一時停止、ロゴと短い一行だけを置く。動画の刷新や世界観を探す案の比較に向く。比較検討で来る検索広告の LP のように、機能や料金をすぐ見せたいときは使わない | #brand-site #physical-product #video-loop #immersive-hero | `wheel.jpg` |
| `H19` | `scene-switcher-cinema-hero` | シーン切替シネマ＆英語1行ブランドヒーロー | ロゴはヘッダーに1回だけ置き、全面の場面を丸い切替ボタン3つと一時停止で入れ替え、左下には会社が何者かを言う英語1行だけを置く。日本語の訳を添えず、画に写っているものを比喩にしない。違う世界を見比べたいブランドや企業のトップ向きで、価格や申し込みをすぐ見せたい広告の比較ページには使わない | #brand-site #corporate #photo-heavy #video-loop #immersive-hero | `observatory.jpg` `orbit-anvil.jpg` `cabin-terrace-dusk.png` |
| `H20` | `editorial-bento-hero` | シャープ細線枠・写真主役のエディトリアル Bento ヒーロー | 1px の罫線で区切った角の立つ Bento に、左は作品写真を大きく置いて段状の棚に分類・見出し・リンクを載せ、右に刊行物、小さな写真2枚、反転色の一行を並べる。設計事務所や工務店、複数の事業を持つブランドが作品と刊行物を最初の画面で見せたいとき向きで、全面の映像に浸らせたいときは使わない | #corporate #brand-site #photo-heavy #sharp-grid | `prototype.jpg` `monograph.jpg` `hardware.jpg` `clay.jpg` |

## 3. 本文のパーツ

### 3.1 写真の見せ方と余白の律動（`02-visual-spreads.html`、`V01`–`V16`）

既定のトークンは `sanu-earth` です。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `V01` | `staggered-two-photo-spread` | 段違い2枚組（引き×寄り）の余白スプレッド | 引きと寄りの2枚を高さをずらして置き、広い余白に短い一句だけ添える | #photo-heavy #sizzle-mood | — |
| `V02` | `scroll-curtain-reveal` | スクロール連動の幕開きマスク展開 | 細い切れ目からスクロールに合わせて写真全体へ開く | #photo-heavy #scroll-choreography | — |
| `V03` | `sticky-photo-crossfade` | 固定見出し×大判写真のクロスフェード切替 | 左の3つの短い章題で、右の大判写真を切り替える | #photo-heavy #scroll-choreography | — |
| `V04` | `hover-row-photo-swap` | 行ホバーで大判写真が切り替わるインタラクティブ索引 | 1行の索引4本にホバー・フォーカス・タップすると隣の大判写真が替わる | #photo-heavy #interactive-ui | — |
| `V05` | `horizontal-gallery-rail` | 横スクロールのビジュアルトラック | 大判写真5枚を横スクロールで送り、ドラッグと前後ボタンで動かす | #photo-heavy #interactive-ui | — |
| `V06` | `asymmetric-magazine-mosaic` | 非対称マガジン・モザイク | 2×2 の大きな主役1枚と、形の違う脇役2枚で組む（均等3枚にしない） | #photo-heavy #brand-site | — |
| `V07` | `curved-textpath-seal` | 円弧パス文字（SVG textPath）＋円形トリミング写真 | 丸く切り抜いた写真を SVG の円弧文字で囲み、短い見出しを添える | #physical-product #editorial-mincho | — |
| `V08` | `fullbleed-cinematic-interlude` | 横幅100%ブリードのシネマティック幕間 | 横幅いっぱいの写真の帯に、28字以内の一句だけ置く | #sizzle-mood #immersive-hero | — |
| `V09` | `tabbed-large-gallery` | タブ切替の大判ギャラリー＋1行仕様 | 3つのタブで 16:9 の大判写真と下の1行の仕様を切り替える | #photo-heavy #interactive-ui | — |
| `V10` | `parallax-overlap-collage` | 大小2枚重ねの浅い視差コラージュ | 大きな写真に小さな寄りの写真を重ね、スクロールで 22px まで動かす | #photo-heavy #scroll-choreography | — |
| `V11` | `masking-tape-work-photo` | マスキングテープ留めの作業スナップ（1ページ1箇所限定） | 手元の作業写真をわずかに傾けてテープ1枚で留め、隣に短い現場の物語を添える | #recruit #photo-heavy #natural-warm | `hardware.jpg` |
| `V12` | `macro-glaze-loupe` | 全体像と質感マクロを切り替えるルーペ枠 | 器の全体像と釉薬・縁の接写をボタン一つで切り替え、素材の粒子や厚みを見せる | #ec-d2c #physical-product #photo-heavy #interactive-ui | `tea.jpg` `clay.jpg` |
| `V13` | `alternating-spine-bleed-showcase` | 縦英字背表紙と左右交互断ち切り写真の領域紹介 | 外側の余白に縦組みの英字の背表紙、反対の端まで断ち切った写真、その下の内側に寄せた最大幅 1080px の帯に線画のアイコンと見出し、見出しの高さから始まる4本の縦罫線で挟んだ3〜4行の事実3列、右下の控えめなテキストリンクを左右入れ替えて2組置く。見出しの下に説明の文は置かない。単独でも、直後に `V16` を続けて横から縦への対比を作っても使える。領域ごとの写真と具体的な事実がないときは使わない | #brand-site #service-site #photo-heavy #sharp-grid | `titanium-hall.jpg` `observatory.jpg` |
| `V14` | `stacked-frameless-lookbook` | 説明帯を挟まない大判写真の連続積層ルックブック | 大判の写真2枚を16px の間隔で積み、間に説明の帯を挟まない。1枚目は文字を載せず、2枚目の左下のすりガラスの帯には見出しとリンクだけを置く。空間や素材の質で選ばれるブランド向きで、説明が要る機能の紹介には使わない | #brand-site #hospitality-space #photo-heavy #sizzle-mood | `titanium-hall.jpg` `prototype.jpg` |
| `V15` | `opposite-drift-uneven-rails` | 左右逆方向に流れる異サイズ写真レール＋中央メッセージ | 中央に見出し、ボタン、一時停止だけを置き、左の写真列はゆっくり上へ、右は下へ流す。列の中の写真は幅、縦横比、左右の寄せをわざと変える。768px 以下では止めて、大きさの違う2×2の写真に組み替える。採用や企業紹介で現場の人と物を見せたいとき向き | #recruit #corporate #photo-heavy #scroll-choreography | `observatory.jpg` `principal.jpg` `hardware.jpg` `floor.jpg` |
| `V16` | `staggered-outer-spine-pair` | 外側に縦英字背表紙を出した段違い2列の角丸カード | 外側に縦組みの英字の背表紙を出した角丸のカード2枚を約 180px 段違いに並べ、右端から覗く斜めのカードを添える非対称の骨組みです。吹き出し専用のパーツではなく、見本にある左の吹き出し3つと右の下端断ち切り写真は差し替え用の仮中身であり、領域に合う写真、構造 SVG 図解、動く UI 窓、仕様へ入れ替えて使います（見出しの下に説明の文は置かない）。単独でも、`V13` の直後に置いて横から縦への転換を作っても使えます | #brand-site #service-site #photo-heavy #interactive-ui | `prototype.jpg` |

### 3.2 文字組と場面転換（`03-editorial-type.html`、`T01`–`T11`）

既定のトークンは `architect-mono` です。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `T01` | `oversized-manifesto` | 広い余白に2〜3行だけ置く大判マニフェスト | 広い余白に大きな2〜3行だけを置き、小見出しも説明文も付けない | #typography-led #high-jump | — |
| `T02` | `poster-numeral-pair` | ポスター級の超特大連番＋写真ペア | 01〜03 の超大判の番号に、写真1枚と短い題を組み合わせる | #photo-heavy #high-jump | `recruit-hands-prototype.png` `recruit-studio-whiteboard.png` `recruit-candid-discussion.png` |
| `T03` | `vertical-horizontal-contrast` | 縦書き見出し×横書き短句の和モダン対比 | 縦書きの大見出しと、横書きの短い仕様を並べる | #editorial-mincho #typography-led | `corp-timber-architecture.png` |
| `T04` | `color-inversion-band` | 背景色ごと反転させるフルブリード場面転換 | 1px の区切り線の代わりに、文字色と背景色を入れ替えた全幅の帯で場面を変える | #typography-led #dark-precision | — |
| `T05` | `angled-wave-divider` | 斜線・波形カッティングのセクション境界 | 色の違う2つの面の境目を、斜めの線かゆるい波で切る | #typography-led #natural-warm | — |
| `T06` | `svg-logo-type-marquee` | ホバー停止つきの2段逆方向 SVG ロゴ横流し | 同じ品位の SVG 社章と社名を上下2段・逆方向に流し、ホバーで止め、動きを減らす設定では静止させる | #scroll-choreography #btob | — |
| `T07` | `knockout-highlight-statement` | キーフレーズだけに色座布団を敷く抜き文字見出しブロック | 見出しの要の語句にだけ色の座布団を敷く | #typography-led #high-jump | — |
| `T08` | `airy-three-numerals` | 余白に大きく置く最大3個の数値ハイライト | 2〜3個の大きな数字を単位と同じ行で余白に置き、枠も下の説明も付けない | #typography-led #event-campaign | — |
| `T09` | `centered-english-chapter-head` | 説明文を置かない中央配置の英語1語〜2語章見出し | 十分な上下の余白の中央に、`Services`、`Open Source`、`Works` のような1〜2語の英語 `<h2>` だけを単独で置き、肩見出しも説明の `<p>` も付けずに直下の実物へつなぐ | #brand-site #corporate #typography-led #clean-gothic | — |
| `T10` | `ruled-split-chapter-head` | 上端1px細線と左大判英語見出し・右一覧リンクの章頭 | ページ中盤の章頭として横幅いっぱいの 1px 上罫線の下に左の大判英語 `<h2>` と任意の控えめな別ルート遷移リンク1つを同じベースラインで並べ、説明の `<p>` は置かない（下層ページの冒頭 `<h1>` ページ内 `#anchor` 目次には使わず、適切な遷移先がないときは右上リンクを埋め草で足さずに省略する） | #brand-site #corporate #typography-led #sharp-grid | — |
| `T11` | `hairline-noun-chapter-head` | 短い横細線と抑制した名詞見出しの章頭 | 28px の短い横細線の隣に、`Open Source` や `Principal` のような抑制した名詞の `<h2>` だけを置き、肩見出しも説明の `<p>` も付けない（直下の順序性のない並列項目に `01 / 02 / 03` の連番を振らない） | #brand-site #corporate #consulting-firm #typography-led | — |

### 3.3 製品の見せ方と実績（`04-product-and-proof.html`、`U01`–`U15`）

既定のトークンは `stripe-slate` です。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `U01` | `hotspot-visual-pins` | 上部ピルタブと連動する大判タブレットの番号ピン | 見出し直下の丸番号ピルタブ3つとワイドな検品画面のピンが連動し、該当箇所を強調する | #photo-heavy #interactive-ui | `recruit-hands-prototype.png` |
| `U02` | `three-node-svg-flow` | 3ノード以内の SVG 連携・処理フロー図 | 3つ以内の箱をつないだ SVG の図で、段落は付けない | #ui-diagram-led #ai-saas | — |
| `U03` | `before-after-visual-toggle` | 導入前後の同時比較バー＋件数別の月間削減試算 | 導入前と導入後の時間内訳バーを同時に並べて削減幅を見せ、1日の便数切替で月間削減時間を換算する | #ui-diagram-led #interactive-ui | — |
| `U04` | `sticky-card-stack` | スクロールで手前に重なっていくカードデッキ | 3枚の機能カードがスクロールに合わせて手前に重なる | #scroll-choreography #ui-diagram-led | — |
| `U05` | `minimal-cli-snippet` | ワンライナー CLI コピー枠＋5行以内の最小出力 | 1行のコマンドとコピーボタン、色分けした5行以内の出力 | #ai-saas #dark-precision | — |
| `U06` | `portrait-voice-highlight` | 人物ポートレート主役の導入事例・社員の声 | 大きな人物写真に、1行の引用と1行の名前・役職 | #photo-heavy #recruit | `recruit-rooftop-portrait.png` |
| `U07` | `svg-emblem-logo-wall` | SVG シンボル図形つきの導入企業ロゴウォール | 6社の SVG の社章と社名を並べ、文字だけの枠にしない | #btob #clean-gothic | — |
| `U08` | `single-line-comparison-matrix` | ●／ー と短語だけの1行セル比較表 | ●・ー・短い語だけの1行のセルで組み、注記を付けない比較表 | #btob #sharp-grid | — |
| `U09` | `offline-sync-tablet-demo` | 圏外保存から本社同期を試せる実機タブレット枠 | 薄ベゼルの実機枠で圏外記録と電波復帰トグルを操作し、本社画面への同期をその場で確かめる | #lp #ai-saas #ui-diagram-led #interactive-ui | — |
| `U10` | `contract-diff-live-check` | 仕様変更の影響をその場で試す契約差分チェッカー | レスポンス項目を1つ外すと、どの連携先サービスが公開前に検知されるかを切り替えて実演する | #btob #ai-saas #consulting-firm #interactive-ui | — |
| `U11` | `priority-bento-mosaic` | 面積差で優先順位を見せる非対称 Bento（大1＋中1＋小2） | 一番伝えたい1件に2倍以上の面積と図を与え、写真の中枠と1行の小枠2つを添えて主従を一目で見せる。写真が少ない題材で、均等なカードや罫線の一覧を避けたいときに向く。すべて同格の仕様一覧には使わない | #service-site #ui-diagram-led #photo-heavy | `kiroku.jpg` |
| `U12` | `live-artifact-split` | 主張と動く実物窓（照合ログ）の併置 | 片側に短い見出しと要点、もう片側に仕事の実物が1行ずつ進む窓（`[data-ui-preview]`、一時停止つき）を置き、形容詞ではなく実演で納得させる。見せる工程や画面が具体的にないときは使わない | #lp #ai-saas #ui-diagram-led #interactive-ui | — |
| `U13` | `proportional-scale-contrast` | 長さと面積の比で見せる導入前後の対比 | 期間や人数の導入前後を、比率どおりのバーの長さや面の数と1行の事実で並べる。複数の事例でも文章の一覧にならない。数値や状態の差がない定性的な紹介には使わない | #btob #ui-diagram-led | — |
| `U14` | `stepped-cutout-works-bento` | 背景色L字切り欠き＆比率反転の作品集 Bento | 見出し Works の下に、1段目は 1.55 対 1、2段目は 1 対 1.55 と比率を入れ替えた写真枠を4つ並べる。各写真の左下 78% を背景色の段で切り欠き、分類の印、題名、丸い詳細ボタンだけを置いて、右の 22% は写真を下端まで残す。題名の下に説明の文は足さない。形のない B2B、技術、研究の案件も、生成した図版や構成図と組めば作品集として見せられる。項目ごとに違う絵がないときは使わない | #brand-site #corporate #btob #photo-heavy #sharp-grid | `prototype.jpg` `observatory.jpg` `monograph.jpg` `lab.jpg` |
| `U15` | `folder-tab-tategaki-rail` | フォルダ耳切り欠き＋右端縦書き題目の事業横送りレール | 見出し Business の下で、左の縦長の Prev と Next のボタンが横に送るレールに事業カードを3枚並べる。各カードは上にフォルダの耳（Business 01〜03）を付け、左 74% に 4:3 の写真、右 26% の背に縦書きの事業名と四角いリンクを置く。事業が3つ前後あり、それぞれに写真があるときに向く。事業ごとの写真がないときは使わない | #corporate #btob #photo-heavy #interactive-ui #sharp-grid | `prototype.jpg` `lab.jpg` `hardware.jpg` |

### 3.4 日程・人・一覧（`05-schedules-and-lists.html`、`S01`–`S09`）

既定のトークンは `corporate-navy` です。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `S01` | `five-col-timetable` | 1行5列タイムテーブル | Day 1 と Day 2 をタブで切り替える、1行5列の時間割 | #event-campaign #interactive-ui | — |
| `S02` | `square-portrait-speakers` | 正方形ポートレート登壇者・メンバー一覧 | 正方形の人物写真6枚に、1行の役職と所属 | #event-campaign #photo-heavy | `conf-spk-hasegawa.png` `conf-spk-lund.png` `conf-spk-miyashita.png` `conf-spk-murase.png` `conf-spk-onodera.png` `conf-spk-raman.png` |
| `S03` | `single-line-roles-index` | 募集職種の1行インデックス行 | 職種名・勤務地・チーム・募集要項ボタンを1行に並べ、説明も矢印も付けない | #recruit #clean-gothic | — |
| `S04` | `dot-weekly-hours-table` | ●／ー 週間診療・営業時間表 | ●とーだけの週間の診療・営業時間表で、下に注記を付けない | #clinic-local #natural-warm | `clinic-consultation-room.png` |
| `S05` | `map-and-four-row-access` | 地図 SVG ビジュアル＋4行以内のアクセス | SVG の地図と、4行以内の交通案内 | #hospitality-space #clinic-local | — |
| `S06` | `clean-faq-accordion` | アコーディオン FAQ | 問いは1行、文は開いた答えの中にだけ書く | #subtle-motion #clean-gothic | — |
| `S07` | `personal-agenda-ics-builder` | マイ時間割の選択と .ics カレンダー書き出し | 1行タイムテーブルから聞きたい講演を選び、選択中リストの確認と .ics 予定表の保存まで行う | #event-campaign #interactive-ui #sharp-grid | — |
| `S08` | `role-handover-accordion` | 1行募集職種一覧から面談モーダルへの選択引き継ぎ | 説明文や折り畳みのない1行の職種一覧で『話を聞く』を押すと、職種を引き継いだ状態で面談相談が開く | #recruit #interactive-ui #clean-gothic | — |
| `S09` | `principal-monochrome-profile` | 余白と細線事実行で格を見せる静謐な代表・人物プロフィール | 見出しと名前・役職を両列にまたがる1行目に置き、その下で 3:4 の白黒の肖像と、設計・実装歴、特許、執筆、公開ソフトウェアを罫線で区切った1行ずつの事実を、写真の上端と罫線の上端をそろえて並べる。下に著作一覧への控えめなリンクを置き、売り文句や経歴の長文は書かず、順序性のない行に `01 / 02 / 03` の番号を振らず、`S09` の `<dl>` 台帳は1ページ最大1箇所にとどめる。代表本人が設計から実装まで担う事務所や、代表の経歴が依頼の決め手になるページに向く。確かめられる事実が4行に満たないときは使わない | #corporate #brand-site #consulting-firm #photo-heavy #clean-gothic | `principal.jpg` |

### 3.5 申込み・購入とページの枠（`06-conversion-and-shell.html`、`C01`–`C11`）

既定のトークンは `jp-saas-crisp` です。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `C01` | `inline-booking-search-bar` | 1列インライン空室・予約・条件検索バー | 日付・泊数・人数を1列に並べ、料金をその場で更新する | #hospitality-space #interactive-ui | — |
| `C02` | `tactile-d2c-purchase` | 商品写真＋バリエーション選択＋購入ボタンの D2C 購入ブロック | 商品写真、大きさと仕上げの選択で変わる価格、購入ボタン1つ | #ec-d2c #physical-product | `d2c-detail-ceramic.png` |
| `C03` | `compact-two-tier-pricing` | 最大2〜3プラン・1行項目のシンプル料金枠 | 月額・年額の切り替えと、1プラン4行以内の1行の項目 | #lp #interactive-ui | — |
| `C04` | `three-field-flat-form` | 3〜4欄の最小申込みフォーム | 会社名・氏名・メールとボタン1つ、その場の入力確認と完了表示 | #lp #btob | — |
| `C05` | `minimal-closing-band` | 大判1行見出し＋ボタン1つだけのクロージング帯 | 大きな1行の見出しと造形を与えたボタン1つ。その下に主導線の造形4種の見本 | #lp #high-jump | `cabin-bedroom-morning.png` |
| `C06` | `scroll-sticky-header-footer` | スクロール追従の最小ヘッダー＆1段クリーンフッター | 立体キーキャップの小ボタンを置いてスクロールに追従する最小ヘッダーと、住所や余計な導線を持たない1段のフッター | #lp #clean-gothic | — |
| `C07` | `tangible-catalog-gift-cta` | 特製冊子・サンプル報告書の「斜め実物写真×控えめ20px」資料請求枠 | 最大幅 1000px の余白の中に、左 500px で少し傾けて右端を断ち切った開いた冊子の角なし写真を置き、102px の間隔を空けて、右に 20px・太さ 500 の控えめな3行の見出しと小さなピルボタンを1つだけ置く。見出しの下に条件の文は足さない。冊子、見本の報告書、作品集のように手に取れる物を渡せるときに向く。渡す物がないときは使わない | #brand-site #btob #hospitality-space #photo-heavy #natural-warm | `monograph.jpg` |
| `C08` | `frosted-glass-header-shell` | 最初の写真に重なるすりガラスのヘッダー | 高さ 72px の半透明のヘッダーを最初の写真に重ね、56% の地の色とぼかしで写真を透かす。線や影は付けず、左に細い枠のマークと字間を広げた社名、右に文字のナビ、細い縦線、アイコン付きの会員ログインを置き、下は1行のフッターで閉じる。写真や映像で始まるブランドや宿泊のページに向く。最初の画面が白地の文字だけなら、透かす写真がないので使わない | #brand-site #corporate #hospitality-space #photo-heavy #clean-gothic | `inn.jpg` |
| `C09` | `architectural-void-sitemap-footer` | 左44%を余白のまま残す反転色の建築的3列サイトマップフッター | 反転色の暗い帯の左 44% には上端のロゴと下端の小さなSNSアイコンだけを置いて間を空白のまま残し（住所もキャッチコピーも入れない）、右 56% に3列の縦並びのリンク、下段の細い罫線の下に法務リンクとコピーライトだけを置く。複数の章や下層ページを持つブランド・企業のサイトに向く | #brand-site #corporate #hospitality-space #dark-precision #clean-gothic | — |
| `C10` | `giant-wordmark-colophon-footer` | 1行リンクと大判ワードマークで締めるスタジオ・コロフォンフッター | 上端の1px罫線の下に1行の案内リンクと法務・コピーライトだけを置き（住所や会社の説明文は置かない）、十分な余白の下に横幅いっぱいの大判ワードマークを据えて文字の造形だけでページを締める。設計事務所、スタジオ、技術ブランドに向く | #brand-site #corporate #consulting-firm #typography-led #sharp-grid | — |
| `C11` | `interactive-preview-mega-header` | 2列ライブプレビュー・メガメニュー付き3ゾーン追従ヘッダー | 左に屋号、中央にトリガーナビ、右に主導線を配した3ゾーンのヘッダーから、ホバーとフォーカスで2列のメガメニューを開く。左の索引に合わせて右の異種プレビュー舞台（写真、構造 SVG 図解、動く組版 UI、説明の `<p>` なし）が切り替わり、12px の透明 `::before` ホバーブリッジと 250ms のホバー直後クリック抑止、明暗両面のトークン対応を備える | #brand-site #service-site #btob #interactive-ui #clean-gothic | — |

### 3.6 特徴的な導線と印（`07-cta-and-marks.html`、`A01`–`A06`、`M01`–`M04`）

既定のトークンは `jp-saas-crisp` です。主な申し込みに使う A のパーツは1ページに1つだけ選び、ヒーローと締めの帯で同じ造形をくり返します。M のパーツもページ全体で1つまでです（`landing-rules.ja.md` の 2.6 節と 2.7 節）。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `A01` | `raised-keycap-badge-cta` | 条件の札を載せた立体キーキャップ CTA | 下に厚みのある主ボタンの左に端末の印を置き、右上の縁に「30日間無料」のような条件の札を1枚だけ載せる。丸い矢印は使わない | #lp #service-site #clean-gothic | — |
| `A02` | `parent-child-cta-pair` | 主キーキャップ＋控えめ副ピルの親子2段導線 | 今すぐ試す主ボタンの下に、資料保存など軽い第二経路を小さなピルで12px離して添える | #lp #btob #clean-gothic | — |
| `A03` | `tilted-double-ring-medallion` | 二重輪の円形メダリオン招待ボタン | 二重の細線リングを持つ正円ボタンに2行の誘いを置き、締め帯の右や画面角の予約口として使う | #recruit #hospitality-space #high-jump | — |
| `A04` | `photo-corner-cutout-cta` | 写真の角を白く切り欠いて収めるコーナー CTA | 大判写真の右下の角を背景色で切り欠き、写真の余韻を壊さずに予約・詳細導線を収める | #brand-site #hospitality-space #photo-heavy | `inn.jpg` |
| `A05` | `full-row-hairline-cta` | 対象と所要時間を添えた1行まるごと罫線リンク | 上下の1px罫線で区切った1行全体をリンクにし、左に動詞、右に対象・所要時間と反転するアクション札を置く | #corporate #consulting-firm #sharp-grid | — |
| `A06` | `perforated-ticket-cta` | ミシン目と半円ノッチつきの切り取りチケット CTA | 左右の半円切り欠きと破線のミシン目で日付と申込アクションを1枚の半券にまとめる | #event-campaign #high-jump | — |
| `M01` | `rotated-rosette-stamp` | 角に1つだけ掛けるギザ丸・傾きスタンプ | SVG のギザ丸または傾けた小印で『登録不要』『参加無料』などの条件を1箇所だけ添える | #lp #event-campaign #high-jump | `wheel.jpg` |
| `M02` | `craft-vermilion-seal` | 余白や写真端に押す一文字の落款印 | 縦組みや工芸写真の端に、朱または差し色の細い枠で一文字〜二文字の落款を静かに押す | #brand-site #ec-d2c #editorial-mincho | `clay.jpg` |
| `M03` | `live-sync-status-pill` | 色点と保存先動詞を対にした状態ピル | 色つきの小点と『端末に保存しました』『本社に共有済み』の具体的な保存先を1行のピルで示す | #ai-saas #ui-diagram-led #clean-gothic | — |
| `M04` | `vertical-edge-timestamp` | 写真の外縁に縦組みで添える場所・時刻メモ | 写真の外側の余白に等幅または小字で時刻と場所だけを縦に添え、説明キャプションを省く | #brand-site #hospitality-space #sizzle-mood | `bath.jpg` |

### 3.7 開幕イントロ・動画連動筆跡・粘着パララックス・2段映像ステージ（`08-choreography.html`、`X01`–`X09`）

既定のトークンは `linear-obsidian` です。1ページで使う開幕・ヒーロー演出（`X01`、`X02`、`X09`）は最大1つ、下層のスクロール・静中動演出（`X03`〜`X08`）も転換点の1〜2箇所に絞り、静止した章との緩急を作ります。

| ID | `slug` | 名前 | 何を見せるか | ハッシュタグ | 素材 |
| --- | --- | --- | --- | --- | --- |
| `X01` | `split-shutter-opening-intro` | 初回訪問の上下スプリット開幕カーテン＆静中動イントロ | 初回訪問の 1.4 秒だけ暗い上下の幕に屋号と 1px の光線を引き、上下に割れて水盤だけが揺れる静中動ステージを見せる。スキップボタンと `Esc`、動きを減らす設定での即時解除を備える | #brand-site #service-site #video-loop #immersive-hero #dark-precision | `observatory.jpg` |
| `X02` | `blur-dissolve-calligraphy-hero` | 背面映像＋グラデーション筆跡キャッチ同時描画＆スクロール光学ブラー溶解 | 背面の固定映像が流れる上で、手書き筆跡の SVG キャッチがシアン〜藍のグラデーションで左から右へ描かれて白へ定着し、スクロールに合わせて背面映像が `blur(28px)` で下地色へ光学的に溶ける | #brand-site #corporate #video-loop #scroll-choreography #immersive-hero | `tea.jpg` |
| `X03` | `frame-breaking-accent-word` | 静止ゴシック＋薄い枠線を突き破る手書き 1 語ストローク（REWRITE the Rule! 型） | 左側の太字ゴシック（`REWRITE` / `the`）は完全に静止させたまま、隣の細い矩形枠を突き破ってアクセント色の手書き筆記体 SVG 1語（`Rule!`）だけがストローク順に描かれる対比演出 | #brand-site #recruit #typography-led #scroll-choreography #high-jump | — |
| `X04` | `masked-riser-and-tape-wipe` | 行マスクせり上がり＆反転黒帯の左→右水平テープワイプ | 1px の横線に続いて大判宣言文が行ごとのマスクから時間差でせり上がり、直下の反転色ラベル帯が左から右へ `clip-path` でテープを貼るように鋭く伸びる | #brand-site #corporate #typography-led #scroll-choreography | — |
| `X05` | `framed-break-iris-expand` | 余白の額縁から全画面へ開く定点「静中動」ブレイク幕間 | ピン留め舞台の中央に置いた額縁窓の中で水盤だけが揺れる静中動映像が流れ、スクロール連動で画面端いっぱいの全面映像へ滑らかに開く | #brand-site #video-loop #scroll-choreography #immersive-hero | `observatory.jpg` |
| `X06` | `sticky-media-focus-index` | 50/50 粘着メディア切替＆段階フォーカス減衰リスト | 左の粘着ステージで写真・静中動・終端静止の5秒ワンショット映像が下からクリップ切替され、右の番号付きリストは画面中央の項目だけ不透明度 `1.0`・前後が `0.24` へ減衰する | #service-site #btob #video-loop #scroll-choreography #sharp-grid | `titanium-hall.jpg` `monograph.jpg` `d2c-hero-pour.png` |
| `X07` | `counter-parallax-living-scatter` | 正負逆位相の多層フォト＆2枠だけの「静中動」インライン散らし | 余白に非対称配置した5枠のうち、3枠は静止画、2枠だけをカメラ固定の静中動動画（冊子内の海面・檜階段の渓流）にし、スクロールで正負逆方向のパララックスを与えて交差させる | #brand-site #photo-heavy #video-loop #scroll-choreography | `monograph.jpg` `principal.jpg` `cabin-stream-plunge.png` `prototype.jpg` `inn.jpg` |
| `X08` | `sticky-polygon-shard-windows` | 単一 `blob:` 映像を複数の移動ポリゴン窓で覗く Window-Through-Paper | 1回だけ取得した動画を3枚の斜め三角形ポリゴン窓で共有し、スクロールで窓が外側へ離散しても紙の切り抜き隙間から背後の同じ映像空間を覗かせる | #brand-site #recruit #video-loop #scroll-choreography #sharp-grid | `orbit-anvil.jpg` |
| `X09` | `dual-video-stage-and-curtain-footer` | 導入→待機ループ2段映像ステージ＆本編引き上げ型カーテン・フッター出現 | `video-humanizer` が書き出す導入映像と待機無限ループを2層で継ぎ目なく繋ぎ、直下で本編シートが幕のように引き上がって `sticky; bottom: 0` のコロフォンフッターが現れる | #brand-site #service-site #video-loop #immersive-hero #dark-precision | `orbit-anvil.jpg` `observatory.jpg` |

### 3.8 小型の導線クラス（`C05` に収録）

`C05` には、パーツ01〜06だけで組むページ向けに小型のクラスを4つ残しています。1ページ1種の決まりは同じです。

| クラス | 形 | 合う題材 |
| --- | --- | --- |
| `.cta-keycap` | 左に印を置き、右上に条件の札を載せられる立体キーキャップ。軽い道は高さ 30px の細枠の小さなピル | SaaS、アプリ、採用、催事 |
| `.cta-rosette-badge` | 厚みのあるボタンの角に、傾けた 16 角のスタンプを重ねる | アプリ、催事、一般消費者向けの企画 |
| `.cta-corner-medallion` | 細い同心円を内側に引いた丸い印章。写真の角に留める | 宿、旅館、高級施設 |
| `.cta-hairline-plate` | 動詞と仕様札を細線で2つに区切り、ホバーで反転するシャープな2セル札 | 建築、設計事務所、相談業、資料導線 |

## 4. 完成見本（`references/showcases/`）

9本はヒーローの輪郭がすべて違います。構成が近い1本を土台にすると、余白とリズムの基準をそのまま引き継げます。

| ID | ファイル | 構成 | パーツ | トークン | ハッシュタグ |
| --- | --- | --- | --- | --- | --- |
| `01` | `01-saas-kiroku.html` | アーチ形に抜いた担当者の写真と重なる記録カード、立体キーキャップの主導線と控えめな副ピル、圏外の記録を本社へ同期する薄ベゼルのタブレット、2プラン、締めの帯 | `C06` `H15` `A02` `M03` `U09` `C03` `C05` | `jp-saas-crisp` | #lp #btob #ai-saas #ui-diagram-led #interactive-ui #clean-gothic |
| `02` | `02-tech-split-architecture.html` | 昼光の設計スタジオの写真と、主導線を1つだけ置いた暗い面の左右断ち切り、大判の宣言文、写真が替わる索引、3つの節点の API 構成図と CLI の確認、反転の帯、3欄のフォーム | `C06` `H02` `T01` `V04` `U02` `U05` `T04` `C04` | `linear-obsidian` | #service-site #corporate #btob #ai-saas #consulting-firm #photo-heavy #interactive-ui #dark-precision #sharp-grid |
| `03` | `03-recruit-aoba.html` | 床目線の全面写真と傾けたラベル帯、テープ留めの作業写真と短い物語、斜めの境界、ラボの1日と社員の声、職種を面談ダイアログへ引き継ぐ職種一覧、二重輪の招待ボタン | `C06` `H16` `V11` `T05` `U06` `S08` `A03` | `recruit-vivid` | #recruit #btob #physical-product #photo-heavy #interactive-ui #high-jump |
| `04` | `04-craft-vertical-editorial.html` | 全面の注ぎの写真に縦書きの明朝、スクロールで開く幕、段違いの写真2枚、円弧文字の落款、手触りのある購入枠 | `C06` `H11` `V02` `V01` `V07` `C02` | `editorial-mincho` | #brand-site #ec-d2c #btoc #physical-product #sizzle-mood #scroll-choreography #editorial-mincho |
| `05` | `05-hospitality-retreat.html` | 額縁の全面映像に18字の見出しと一時停止、1列の空室検索、段違いの写真、タブで替わる寝室の写真、4行の交通案内 | `C06` `H04` `C01` `V02` `V01` `V09` `S05` | `sanu-earth` | #brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm |
| `06` | `06-conference-event.html` | 会場写真と枠で囲んだ会期・会場、正方形の登壇者6名、5列の時間割、会場の写真と交通、チケット、短い FAQ | `C06` `H14` `S02` `S01` `V01` `S05` `C03` `S06` | `architect-mono` | #event-campaign #btob #ai-saas #photo-heavy #scroll-choreography #sharp-grid |
| `07` | `07-print-shift.html` | SVG のモアレ線束に重ねた極太の英字と会期・会場・ミシン目の券帯、大きな活字の宣言、聞きたい講演を選んで .ics に保存する1行の時間割、ミシン目の券で締める | `C06` `H17` `T01` `S07` `A06` | `stripe-slate` | #event-campaign #btoc #physical-product #typography-led #interactive-ui #high-jump |
| `08` | `08-brand-studio-agency.html` | 場面を切り替える全面の映像に英語1行の自己定義を重ね、ロゴはヘッダーに1回だけ置く。L字に切り欠いた作品集は分類の印と題名と丸いボタンだけで組み、縦の英字の背表紙と左右交互の断ち切り写真を単独で置き、白黒の代表の肖像と罫線の経歴、斜めに置いた冊子写真と控えめな20pxの3行見出しの資料請求、大判ワードマークのコロフォンフッターで締める | `C06` `H19` `U14` `V13` `S09` `C07` `C10` | `linear-obsidian` | #brand-site #corporate #btob #consulting-firm #photo-heavy #video-loop #immersive-hero #dark-precision #sharp-grid |
| `09` | `09-luxury-editorial-showcase.html` | 写真に重なる高さ 72px のすりガラスのヘッダー、細線枠の写真 Bento、文字のないロビーの写真とすりガラスの帯を載せた別館書庫の写真、`V13` の左右断ち切りから斜めの会員証を挟んで `V16` の段違い2列カードへ続く横から縦の対比、逆向きに流れる写真列、斜めに置いた冊子写真と控えめな20pxの3行見出しの資料請求、左44%を余白にした3列サイトマップの反転フッター | `C08` `H20` `V14` `V13` `V16` `V15` `C07` `C09` | `architect-mono` | #brand-site #btoc #hospitality-space #photo-heavy #scroll-choreography #sharp-grid |

## 5. トークン（`references/tokens/`）

| 系統 | 地の色 | 差し色 | 角丸 | 向くページ |
| --- | --- | --- | --- | --- |
| `jp-saas-crisp` | 白 | 鮮やかな青 | 6 / 10 / 16px | 国内の法人向け SaaS |
| `linear-obsidian` | 黒曜石のダーク | ラベンダー | 6 / 8 / 12px | 開発者向けツール、AI 基盤 |
| `stripe-slate` | 青みの白 | 藍 | 4 / 8 / 14px | 決済、基盤製品、レポート |
| `editorial-mincho` | 生成りの紙 | 弁柄 | 2 / 3 / 6px | 工芸ブランド、編集調のページ |
| `sanu-earth` | 麻 | テラコッタ | 4 / 8 / 14px | 宿泊、建築、屋外 |
| `corporate-navy` | 白と淡い灰 | 紺 | 2 / 4 / 6px | 顧問会社、信頼重視の企業サイト |
| `recruit-vivid` | 白 | 澄んだ青 | 6 / 12 / 20px | 採用、カルチャー |
| `clinic-gentle` | 薄い緑みの白 | 落ち着いた緑 | 8 / 14 / 22px | クリニック、地域の店舗 |
| `architect-mono` | 白 | 黒と信号の赤 | 0px | カンファレンス、デザイン、建築 |
| `emerald-cloud` | 深緑のダーク | エメラルド | 6 / 8 / 12px | データ基盤、クラウド |

## 6. 構成表の決まり

- `BRIEF.md` の章立てに従います。パーツの数を稼ぐために章を増やさず、同じ役割の区画（事例のギャラリーと、別の区画のお客様の声）を重ねません。
- 用途の違うパーツに別の種類の情報を流し込みません（客室仕様の `V09` に導入事例を入れる、開発の進め方を建築向けの帯 `T04` で見せる）。その章は `Custom` の区画として組みます。
- 見出しだけで成り立つパーツ（`T01`〜`T11`、`A01`〜`A05`、`C04`、`C05`、`C07`〜`C11`、`V12`〜`V16`、`U14`、`U15`、`S09`、`X01`〜`X09`）に、原本にない説明の `<p>` を足しません。チェッカーは `eyebrow-heading-caption-sandwich` として FAIL にします。
- 空間の骨組み、演出（`X01`〜`X09`）、4種の視覚メディアを掛け合わせ、`V16`・`V13`・`U11` などの見本の中身は領域固有の図解、写真、イラスト、動く UI へ差し替えます（実装上の崩れ防止は `landing-rules.ja.md` の 2.2 節と 11.3 節を参照）。
- ヒーローは `H01`〜`H20` から1つだけ選ぶか、場面に合わせた `Custom` で組みます。中央寄せの見出しと右側の箱を並べた2列のヒーローを既定にしません。
- 章の順はパーツの頭文字ではなく、話の因果で決めます。話の流れが求めるなら、`V` や `U` のパーツが続いてもかまいません。同じ視覚の骨格（`<table>` の区画、同じ形のカードの並び、文字だけの帯）は2つ続けません。
- 表と一覧の部品（`U08`、`S01`、`S04`、`S05`、`S06` と、`<table>`・`<dl>`・`<details>` が主体のセクション）は全体の3分の1以下にします。チェッカーは 40% を超えると FAIL にします。
- ヒーローの直後に、罫線で区切った4つ以上の数値の帯を置きません。数字を見せるなら `T08` で3つまでを余白に置きます。
- 短い文字だけを4つ以上横に並べた帯は作りません。社名は `U07` か `T06` の SVG の社章と組み、手順は `T02` の大きな番号と写真で見せます。
- 主な申し込みボタンに与える造形は最大1種にし（3.6 節）、ヒーローに同じ大きさのボタンを2つ並べません。
- 目を引く造形（アーチ形の切り抜き、傾けた札、モアレの線、巨大な文字）はヒーローで使い、本文ではくり返さないようにします。ヒーローより下も、生成したビジュアル、面積差の区画（`U11`）、動く実物の窓（`U12`）、面積の対比（`U13`）、L字に切り欠いた作品集（`U14`）、左右交互の断ち切り（`V13`）、背景の明暗の反転（`T04` など）、大判の文字の緩急で変化を付け、罫線で区切った文字の行だけの区画を3つ以上続けません。チェッカーは `repeated-hairline-row-sections` として FAIL にします。M のパーツはページ全体で1つまでです。
- ページの長さは、台本の章と、利用者が渡した実際の内容の数（部屋、登壇者、事例、機能、写真）でだけ伸ばします。
