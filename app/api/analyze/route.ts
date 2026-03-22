import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function buildPrompt(
  genres: string,
  regions: string,
  videoType: string,
  extra: string,
  depth: string
): string {
  const deepNote =
    depth === "deep"
      ? "各悩みに対してより詳細な心理的背景も含めてください。"
      : "";
  const pc = depth === "deep" ? "10〜12" : "6〜8";
  const ic = depth === "deep" ? "6〜7" : "4〜5";
  return `YouTubeにおける視聴者の悩みリサーチを実施してください。

条件: ジャンル=${genres} / 地域=${regions} / 動画タイプ=${videoType}${extra ? " / キーワード=" + extra : ""}
${deepNote}

以下のJSON形式のみで出力（説明文・コードブロック記号は不要）:
{"summary":"サマリー100文字","pain_points":[{"title":"悩み15文字以内","description":"内容50文字","demand_level":"high","demand_score":85,"keywords":["KW1","KW2"],"emotion":"不安"}],"age_distribution":[{"age":"10代","pct":5,"main_concern":"例"},{"age":"20代","pct":25,"main_concern":"例"},{"age":"30代","pct":30,"main_concern":"例"},{"age":"40代","pct":25,"main_concern":"例"},{"age":"50代","pct":10,"main_concern":"例"},{"age":"60代以上","pct":5,"main_concern":"例"}],"demand_stats":{"total_monthly_views":"4.2億","avg_engagement_rate":"8.3%","growth_rate":"+23%","competition_level":"mid"},"trending_keywords":[{"word":"KW","level":"hot"}],"sample_videos":[{"emoji":"🎯","title":"タイトル","channel":"チャンネル","views":"120万","comments":"3.2K","demand_score":92}],"insights":[{"label":"ラベル","text":"内容80文字"}]}

pain_points=${pc}件、sample_videos=5件、insights=${ic}件、trending_keywords=10件。JSONを必ず最後まで完結させてください。`;
}

function extractJSON(text: string): object | null {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s === -1 || e === -1 || e <= s) return null;
  let raw = text.substring(s, e + 1);
  try {
    return JSON.parse(raw);
  } catch (_) {}
  let opens = 0,
    dep = 0;
  for (const ch of raw) {
    if (ch === "{") dep++;
    if (ch === "}") dep--;
    if (ch === "[") opens++;
    if (ch === "]") opens--;
  }
  raw += "]".repeat(Math.max(0, opens)) + "}".repeat(Math.max(0, dep));
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { genres, regions, videoType, extra, depth } = await req.json();

    if (!genres || !regions || !videoType) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const prompt = buildPrompt(genres, regions, videoType, extra || "", depth || "quick");

    const message = await client.messages.create({
      model: "claude-sonnet-4-5-20251001",
      max_tokens: 8000,
      system:
        "YouTube視聴者インサイトの専門家として、指定されたJSON形式のみで回答してください。説明文・コードブロック記号は一切不要です。",
      messages: [{ role: "user", content: prompt }],
    });

    const rawText = message.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("");

    const parsed = extractJSON(rawText);
    if (!parsed) {
      return NextResponse.json({ error: "JSON parse failed" }, { status: 500 });
    }

    return NextResponse.json(parsed);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
