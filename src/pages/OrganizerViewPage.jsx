import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import BrandLogo from "../components/BrandLogo";

export default function OrganizerViewPage({ account }) {
  const today = new Date().toISOString().slice(0, 10);
  const [assignment, setAssignment] = useState(null);
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState("");
  const [matchStatus, setMatchStatus] = useState("live");
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [eventTeam, setEventTeam] = useState("");
  const [eventType, setEventType] = useState("goal");
  const [scorer, setScorer] = useState("");
  const [assist, setAssist] = useState("");
  const [minute, setMinute] = useState("");
  const [subject, setSubject] = useState("");
  const [violationType, setViolationType] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function load() {
      const [a, assignmentRes] = await Promise.all([
        supabase.from("organizer_assignments").select("*, organizer_groups(name), rotation_places(place_name,shift_label)").eq("profile_id", account.id).eq("event_day", today).maybeSingle(),
        supabase.from("match_organizer_assignments").select("match_id").eq("organizer_profile_id", account.id),
      ]);
      const failure = [a.error, assignmentRes.error].find(Boolean);
      if (failure) setErrorMsg(failure.message);
      else {
        setAssignment(a.data);
        const ids = (assignmentRes.data || []).map((r) => r.match_id);
        if (ids.length) {
          const { data, error } = await supabase.from("matches").select("id,event_day,sport,status,home_score,away_score,home_team_id,away_team_id").in("id", ids).order("kickoff_at");
          if (error) setErrorMsg(error.message); else setMatches(data || []);
        }
      }
    }
    load();
  }, [account.id, today]);

  async function saveMatch(e) {
    e.preventDefault();
    setMessage(""); setErrorMsg("");
    const { error } = await supabase.from("matches").update({ status: matchStatus, home_score: Number(homeScore), away_score: Number(awayScore), updated_at: new Date().toISOString() }).eq("id", selectedMatch);
    if (error) setErrorMsg(error.message); else setMessage("تم تحديث النتيجة والحالة.");
  }

  async function saveViolation(e) {
    e.preventDefault();
    setMessage(""); setErrorMsg("");
    if (!subject.trim() || !violationType.trim()) { setErrorMsg("يرجى إدخال اسم المخالِف ونوع المخالفة."); return; }
    const { error } = await supabase.from("day_violations").insert({ event_day: today, subject_name: subject.trim(), violation_type: violationType.trim(), notes: notes.trim() || null, recorded_by: account.id });
    if (error) setErrorMsg(error.message); else { setMessage("تم تسجيل المخالفة."); setSubject(""); setViolationType(""); setNotes(""); }
  }

  async function saveEvent(e) {
    e.preventDefault();
    setMessage(""); setErrorMsg("");
    const { error } = await supabase.from("match_events").insert({
      match_id: selectedMatch,
      team_id: eventTeam,
      event_type: eventType,
      scorer_participant_id: scorer || null,
      assist_participant_id: assist || null,
      minute_or_period: minute || null,
      created_by: account.id,
    });
    if (error) setErrorMsg(error.message);
    else { setMessage("تم إضافة حدث المباراة."); setScorer(""); setAssist(""); setMinute(""); }
  }

  return (
    <div className="grid-2">
      <div className="card"><div className="card-header"><div style={{ display: "flex", alignItems: "center", gap: 10 }}><BrandLogo src="/logos/we-league-sports.jpeg" alt="دوري مدارس WE" fallbackLabel="WE League" className="brand-logo-img sports-compact" /><h3>الشيفت المعين</h3></div></div>
        <p><strong>المجموعة:</strong> {assignment?.organizer_groups?.name || "غير معين"}</p><p><strong>المكان:</strong> {assignment?.rotation_places?.place_name || "غير معين"}</p><p><strong>الشيفت:</strong> {assignment?.rotation_places?.shift_label || "غير محدد"}</p>
      </div>
      <div className="card"><div className="card-header"><h3>تسجيل مخالفة يومية</h3></div>
        {message && <div className="alert-box alert-success">{message}</div>} {errorMsg && <div className="alert-box alert-error">{errorMsg}</div>}
        <form onSubmit={saveViolation}><div className="form-group"><label>اسم المخالِف</label><input className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} /></div><div className="form-group"><label>نوع المخالفة</label><input className="form-control" value={violationType} onChange={(e) => setViolationType(e.target.value)} /></div><div className="form-group"><label>ملاحظات</label><input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} /></div><button className="btn btn-accent" type="submit">حفظ المخالفة</button></form>
      </div>
      <div className="card" style={{ gridColumn: "1 / -1" }}><div className="card-header"><h3>تحديث المباريات المعينة فقط</h3></div>
        <form onSubmit={saveMatch}><div className="grid-2"><div className="form-group"><label>المباراة</label><select className="form-control" value={selectedMatch} onChange={(e) => setSelectedMatch(e.target.value)}><option value="">اختر</option>{matches.map((m) => <option key={m.id} value={m.id}>{m.event_day} — {m.sport}</option>)}</select></div><div className="form-group"><label>الحالة</label><select className="form-control" value={matchStatus} onChange={(e) => setMatchStatus(e.target.value)}><option value="live">live</option><option value="finished">finished</option><option value="postponed">postponed</option></select></div><div className="form-group"><label>هدف/نقاط الفريق المضيف</label><input type="number" min="0" className="form-control" value={homeScore} onChange={(e) => setHomeScore(e.target.value)} /></div><div className="form-group"><label>هدف/نقاط الفريق الضيف</label><input type="number" min="0" className="form-control" value={awayScore} onChange={(e) => setAwayScore(e.target.value)} /></div></div><button className="btn btn-primary" type="submit">حفظ النتيجة</button></form>
      </div>
      <div className="card" style={{ gridColumn: "1 / -1" }}><div className="card-header"><h3>إضافة أحداث تحليلات المباراة</h3></div>
        <form onSubmit={saveEvent}>
          <div className="grid-2">
            <div className="form-group"><label>المباراة</label><select className="form-control" value={selectedMatch} onChange={(e) => setSelectedMatch(e.target.value)} required><option value="">اختر</option>{matches.map((m) => <option key={m.id} value={m.id}>{m.event_day} — {m.sport}</option>)}</select></div>
            <div className="form-group"><label>الفريق</label><select className="form-control" value={eventTeam} onChange={(e) => setEventTeam(e.target.value)} required><option value="">اختر</option>{matches.find((m) => m.id === selectedMatch)?.home_team_id && <option value={matches.find((m) => m.id === selectedMatch).home_team_id}>الفريق المضيف</option>}{matches.find((m) => m.id === selectedMatch)?.away_team_id && <option value={matches.find((m) => m.id === selectedMatch).away_team_id}>الفريق الضيف</option>}</select></div>
            <div className="form-group"><label>نوع الحدث</label><select className="form-control" value={eventType} onChange={(e) => setEventType(e.target.value)}><option value="goal">goal</option><option value="assist_goal">assist_goal</option><option value="own_goal">own_goal</option><option value="point">point</option><option value="yellow_card">yellow_card</option><option value="red_card">red_card</option></select></div>
            <div className="form-group"><label>الدقيقة/الفترة</label><input className="form-control" value={minute} onChange={(e) => setMinute(e.target.value)} /></div>
            <div className="form-group"><label>معرف المسجل</label><input className="form-control" value={scorer} onChange={(e) => setScorer(e.target.value)} /></div>
            <div className="form-group"><label>معرف الممرر</label><input className="form-control" value={assist} onChange={(e) => setAssist(e.target.value)} /></div>
          </div>
          <button className="btn btn-accent" type="submit">حفظ الحدث</button>
        </form>
      </div>
    </div>
  );
}
