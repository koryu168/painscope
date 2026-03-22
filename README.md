# PainScope — YouTube Pain Point Research

YouTubeの視聴者が抱える悩みをAIが分析するWebアプリです。  
Next.js + Vercel構成でPC・スマホ両対応。

---

## デプロイ手順（Vercel）

### 1. GitHubにリポジトリを作成してアップロード

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/あなたのユーザー名/painscope.git
git push -u origin main
```

### 2. Vercelにデプロイ

1. https://vercel.com にアクセスしてログイン（GitHubアカウントで可）
2. 「Add New Project」をクリック
3. 作成したGitHubリポジトリを選択して「Import」
4. 「Environment Variables」に以下を追加：
   - Name: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-xxxxxxxxx`（Anthropic APIキー）
5. 「Deploy」をクリック

### 3. 完了

デプロイ完了後、`https://painscope-xxx.vercel.app` のようなURLが発行されます。  
スマホからそのURLにアクセスして使用できます。

---

## ローカル開発

```bash
# 依存パッケージのインストール
npm install

# .env.local を作成
cp .env.example .env.local
# .env.local の ANTHROPIC_API_KEY にAPIキーを入力

# 開発サーバー起動
npm run dev
# → http://localhost:3000 でアクセス
```

---

## ファイル構成

```
painscope/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts   ← APIルート（サーバー側でAnthropicを呼ぶ）
│   ├── layout.tsx
│   └── page.tsx           ← フロントエンド
├── .env.example           ← 環境変数テンプレート
├── package.json
└── next.config.js
```

---

## Anthropic APIキーの取得

1. https://console.anthropic.com にアクセス
2. 「API Keys」→「Create Key」
3. 生成されたキー（`sk-ant-...`）をVercelの環境変数に設定
