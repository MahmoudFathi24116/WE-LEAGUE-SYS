import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import BrandLogo from "../components/BrandLogo";

export default function PlayerViewPage() {
  const [standings, setStandings] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setErrorMsg("");
      const [s, a, m] = await Promise.all([
        supabase.from("league_standings_view").select("*").order("points", { ascending: false }),
        supabase.from("player_match_analytics_view").select("*").order("goals_or_points", { ascending: false }),
        supabase.from("matches").select("id,event_day,sport,status,home_score,away_score,kickoff_at").order("event_day"),
      ]);
      const failure = [s.error, a.error, m.error].find(Boolean);
      if (failure) setErrorMsg(failure.message);
      else {
        setStandings(s.data || []);
        setAnalytics(a.data || []);
        setMatches(m.data || []);
      }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <div className="card">جاري تحميل التحليلات...</div>;
  return (
    <div>
      {errorMsg && <div className="alert-box alert-error">{errorMsg}</div>}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BrandLogo src="/logos/we-league-sports.jpeg" alt="دوري مدارس WE" fallbackLabel="WE League" className="brand-logo-img sports-compact" />
            <h3>تحليلات الدوري — قراءة فقط</h3>
          </div>
          <span className="badge badge-purple">لاعب</span>
        </div>
        <div className="table-wrap">
          <table><thead><tr><th>الفريق</th><th>المحافظة</th><th>لعب</th><th>فوز</th><th>تعادل</th><th>خسارة</th><th>النقاط</th></tr></thead>
            <tbody>{standings.map((r) => <tr key={r.team_id}><td><strong>{r.team_name}</strong></td><td>{r.governorate_name}</td><td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td><strong>{r.points}</strong></td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className="grid-2">
        <div className="card"><div className="card-header"><h3>تحليلات اللاعبين</h3></div>
          <div className="table-wrap"><table><thead><tr><th>اللاعب</th><th>الفريق</th><th>الأهداف/النقاط</th><th>تمريرات حاسمة</th></tr></thead>
            <tbody>{analytics.map((r) => <tr key={r.participant_id}><td>{r.full_name}</td><td>{r.team_name}</td><td>{r.goals_or_points}</td><td>{r.assists}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="card"><div className="card-header"><h3>المباريات</h3></div>
          <div className="table-wrap"><table><thead><tr><th>اليوم</th><th>اللعبة</th><th>الحالة</th><th>النتيجة</th></tr></thead>
            <tbody>{matches.map((m) => <tr key={m.id}><td>{m.event_day}</td><td>{m.sport === "football_boys" ? "كرة قدم" : "طائرة"}</td><td>{m.status}</td><td>{m.home_score} - {m.away_score}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>
    </div>
  );
}
