import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "PainScope | YouTube Pain Point Research",
  description: "YouTubeの視聴者が抱える悩みをAIがリサーチ・分析",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
