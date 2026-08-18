# 🌍 せかい発見クイズ

国旗・国名・世界地図を組み合わせて、世界の国々を楽しく学べるブラウザゲームです。バックエンド不要の静的サイトなので、GitHub Pages でそのまま公開できます。

![ライセンス](https://img.shields.io/badge/license-MIT-5e49de)
![GitHub Pages](https://img.shields.io/badge/deploy-GitHub%20Pages-222)

## 主な機能

- 4つのゲームモード
  - 国旗 → 国名（4択）
  - 国名 → 国旗（4択）
  - 地図 → 国名（強調された国を4択で回答）
  - 国名 → 地図（世界地図の国を直接クリック）
- 問題数：5 / 10 / 20 / 50 問
- 難易度：かんたん / ふつう / むずかしい
- 同じプレイ内で国が重複しないランダム出題
- 正解・不正解のフィードバックと、地域を覚えられる短い学習メッセージ
- スコア、正解数、不正解数、正答率を含む結果画面
- スマートフォン・PC対応のレスポンシブUI
- キーボードでも操作できる地図モード（Tab / Enter / Space）

## プロジェクト構成

```text
.
├── .github/workflows/deploy-pages.yml  # GitHub Pagesへの自動デプロイ
├── data/countries.json                 # 国名・ISOコード・地域・難易度の国データ
├── LICENSE                              # MIT License
├── src/
│   ├── app.js                           # 画面遷移、UI、イベント処理
│   ├── game.js                          # 出題、選択肢、採点、結果集計
│   └── world-map.js                     # TopoJSONからクリック可能なSVG地図を描画
├── index.html                           # エントリーページ
├── styles.css                           # レスポンシブなゲームUI
└── package.json                         # 開発・ビルド用の設定
```

## ローカルで遊ぶ

Node.js 20 以降を用意して、次を実行します。

```bash
npm install
npm run dev
```

表示されたローカルURL（通常は `http://localhost:5173`）をブラウザで開いてください。

本番用ビルドの確認は次のとおりです。

```bash
npm run build
npm run preview
```

> `index.html` をファイルとして直接開くのではなく、Viteなどのローカルサーバー経由で開いてください。国データJSONを読み込むためです。

## GitHubへアップロードする

1. GitHub上で空のリポジトリを作成します（例：`sekai-hakken-quiz`）。
2. このプロジェクトのファイルをリポジトリに追加します。
3. 次のコマンドでコミット・プッシュします。

```bash
git init
git add .
git commit -m "Create world country quiz"
git branch -M main
git remote add origin https://github.com/<YOUR_ACCOUNT>/<YOUR_REPOSITORY>.git
git push -u origin main
```

## GitHub Pagesで公開する

このリポジトリには、`main` ブランチへのpushでビルド・公開するGitHub Actionsワークフローが含まれています。

1. GitHubリポジトリの **Settings → Pages** を開きます。
2. **Build and deployment** の Source に **GitHub Actions** を選びます。
3. `main` へpushします。Actionsタブの **Deploy static site to GitHub Pages** が完了すると、公開URLが表示されます。

ビルド時にViteの`base`を相対パス（`./`）に指定しているため、`https://<account>.github.io/<repository>/` のようなプロジェクトページでもアセットの参照先が壊れません。

## データとライセンス

- 国データ：`data/countries.json` に日本語名、英語名、ISO 3166-1 alpha-2コード、ISO数値コード、地域、難易度を分離して保持しています。国旗はISOコードからUnicodeの地域指示文字（絵文字）として表示しています。
- 世界地図：実行時に [world-atlas](https://github.com/topojson/world-atlas) の `countries-110m.json` をCDNから取得し、SVGに変換しています。同データは [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) のAdmin 0国境データを元にしており、Natural Earthのデータはパブリックドメインです。`world-atlas`パッケージはISC Licenseです。
- SVG変換：[topojson-client](https://github.com/topojson/topojson-client)（ISC License）と [d3-geo](https://github.com/d3/d3-geo)（ISC License）をCDNのES Modulesとして利用しています。
- フォント：[Google Fonts](https://fonts.google.com/) の Noto Sans JP と Nunito を読み込んでいます（各フォントのライセンスはGoogle Fonts上の表記に従います）。
- このプロジェクトのソースコード：MIT License（下記）。

地図には簡略化した小縮尺データを使っているため、非常に小さな島国などは地図上で見えにくい場合があります。その場合も、対象にできる地図形状がある国だけを地図モードの出題候補にするため、ゲームとしては成立します。

## 追加しやすい機能案

- 連続正解・タイムアタック・デイリーチャレンジ
- 地域別コース、首都クイズ、人口・面積クイズ
- 間違えた国だけを復習するモード（`localStorage`活用）
- 正答率の保存と学習進捗の可視化
- 国別の首都・挨拶・豆知識カード
- 多言語対応

## License

MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
