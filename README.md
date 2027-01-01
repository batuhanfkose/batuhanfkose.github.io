# Engineering Portfolio · エンジニアリングポートフォリオ

A responsive, bilingual project portfolio for Batuhan F. Köse, a software development student based in Japan.

[GitHub profile / プロフィール](https://github.com/batuhanfkose) · [Project website source / Webサイトのソース](index.html)

## Preview locally · ローカルでの確認

The portfolio is a static HTML page with inline responsive CSS, light and dark themes, English and Japanese project descriptions, local phone preview screenshots (`assets/`), and links to interactive demos and public repositories. No external fonts, scripts, images, or build step are required.

```bash
git clone https://github.com/batuhanfkose/batuhanfkose.github.io.git
cd batuhanfkose.github.io
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser.

外部フォント・スクリプト・画像やビルド手順を使わない静的HTMLポートフォリオです。上記の手順でローカルサーバーを起動し、ブラウザで確認できます。

## Projects · 制作実績

| Project | Technology | Status | Demo | Verified / 検証 | Source |
| --- | --- | --- | --- | --- | --- |
| [LawPin](https://github.com/batuhanfkose/lawpin) | TypeScript · Node · GitHub Actions | CLI & GitHub Action / ツール | [/lawpin/](/lawpin/) | CI: 154 tests passed (11 files). | [GitHub](https://github.com/batuhanfkose/lawpin) |
| [StockFlow](https://github.com/batuhanfkose/stockflow-jawa) | Java 21 · Spring Boot · PostgreSQL | Portfolio project / ポートフォリオ制作 | [demos/stockflow/](demos/stockflow/) (Simulated API in the browser — the Java backend is not running) | CI: 73 tests passed. Measured (single run, 2 vCPU): 1-item order median 14.8 ms; 8 concurrent orders median 75.8 ms per order. | [GitHub](https://github.com/batuhanfkose/stockflow-jawa) |
| Kanji Manji | JavaScript · IndexedDB · Service Worker | PWA / 学習アプリ | [demos/kanji-manji/](demos/kanji-manji/) (N3 only (96 cards)) | CI: data, review and mobile browser flows passed. | Source private / ソース非公開 |
| ToreMate | JavaScript · PWA | PWA / 記録アプリ | [demos/toremate/](demos/toremate/) | CI: 40/40 tests passed. | Source private / ソース非公開 |
| SafeBite Japan | Flutter · Dart · ML Kit OCR (mobile) | Prototype / 試作 | [demos/safebite/](demos/safebite/) (Web demo: no OCR; not a food-safety guarantee / 安全を保証しません) | CI: 18 tests passed. | Source private / ソース非公開 |
| RaceProof | Python | Research / 研究 | No app demo / デモなし | Pre-registered experiment: 0/10 races found; pre-set threshold not met. | Source private / ソース非公開 |
| [BlogForge](https://github.com/batuhanfkose/BlogForge-project) | HTML · CSS · JavaScript | Coursework / 授業制作 | — | — | [GitHub](https://github.com/batuhanfkose/BlogForge-project) |

### Project notes · 補足

- **LawPin**: TypeScript CLI and GitHub Action that compares Japanese law revisions and flags lines to review. Preview: `assets/lawpin.png`.
- **StockFlow**: Inventory and order management backend with an admin panel. The browser demo uses a simulated API — the Java backend is not running. Preview: `assets/stockflow.png`.
- **Kanji Manji**: Japanese kanji study PWA with Turkish and English interfaces. Demo includes N3 only (96 cards). Data: KANJIDIC2/JMdict © EDRDG, KanjiVG ([demos/kanji-manji/sources.html](demos/kanji-manji/sources.html)). Preview: `assets/kanji-manji.png`.
- **ToreMate**: Offline workout tracking PWA (ja/en/tr) with an exercise library and animations. The partner card is a local profile card only; there is no matching service. Preview: `assets/toremate.png`.
- **SafeBite Japan**: Allergen and dietary preference support prototype for Japan. Web demo: no OCR; not a food-safety guarantee / 安全を保証しません. Preview: `assets/safebite.png`.
- **RaceProof**: Searched for concurrency races in 10 model-generated backends. In the pre-registered experiment, 0/10 races were found; no product was built because the pre-set threshold was not met.
- **BlogForge**: Responsive static website exploring frontend layout and interaction.

## Deployment · 公開方法

This repository is structured for GitHub Pages with `index.html` at the root. For deployment, configure GitHub Pages to publish from the `main` branch and root directory.

GitHub Pagesでは、公開元を`main`ブランチのルートディレクトリに設定することで公開できます。
