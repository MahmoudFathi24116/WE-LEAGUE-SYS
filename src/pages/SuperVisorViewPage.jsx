import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import BrandLogo from "../components/BrandLogo";

export default function SupervisorViewPage({ account }) {
  const today = new Date().toISOString().slice(0, 10);
  const [school, setSchool] = useState(null);
  const [players, setPlayers] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      if (!account?.school_id) throw new Error("الحساب غير مرتبط بمدرسة.");
      const [schoolRes, participantsRes] = await Promise.all([
        supabase.from("schools").select("id,governorate_name,school_title").eq("id", account.school_id).maybeSingle(),
        supabase.from("participants").select("id,full_name,team_id,sport,grade_level,position_or_role").eq("school_id", account.school_id).order("seq_no"),
      ]);
      if (schoolRes.error) throw schoolRes.error;
      if (participantsRes.error) throw participantsRes.error;
      const list = participantsRes.data || [];
      setSchool(schoolRes.data);
      setPlayers(list);
      const ids = list.map((p) => p.id);
      const map = Object.fromEntries(list.map((p) => [p.id, "present"]));
      if (ids.length) {
        const { data, error } = await supabase.from("daily_player_attendance").select("participant_id,status").eq("event_day", today).in("participant_id", ids);
        if (error) throw error;
        (data || []).forEach((row) => { map[row.participant_id] = row.status; });
      }
      setStatuses(map);
    } catch (err) {
      setErrorMsg(err.message || "تعذر تحميل بيانات المدرسة.");
    } finally {
      setLoading(false);
    }
  }, [account?.school_id, today]);

  useEffect(() => { load(); }, [load]);

  async function save() {
    setSaving(true);
    setMessage("");
    setErrorMsg("");
    const rows = players.map((p) => ({
      participant_id: p.id,
      team_id: p.team_id,
      school_id: account.school_id,
      event_day: today,
      status: statuses[p.id] || "present",
      submitted_by_supervisor: true,
      submitted_at: new Date().toISOString(),
      updated_by: account.id,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("daily_player_attendance").upsert(rows, { onConflict: "participant_id,event_day" });
    setSaving(false);
    if (error) setErrorMsg(error.message);
    else setMessage("تم إرسال كشف الحضور والغياب للمشرف بنجاح.");
  }

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BrandLogo src="/logos/we-league-sports.jpeg" alt="دوري مدارس WE" fallbackLabel="WE League" className="brand-logo-img sports-compact" />
          <div><h3>حضور لاعبي {school?.governorate_name || "مدرسة المشرف"}</h3><p style={{ color: "var(--we-muted)", fontSize: "0.82rem" }}>اليوم: {today}</p></div>
        </div>
        <span className="badge badge-purple">نطاق المدرسة فقط</span>
      </div>
      {message && <div className="alert-box alert-success">{message}</div>}
      {errorMsg && <div className="alert-box alert-error">{errorMsg}</div>}
      {loading ? <p>جاري تحميل اللاعبين...</p> : (
        <>
          <div className="table-wrap"><table><thead><tr><th>#</th><th>الاسم</th><th>اللعبة</th><th>الصف/الدور</th><th>الحالة</th></tr></thead>
            <tbody>{players.map((p, i) => <tr key={p.id}><td>{i + 1}</td><td><strong>{p.full_name}</strong></td><td>{p.sport === "football_boys" ? "كرة قدم" : "طائرة"}</td><td>{p.grade_level || p.position_or_role || "—"}</td><td><select className="form-control" value={statuses[p.id] || "present"} onChange={(e) => setStatuses((x) => ({ ...x, [p.id]: e.target.value }))}><option value="present">حاضر</option><option value="absent">غائب</option><option value="excused">بعذر</option></select></td></tr>)}</tbody>
          </table></div>
          <button type="button" className="btn btn-success" style={{ marginTop: 16 }} onClick={save} disabled={saving}>{saving ? "جاري الإرسال..." : "إرسال كشف الحضور"}</button>
        </>
      )}
    </div>
  );
}
