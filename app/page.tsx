"use client";
import { useState, useCallback, useRef } from "react";

const GENRE_LIST = [
  { id: "health", label: "🏥 健康・医療" },
  { id: "beauty", label: "💄 美容・ケア" },
  { id: "mental", label: "🧠 メンタル" },
  { id: "finance", label: "💰 お金・副業" },
  { id: "relationship", label: "❤️ 人間関係" },
  { id: "career", label: "💼 キャリア" },
  { id: "parenting", label: "👶 育児・教育" },
  { id: "diet", label: "🥗 ダイエット" },
  { id: "spiritual", label: "✨ スピリチュアル" },
  { id: "selfdev", label: "📈 自己啓発" },
];
const REGION_LIST = [
  { id: "JP", label: "🇯🇵 日本" },
  { id: "US", label: "🇺🇸 米国" },
  { id: "KR", label: "🇰🇷 韓国" },
  { id: "CN", label: "🇨🇳 中国" },
  { id: "EU", label: "🇪🇺 欧州" },
  { id: "SEA", label: "🌏 東南ア" },
  { id: "IN", label: "🇮🇳 インド" },
  { id: "BR", label: "🇧🇷 ブラジル" },
];
const GENRE_NAMES: Record<string, string> = { health:"健康・医療", beauty:"美容・スキンケア", mental:"メンタルヘルス", finance:"お金・副業", relationship:"人間関係・恋愛", career:"キャリア・転職", parenting:"育児・教育", diet:"ダイエット・食事", spiritual:"スピリチュアル・癒し", selfdev:"自己啓発・成長" };
const REGION_NAMES: Record<string, string> = { JP:"日本", US:"アメリカ", KR:"韓国", CN:"中国", EU:"欧州", SEA:"東南アジア", IN:"インド", BR:"ブラジル" };
const AGE_COLORS = ["#4f9eff","#9b6dff","#00e5c0","#ff6b35","#ffd700","#ff3d3d"];
const DEMAND_COLORS: Record<string, string> = { high:"#ff3d3d", mid:"#ff6b35", low:"#4f9eff" };
const INSIGHT_COLORS = ["#00e5c0","#9b6dff","#4f9eff","#ff6b35","#ffd700","#ff3d3d","#4ade80"];
const LOAD_STEPS = ["ジャンル・地域データを整理中...","視聴者の悩みパターンを分析中...","年代別視聴傾向を推定中...","需要スコアを算出中...","AIインサイトを生成中..."];

type PainPoint = { title: string; description: string; demand_level: string; demand_score: number; keywords: string[]; emotion: string };
type AgeRow = { age: string; pct: number; main_concern: string };
type DemandStats = { total_monthly_views: string; avg_engagement_rate: string; growth_rate: string; competition_level: string };
type TrendKw = { word: string; level: string };
type SampleVideo = { emoji: string; title: string; channel: string; views: string; comments: string; demand_score: number };
type Insight = { label: string; text: string };
type Result = { summary: string; pain_points: PainPoint[]; age_distribution: AgeRow[]; demand_stats: DemandStats; trending_keywords: TrendKw[]; sample_videos: SampleVideo[]; insights: Insight[] };

export default function Home() {
  const [videoType, setVideoType] = useState("both");
  const [depth, setDepth] = useState("quick");
  const [genres, setGenres] = useState(["health"]);
  const [regions, setRegions] = useState(["JP"]);
  const [extraKw, setExtraKw] = useState("");
  const [phase, setPhase] = useState<"welcome"|"loading"|"result"|"error">("welcome");
  const [stepIdx, setStepIdx] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [errMsg, setErrMsg] = useState("");
  const [activeTab, setActiveTab] = useState("pain");
  const [painFilter, setPainFilter] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const toggleGenre = (id: string) => setGenres(g => g.includes(id) ? g.filter(x=>x!==id) : [...g,id]);
  const toggleRegion = (id: string) => setRegions(r => r.includes(id) ? r.filter(x=>x!==id) : [...r,id]);

  const runAnalysis = useCallback(async () => {
    if (!genres.length){ alert("ジャンルを1つ以上選んでください"); return; }
    if (!regions.length){ alert("地域を1つ以上選んでください"); return; }
    setSidebarOpen(false);
    setPhase("loading"); setStepIdx(0); setActiveTab("pain"); setPainFilter("all"); setResult(null);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setStepIdx(i => { if(i>=LOAD_STEPS.length-1){ clearInterval(timerRef.current!); return i; } return i+1; });
    }, 1000);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          genres: genres.map(x=>GENRE_NAMES[x]||x).join("、"),
          regions: regions.map(x=>REGION_NAMES[x]||x).join("、"),
          videoType: videoType==="both"?"ショート・長尺両方":videoType==="short"?"ショート動画":"長尺動画",
          extra: extraKw,
          depth,
        }),
      });
      clearInterval(timerRef.current!);
      if (!res.ok) {
        const j = await res.json().catch(()=>({}));
        throw new Error(j?.error || "HTTP " + res.status);
      }
      const data: Result = await res.json();
      if (!data?.pain_points) throw new Error("データの解析に失敗しました");
      setResult(data);
      setPhase("result");
    } catch(e: unknown) {
      clearInterval(timerRef.current!);
      setErrMsg(e instanceof Error ? e.message : "不明なエラー");
      setPhase("error");
    }
  }, [genres, regions, videoType, depth, extraKw]);

  const filteredPains = result?.pain_points?.filter(p=>painFilter==="all"||p.demand_level===painFilter)||[];

  const SidebarContent = () => (
    <div style={{background:"#111118",height:"100%",overflowY:"auto",padding:"16px 0"}}>
      {[
        <div key="type" style={secStyle}>
          <div style={lblStyle}>動画タイプ</div>
          <div style={tgStyle}>
            {[["both","すべて"],["short","ショート"],["long","長尺"]].map(([v,l])=>(
              <button key={v} style={tbStyle(videoType===v)} onClick={()=>setVideoType(v)}>{l}</button>
            ))}
          </div>
        </div>,
        <div key="genre" style={secStyle}>
          <div style={lblStyle}>ジャンル</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4}}>
            {GENRE_LIST.map(g=>(
              <div key={g.id} style={gcStyle(genres.includes(g.id))} onClick={()=>toggleGenre(g.id)}>{g.label}</div>
            ))}
          </div>
        </div>,
        <div key="region" style={secStyle}>
          <div style={lblStyle}>対象地域</div>
          <div style={{display:"flex",flexWrap:"wrap" as const,gap:4}}>
            {REGION_LIST.map(r=>(
              <div key={r.id} style={rcStyle(regions.includes(r.id))} onClick={()=>toggleRegion(r.id)}>{r.label}</div>
            ))}
          </div>
        </div>,
        <div key="kw" style={secStyle}>
          <div style={lblStyle}>追加キーワード（任意）</div>
          <textarea style={taStyle} placeholder={"例：40代 女性 疲れ\n更年期 しんどい"} value={extraKw} onChange={e=>setExtraKw(e.target.value)}/>
        </div>,
        <div key="depth" style={secStyle}>
          <div style={lblStyle}>分析深度</div>
          <div style={tgStyle}>
            {[["quick","クイック"],["deep","ディープ"]].map(([v,l])=>(
              <button key={v} style={tbStyle(depth===v)} onClick={()=>setDepth(v)}>{l}</button>
            ))}
          </div>
        </div>,
        <button key="run" style={runStyle} onClick={runAnalysis} disabled={phase==="loading"}>
          {phase==="loading"?"分析中...":"▶ 分析スタート"}
        </button>
      ]}
    </div>
  );

  return (
    <>
      <style>{globalCss}</style>
      <div style={{fontFamily:"'Noto Sans JP',sans-serif",background:"#0a0a0f",color:"#f0f0f5",minHeight:"100vh",fontSize:14}}>

        {/* Header */}
        <header style={{padding:"14px 18px",borderBottom:"1px solid rgba(255,255,255,0.07)",display:"flex",alignItems:"center",gap:12,position:"sticky",top:0,background:"rgba(10,10,15,0.97)",backdropFilter:"blur(12px)",zIndex:100}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:17,display:"flex",alignItems:"center",gap:8}}>
            ▶ PainScope <span style={{background:"#ff3d3d",color:"#fff",fontSize:9,fontFamily:"'DM Mono',monospace",padding:"2px 6px",borderRadius:3,letterSpacing:1}}>AI</span>
          </div>
          {/* スマホ用ハンバーガー */}
          <button className="hamburger" onClick={()=>setSidebarOpen(o=>!o)} style={{marginLeft:"auto",background:"none",border:"1px solid rgba(255,255,255,0.12)",borderRadius:6,padding:"6px 10px",color:"#f0f0f5",cursor:"pointer",fontSize:14,display:"none"}}>
            {sidebarOpen ? "✕ 閉じる" : "⚙ 設定"}
          </button>
          <div className="live-badge" style={{marginLeft:"auto",fontFamily:"'DM Mono',monospace",fontSize:11,color:"rgba(240,240,245,0.45)",display:"flex",alignItems:"center"}}>
            <span style={{width:6,height:6,borderRadius:"50%",background:"#00e5c0",display:"inline-block",marginRight:5,animation:"psPulse 2s infinite"}}/>LIVE ANALYSIS
          </div>
        </header>

        {/* モバイル用サイドバーオーバーレイ */}
        {sidebarOpen && (
          <div style={{position:"fixed",inset:0,zIndex:200,display:"flex"}}>
            <div style={{width:280,maxWidth:"85vw",background:"#111118",height:"100%",overflowY:"auto",boxShadow:"4px 0 20px rgba(0,0,0,0.5)"}}>
              <SidebarContent/>
            </div>
            <div style={{flex:1,background:"rgba(0,0,0,0.5)"}} onClick={()=>setSidebarOpen(false)}/>
          </div>
        )}

        <div style={{display:"grid",gridTemplateColumns:"260px 1fr",height:"calc(100vh - 57px)"}} className="layout">
          {/* デスクトップサイドバー */}
          <aside className="desktop-sidebar" style={{borderRight:"1px solid rgba(255,255,255,0.07)",overflowY:"auto"}}>
            <SidebarContent/>
          </aside>

          {/* Main */}
          <main style={{overflowY:"auto",background:"#0a0a0f"}}>
            {phase==="welcome" && (
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"55vh",textAlign:"center",padding:"32px 20px"}}>
                <div style={{width:60,height:60,border:"1px solid rgba(255,255,255,0.12)",borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:18,background:"#111118"}}>🔬</div>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,marginBottom:8}}>YouTube Pain Point Research</div>
                <p style={{color:"rgba(240,240,245,0.45)",fontSize:12,maxWidth:320,lineHeight:1.7}}>ジャンル・地域・動画タイプを選択して、視聴者が抱える本音の悩みをAIが深掘りします。</p>
                <p className="mobile-hint" style={{display:"none",marginTop:16,fontSize:11,color:"#4f9eff"}}>上部の「⚙ 設定」から条件を選択してください</p>
              </div>
            )}

            {phase==="error" && (
              <div style={{background:"rgba(255,61,61,0.08)",border:"1px solid rgba(255,61,61,0.2)",borderRadius:8,padding:"12px 16px",fontSize:12,color:"#ff3d3d",margin:20,lineHeight:1.7}}>
                ❌ {errMsg}
              </div>
            )}

            {phase==="loading" && (
              <div style={{padding:"32px 20px"}}>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:700,marginBottom:18}}>分析中...</div>
                {LOAD_STEPS.map((s,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"9px 0",fontSize:12,color:"rgba(240,240,245,0.45)",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
                    <div style={{width:22,height:22,borderRadius:"50%",border:`1px solid ${i<stepIdx?"#00e5c0":i===stepIdx?"#4f9eff":"rgba(255,255,255,0.12)"}`,background:i<stepIdx?"#00e5c0":"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,flexShrink:0,color:i<stepIdx?"#000":"inherit",animation:i===stepIdx?"psRotate 1s linear infinite":undefined}}>
                      {i<stepIdx?"✓":i===stepIdx?"◌":i+1}
                    </div>
                    <div>{s}</div>
                  </div>
                ))}
              </div>
            )}

            {phase==="result" && result && (
              <>
                {/* Tabs */}
                <div style={{display:"flex",borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"0 16px",position:"sticky",top:0,background:"#0a0a0f",zIndex:10,overflowX:"auto"}}>
                  {[["pain","悩みリスト"],["age","年代別"],["demand","需要分析"],["videos","動画例"],["insights","インサイト"]].map(([id,label])=>(
                    <div key={id} style={{padding:"12px 14px",fontSize:11,color:activeTab===id?"#f0f0f5":"rgba(240,240,245,0.45)",cursor:"pointer",borderBottom:activeTab===id?"2px solid #ff3d3d":"2px solid transparent",whiteSpace:"nowrap" as const,fontWeight:500,flexShrink:0}} onClick={()=>setActiveTab(id)}>{label}</div>
                  ))}
                </div>

                {/* Pain */}
                {activeTab==="pain" && (
                  <div style={{padding:"18px 16px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap" as const,gap:8}}>
                      <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,display:"flex",alignItems:"center",gap:8}}>
                        🔴 悩みポイント <span style={bdgR}>{result.pain_points?.length}件</span>
                      </div>
                      <div style={{display:"flex",gap:6}}>
                        <span style={{...bdgR,cursor:"pointer"}} onClick={()=>setPainFilter("high")}>高需要</span>
                        <span style={{...bdgB,cursor:"pointer"}} onClick={()=>setPainFilter("all")}>すべて</span>
                      </div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:10,marginBottom:20}}>
                      {filteredPains.map((p,i)=>(
                        <div key={i} style={{background:"#111118",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:14,position:"relative",overflow:"hidden"}}>
                          <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:DEMAND_COLORS[p.demand_level]||"#4f9eff"}}/>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:6,marginTop:2}}>
                            <span style={p.demand_level==="high"?bdgR:p.demand_level==="mid"?bdgA:bdgB}>
                              {p.demand_level==="high"?"高需要":p.demand_level==="mid"?"中需要":"低需要"}
                            </span>
                            <span style={{fontSize:10,color:"rgba(240,240,245,0.45)",fontFamily:"'DM Mono',monospace"}}>{p.emotion}</span>
                          </div>
                          <div style={{fontSize:13,fontWeight:700,marginBottom:5,lineHeight:1.4}}>{p.title}</div>
                          <div style={{fontSize:11,color:"rgba(240,240,245,0.45)",marginBottom:10,lineHeight:1.6}}>{p.description}</div>
                          <div style={{height:3,background:"#18181f",borderRadius:2,margin:"7px 0",overflow:"hidden"}}>
                            <div style={{height:"100%",borderRadius:2,width:p.demand_score+"%",background:DEMAND_COLORS[p.demand_level]||"#4f9eff"}}/>
                          </div>
                          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:10,color:"rgba(240,240,245,0.45)",fontFamily:"'DM Mono',monospace"}}>
                            <span>{(p.keywords||[]).slice(0,2).join(" / ")}</span>
                            <span>{p.demand_score}/100</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Age */}
                {activeTab==="age" && (
                  <div style={{padding:"18px 16px"}}>
                    <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,marginBottom:14}}>📊 視聴年代分布</div>
                    <div style={{background:"#111118",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:18,marginBottom:14}}>
                      <div style={{fontSize:11,color:"rgba(240,240,245,0.45)"}}>推定視聴者年代ブレイクダウン</div>
                      <div style={{marginTop:14}}>
                        {(result.age_distribution||[]).map((a,i)=>(
                          <div key={i} style={{display:"grid",gridTemplateColumns:"55px 1fr 44px",alignItems:"center",gap:8,marginBottom:8}}>
                            <div style={{color:"rgba(240,240,245,0.45)",fontFamily:"'DM Mono',monospace",fontSize:10}}>{a.age}</div>
                            <div style={{height:20,background:"#18181f",borderRadius:4,overflow:"hidden"}}>
                              <div style={{height:"100%",borderRadius:4,width:a.pct+"%",background:AGE_COLORS[i%AGE_COLORS.length],display:"flex",alignItems:"center",paddingLeft:7,fontSize:9,fontWeight:500,color:"#000",whiteSpace:"nowrap",overflow:"hidden"}}>
                                {a.pct>12?a.main_concern:""}
                              </div>
                            </div>
                            <div style={{color:"rgba(240,240,245,0.45)",fontFamily:"'DM Mono',monospace",textAlign:"right",fontSize:10}}>{a.pct}%</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {(()=>{ const top=(result.age_distribution||[]).reduce((a,b)=>a.pct>b.pct?a:b,{pct:0,age:"",main_concern:""}); return(
                      <div style={insStyle("#00e5c0")}><div style={insLblStyle("#00e5c0")}>年代インサイト</div>最多視聴層は<strong>{top.age}</strong>（{top.pct}%）。主な悩み：{top.main_concern}</div>
                    );})()}
                  </div>
                )}

                {/* Demand */}
                {activeTab==="demand" && (
                  <div style={{padding:"18px 16px"}}>
                    <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,marginBottom:14}}>📈 需要分析サマリー</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
                      {[["#00e5c0",result.demand_stats?.total_monthly_views||"—","月間推定総再生数"],["#4f9eff",result.demand_stats?.avg_engagement_rate||"—","平均エンゲージメント率"],["#4ade80",result.demand_stats?.growth_rate||"—","トレンド成長率"]].map(([color,val,lbl],i)=>(
                        <div key={i} style={{background:"#111118",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:14,textAlign:"center"}}>
                          <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,marginBottom:3,color}}>{val}</div>
                          <div style={{fontSize:9,color:"rgba(240,240,245,0.45)"}}>{lbl}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,marginBottom:12}}>🏷️ 急上昇キーワード</div>
                    <div style={{display:"flex",flexWrap:"wrap" as const,gap:7,marginBottom:20}}>
                      {(result.trending_keywords||[]).map((k,i)=>{
                        const s=k.level==="hot"?{background:"rgba(255,61,61,0.12)",color:"#ff3d3d",borderColor:"rgba(255,61,61,0.2)"}:k.level==="rising"?{background:"rgba(255,215,0,0.1)",color:"#ffd700",borderColor:"rgba(255,215,0,0.2)"}:{background:"rgba(79,158,255,0.12)",color:"#4f9eff",borderColor:"rgba(79,158,255,0.2)"};
                        return <span key={i} style={{padding:"5px 11px",borderRadius:6,fontSize:11,fontWeight:500,border:"1px solid transparent",...s}}>{k.level==="hot"?"🔥":k.level==="rising"?"↗":"·"} {k.word}</span>;
                      })}
                    </div>
                    <div style={insStyle("#00e5c0")}><div style={insLblStyle("#00e5c0")}>市場インサイト</div>競合レベル：{({"high":"競合多い","mid":"競合中程度","low":"競合少ない"} as Record<string,string>)[result.demand_stats?.competition_level]||"—"} ／ {result.summary}</div>
                  </div>
                )}

                {/* Videos */}
                {activeTab==="videos" && (
                  <div style={{padding:"18px 16px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
                      <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700}}>🎬 参考動画タイプ例</div>
                      <span style={bdgT}>AI生成サンプル</span>
                    </div>
                    <div style={{background:"#111118",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,overflow:"hidden",marginBottom:20}}>
                      <div style={{display:"grid",gridTemplateColumns:"50px 1fr 64px 60px 56px",padding:"9px 12px",borderBottom:"1px solid rgba(255,255,255,0.07)",fontSize:"9px",fontFamily:"'DM Mono',monospace",color:"rgba(240,240,245,0.45)",letterSpacing:1,gap:8}}>
                        <div>THUMB</div><div>タイトル</div><div style={{textAlign:"right"}}>再生数</div><div style={{textAlign:"right"}}>コメント</div><div style={{textAlign:"right"}}>需要度</div>
                      </div>
                      {(result.sample_videos||[]).map((v,i)=>(
                        <div key={i} style={{display:"grid",gridTemplateColumns:"50px 1fr 64px 60px 56px",alignItems:"center",padding:"9px 12px",borderBottom:i<(result.sample_videos.length-1)?"1px solid rgba(255,255,255,0.07)":"none",fontSize:11,gap:8}}>
                          <div style={{width:46,height:32,background:"#18181f",borderRadius:4,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>{v.emoji||"🎬"}</div>
                          <div><div style={{fontWeight:500,lineHeight:1.3}}>{v.title}</div><div style={{fontSize:10,color:"rgba(240,240,245,0.45)",marginTop:2}}>{v.channel}</div></div>
                          <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",color:v.demand_score>=80?"#00e5c0":"rgba(240,240,245,0.45)"}}>{v.views}</div>
                          <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",color:"rgba(240,240,245,0.45)"}}>{v.comments}</div>
                          <div style={{textAlign:"right",fontFamily:"'DM Mono',monospace",color:v.demand_score>=80?"#00e5c0":"rgba(240,240,245,0.45)"}}>{v.demand_score}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Insights */}
                {activeTab==="insights" && (
                  <div style={{padding:"18px 16px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
                      <div style={{fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700}}>💡 AIインサイト</div>
                      <span style={bdgP}>DEEP ANALYSIS</span>
                    </div>
                    {(result.insights||[]).map((ins,i)=>(
                      <div key={i} style={insStyle(INSIGHT_COLORS[i%INSIGHT_COLORS.length])}>
                        <div style={insLblStyle(INSIGHT_COLORS[i%INSIGHT_COLORS.length])}>{ins.label}</div>
                        {ins.text}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </>
  );
}

// ── スタイル定数 ──
const secStyle: React.CSSProperties = {padding:"0 14px 16px",marginBottom:4,borderBottom:"1px solid rgba(255,255,255,0.07)"};
const lblStyle: React.CSSProperties = {fontFamily:"'DM Mono',monospace",fontSize:9,letterSpacing:2,color:"rgba(240,240,245,0.45)",textTransform:"uppercase",marginBottom:10,paddingTop:8};
const tgStyle: React.CSSProperties = {display:"flex",gap:3,background:"#18181f",border:"1px solid rgba(255,255,255,0.07)",borderRadius:8,padding:3};
const tbStyle = (on: boolean): React.CSSProperties => ({flex:1,padding:6,border:"none",borderRadius:6,background:on?"#ff3d3d":"transparent",color:on?"#fff":"rgba(240,240,245,0.45)",fontSize:11,fontFamily:"'Noto Sans JP',sans-serif",cursor:"pointer",fontWeight:500});
const gcStyle = (on: boolean): React.CSSProperties => ({padding:"5px 6px",border:`1px solid ${on?"#4f9eff":"rgba(255,255,255,0.07)"}`,borderRadius:5,fontSize:10,cursor:"pointer",textAlign:"center",color:on?"#4f9eff":"rgba(240,240,245,0.45)",fontWeight:500,background:on?"rgba(79,158,255,0.12)":"transparent"});
const rcStyle = (on: boolean): React.CSSProperties => ({padding:"4px 7px",border:`1px solid ${on?"#9b6dff":"rgba(255,255,255,0.07)"}`,borderRadius:4,fontSize:10,cursor:"pointer",color:on?"#9b6dff":"rgba(240,240,245,0.45)",background:on?"rgba(155,109,255,0.15)":"transparent"});
const taStyle: React.CSSProperties = {width:"100%",background:"#18181f",border:"1px solid rgba(255,255,255,0.07)",color:"#f0f0f5",fontFamily:"'Noto Sans JP',sans-serif",fontSize:12,padding:"8px 10px",borderRadius:6,outline:"none",resize:"none",minHeight:56,boxSizing:"border-box"};
const runStyle: React.CSSProperties = {width:"calc(100% - 28px)",margin:14,padding:12,background:"#ff3d3d",color:"#fff",border:"none",borderRadius:8,fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,cursor:"pointer"};
const bdgBase: React.CSSProperties = {fontFamily:"'DM Mono',monospace",fontSize:9,padding:"2px 7px",borderRadius:3,fontWeight:500,letterSpacing:"0.5px"};
const bdgR: React.CSSProperties = {...bdgBase,background:"rgba(255,61,61,0.15)",color:"#ff3d3d",border:"1px solid rgba(255,61,61,0.2)"};
const bdgB: React.CSSProperties = {...bdgBase,background:"rgba(79,158,255,0.12)",color:"#4f9eff",border:"1px solid rgba(79,158,255,0.2)"};
const bdgT: React.CSSProperties = {...bdgBase,background:"rgba(0,229,192,0.1)",color:"#00e5c0",border:"1px solid rgba(0,229,192,0.2)"};
const bdgP: React.CSSProperties = {...bdgBase,background:"rgba(155,109,255,0.12)",color:"#9b6dff",border:"1px solid rgba(155,109,255,0.2)"};
const bdgA: React.CSSProperties = {...bdgBase,background:"rgba(255,215,0,0.1)",color:"#ffd700",border:"1px solid rgba(255,215,0,0.2)"};
const insStyle = (c: string): React.CSSProperties => ({background:"#111118",border:"1px solid rgba(255,255,255,0.07)",borderLeft:`3px solid ${c}`,borderRadius:"0 10px 10px 0",padding:"12px 14px",marginBottom:10,fontSize:12,lineHeight:1.7});
const insLblStyle = (c: string): React.CSSProperties => ({fontFamily:"'DM Mono',monospace",fontSize:9,letterSpacing:"1.5px",marginBottom:5,color:c});

const globalCss = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800&family=Noto+Sans+JP:wght@300;400;500;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#0a0a0f;}
  @keyframes psPulse{0%,100%{opacity:1}50%{opacity:0.3}}
  @keyframes psRotate{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  ::-webkit-scrollbar{width:3px;height:3px;}
  ::-webkit-scrollbar-track{background:transparent;}
  ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.12);border-radius:2px;}
  @media(max-width:680px){
    .layout{grid-template-columns:1fr !important; height:auto !important;}
    .desktop-sidebar{display:none !important;}
    .hamburger{display:flex !important;}
    .live-badge{display:none !important;}
    .mobile-hint{display:block !important;}
  }
`;
