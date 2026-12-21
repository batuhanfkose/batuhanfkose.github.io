# Engineering Portfolio · エンジニアリングポートフォリオ

A responsive, bilingual project portfolio for Batuhan F. Köse, a software development student based in Japan.

[GitHub profile / プロフィール](https://github.com/batuhanfkose) · [Project website source / Webサイトのソース](index.html)

## Preview locally · ローカルでの確認

The portfolio is a self-contained HTML page with responsive styles, English and Japanese project descriptions, and links to the original repositories.

```bash
git clone https://github.com/batuhanfkose/batuhanfkose.github.io.git
cd batuhanfkose.github.io
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser. No build step or external framework is required.

HTMLファイル単体で動作するポートフォリオです。上記の手順でローカルサーバーを起動し、ブラウザで確認できます。ビルドは不要です。

## Projects · 制作実績

| Project | Technology | Status |
| --- | --- | --- |
| [StockFlow](https://github.com/batuhanfkose/stockflow-jawa) | Java · Spring Boot | Early development / 開発初期 |
| SafeBite Japan | Flutter · Japanese OCR | Prototype; source private / 試作・ソース非公開 |
| [BlogForge](https://github.com/batuhanfkose/BlogForge-project) | HTML · CSS · JavaScript | Coursework / 授業制作 |
| [Game Showcase](https://github.com/batuhanfkose/Game-showcase) | Game design | Archive / 制作記録 |
| [Design Showcase](https://github.com/batuhanfkose/Design-showcase) | Visual design | Selected work / 作品集 |

## Deployment · 公開方法

This repository is structured for GitHub Pages with `index.html` at the root. For deployment, configure GitHub Pages to publish from the `main` branch and root directory.

GitHub Pagesでは、公開元を`main`ブランチのルートディレクトリに設定することで公開できます。
