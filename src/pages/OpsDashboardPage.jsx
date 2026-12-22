import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import BrandLogo from "../components/BrandLogo";
import PersonPicker from "../components/PersonPicker";

const TABS = [
  ["overview", "نظرة عامة"],
  ["checkin", "تحقق الفرق"],
  ["assignments", "المجموعات والشيفتات"],
  ["supplies", "المهمات والمخزون"],
  ["matches", "المباريات والتحليلات"],
  ["violations", "المخالفات والأشياء الجيدة"],
  ["accounts", "الحسابات والطباعة"],
];

export default function OpsDashboardPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [day, setDay] = useState(today);
  const [printSchool, setPrintSchool] = useState("ALL");
  const [printMode, setPrintMode] = useState("");
  const [accountRole, setAccountRole] = useState("organizer");
  const [accountSchool, setAccountSchool] = useState("");
  const [accountStatusRole, setAccountStatusRole] = useState("ALL");
  const [accountStatusSchool, setAccountStatusSchool] = useState("ALL");
  const [accountMember, setAccountMember] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountFullName, setAccountFullName] = useState("");
  const [recipientType, setRecipientType] = useState("player");
  const [recipientSchool, setRecipientSchool] = useState("");
  const [supplyRecipient, setSupplyRecipient] = useState("");
  const [guestName, setGuestName] = useState("");
  const [eventMatch, setEventMatch] = useState("");
  const [eventTeam, setEventTeam] = useState("");
  const [eventScorer, setEventScorer] = useState("");
  const [eventAssist, setEventAssist] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [migrationWarning, setMigrationWarning] = useState("");
  const [absenceReason, setAbsenceReason] = useState("");
  const [absenceOrganizer, setAbsenceOrganizer] = useState("");
  const [showAbsentOnly, setShowAbsentOnly] = useState(false);
  const [groupDutyGroup, setGroupDutyGroup] = useState("");
  const [groupDutyPlace, setGroupDutyPlace] = useState("");
  const [groupDutyDay, setGroupDutyDay] = useState(today);
  const [groupDutyRound, setGroupDutyRound] = useState(1);
  const [schoolDeliveryDay, setSchoolDeliveryDay] = useState(today);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    setMigrationWarning("");
    const optionalQuery = async (query) => {
      const response = await query;
      if (response.error) {
        return { data: [], warning: response.error.message };
      }
      return { data: response.data || [], warning: "" };
    };
    const requests = {
      schools: supabase.from("schools").select("*").order("governorate_name"),
      teams: supabase.from("teams").select("*").order("team_name"),
      participants: supabase.from("participants").select("*").order("seq_no"),
      staff: supabase.from("staff_members").select("*").order("full_name"),
      profiles: supabase
        .from("profiles")
        .select("id,full_name,role,is_active,school_id,staff_id,participant_id")
        .order("full_name"),
      checkins: supabase
        .from("team_check_ins")
        .select("*")
        .order("event_day", { ascending: false }),
      attendance: supabase
        .from("daily_player_attendance")
        .select("*")
        .order("event_day", { ascending: false }),
      groups: supabase
        .from("organizer_groups")
        .select("*")
        .order("group_number"),
      places: supabase.from("rotation_places").select("*").order("shift_order"),
      assignments: supabase
        .from("organizer_assignments")
        .select("*")
        .order("event_day", { ascending: false }),
      supplies: supabase.from("supply_items").select("*").order("name"),
      stock: supabase.from("supply_stock_summary").select("*").order("name"),
      allocations: supabase
        .from("supply_allocations")
        .select("*")
        .order("created_at", { ascending: false }),
      matches: supabase
        .from("matches")
        .select("*")
        .order("event_day", { ascending: false }),
      matchAssignments: supabase
        .from("match_organizer_assignments")
        .select("*"),
      events: supabase
        .from("match_events")
        .select("*")
        .order("created_at", { ascending: false }),
      violations: supabase
        .from("day_violations")
        .select("*")
        .order("created_at", { ascending: false }),
      good: supabase
        .from("good_things_history")
        .select("*")
        .order("created_at", { ascending: false }),
      groupMembers: optionalQuery(
        supabase
          .from("organizer_group_members")
          .select("*")
          .order("created_at"),
      ),
      organizerAttendance: optionalQuery(
        supabase
          .from("organizer_attendance")
          .select("*")
          .order("event_day", { ascending: false }),
      ),
      schoolDelivery: optionalQuery(
        supabase
          .from("school_delivery_status")
          .select("*")
          .order("event_day", { ascending: false }),
      ),
    };
    const entries = await Promise.all(
      Object.entries(requests).map(async ([k, p]) => [k, await p]),
    );
    const failure = entries.map(([, r]) => r.error).find(Boolean);
    const warnings = entries
      .map(([, r]) => r.warning)
      .filter(Boolean)
      .join(" ");
    setMigrationWarning(warnings);
    if (failure) setErrorMsg(failure.message);
    else
      setData(Object.fromEntries(entries.map(([k, r]) => [k, r.data || []])));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function success(text) {
    setMessage(text);
    setErrorMsg("");
  }
  function failure(err) {
    setErrorMsg(err?.message || "تعذر تنفيذ العملية.");
    setMessage("");
  }

  async function checkIn(teamId, checkedIn, isOnTime) {
    const { error } = await supabase.from("team_check_ins").upsert(
      {
        team_id: teamId,
        event_day: day,
        checked_in: checkedIn,
        is_on_time: isOnTime,
        checked_in_at: new Date().toISOString(),
      },
      { onConflict: "team_id,event_day" },
    );
    if (error) failure(error);
    else {
      success("تم تحديث تحقق الفريق.");
      load();
    }
  }

  async function addGroup(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("organizer_groups").insert({
      group_number: 5,
      name: fd.get("name"),
      description: fd.get("description") || null,
    });
    if (error) failure(error);
    else {
      success("تمت إضافة المجموعة.");
      e.currentTarget.reset();
      load();
    }
  }

  async function editGroup(e) {
    e.preventDefault();
    setBusyAction("edit-group");
    setErrorMsg("");
    setMessage("");
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("organizer_groups")
      .update({
        name: fd.get("name"),
        description: fd.get("description") || null,
      })
      .eq("id", fd.get("group"));
    setBusyAction("");
    if (error) failure(error);
    else {
      success("تم تحديث بيانات المجموعة.");
      e.currentTarget.reset();
      load();
    }
  }

  async function addPlace(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("rotation_places").insert({
      group_number: 5,
      place_name: fd.get("place_name"),
      shift_order: Number(fd.get("shift_order")),
      shift_label: fd.get("shift_label") || null,
      is_fixed_role: fd.get("fixed") === "on",
    });
    if (error) failure(error);
    else {
      success("تمت إضافة مكان الشيفت.");
      e.currentTarget.reset();
      load();
    }
  }

  async function assignOrganizer(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("organizer_assignments").upsert(
      {
        profile_id: fd.get("profile"),
        organizer_group_id: fd.get("group") || null,
        rotation_place_id: fd.get("place") || null,
        event_day: fd.get("day"),
        rotation_round: Number(fd.get("round")) || 1,
        is_present: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,event_day" },
    );
    if (error) failure(error);
    else {
      success("تم تعيين المنظم.");
      load();
    }
  }

  async function updateOrganizerAttendance(profileId, isAbsent, reason = "") {
    setBusyAction(`attendance-${profileId}`);
    setErrorMsg("");
    setMessage("");
    const groupMember = groupMembers.find(
      (member) => member.profile_id === profileId && member.is_active,
    );
    const currentAssignment = (data.assignments || []).find(
      (assignment) =>
        assignment.profile_id === profileId && assignment.event_day === day,
    );
    const { error } = await supabase.from("organizer_attendance").upsert(
      {
        profile_id: profileId,
        event_day: day,
        organizer_group_id: groupMember?.organizer_group_id || null,
        rotation_place_id: currentAssignment?.rotation_place_id || null,
        is_absent: isAbsent,
        absence_reason: isAbsent ? reason.trim() || null : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,event_day" },
    );
    setBusyAction("");
    if (error) failure(error);
    else {
      success(isAbsent ? "تم تسجيل غياب المنظم." : "تم إرجاع المنظم للحضور.");
      setAbsenceReason("");
      load();
    }
  }

  async function addGroupMember(e) {
    e.preventDefault();
    setBusyAction("add-group-member");
    setErrorMsg("");
    setMessage("");
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("organizer_group_members").upsert(
      {
        organizer_group_id: fd.get("group"),
        profile_id: fd.get("profile"),
        is_active: true,
      },
      { onConflict: "organizer_group_id,profile_id" },
    );
    setBusyAction("");
    if (error) failure(error);
    else {
      success("تمت إضافة المنظم إلى المجموعة.");
      e.currentTarget.reset();
      load();
    }
  }

  async function assignOrganizerGroup(e) {
    e.preventDefault();
    setBusyAction("assign-group");
    setErrorMsg("");
    setMessage("");
    if (!groupDutyGroup || !groupDutyPlace) {
      setBusyAction("");
      failure(new Error("يرجى اختيار المجموعة والمكان."));
      return;
    }
    if (!presentGroupMembers.length) {
      setBusyAction("");
      failure(new Error("لا يوجد منظمون حاضرون في هذه المجموعة."));
      return;
    }
    const rows = presentGroupMembers.map((member) => ({
      profile_id: member.profile_id,
      organizer_group_id: groupDutyGroup,
      rotation_place_id: groupDutyPlace,
      event_day: groupDutyDay,
      rotation_round: groupDutyRound,
      is_present: true,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("organizer_assignments")
      .upsert(rows, { onConflict: "profile_id,event_day" });
    setBusyAction("");
    if (error) failure(error);
    else {
      success(
        `تم تعيين المجموعة بالكامل (${presentGroupMembers.length} منظمين حاضرون).`,
      );
      load();
    }
  }

  async function rotateOrganizerGroups() {
    setBusyAction("rotate-groups");
    setErrorMsg("");
    setMessage("");
    const places = [...(data.places || [])].sort(
      (a, b) => a.shift_order - b.shift_order,
    );
    if (!places.length) {
      setBusyAction("");
      failure(new Error("لا توجد أماكن تدوير متاحة."));
      return;
    }
    const rows = [];
    for (const group of organizerGroups) {
      const members = groupMembers.filter(
        (member) => member.organizer_group_id === group.id && member.is_active,
      );
      if (!members.length) continue;
      const present = members.filter(
        (member) =>
          attendanceByProfile.get(member.profile_id)?.is_absent !== true,
      );
      if (!present.length) continue;
      const current = (data.assignments || []).find(
        (assignment) =>
          assignment.organizer_group_id === group.id &&
          assignment.event_day === day,
      );
      const currentIndex = places.findIndex(
        (place) => place.id === current?.rotation_place_id,
      );
      const nextPlace =
        currentIndex >= 0
          ? places[(currentIndex + 1) % places.length]
          : places[0];
      const round =
        Math.max(
          0,
          ...(data.assignments || [])
            .filter(
              (assignment) =>
                assignment.organizer_group_id === group.id &&
                assignment.event_day === day,
            )
            .map((assignment) => Number(assignment.rotation_round) || 0),
        ) + 1;
      present.forEach((member) =>
        rows.push({
          profile_id: member.profile_id,
          organizer_group_id: group.id,
          rotation_place_id: nextPlace.id,
          event_day: day,
          rotation_round: round,
          is_present: true,
          updated_at: new Date().toISOString(),
        }),
      );
    }
    if (!rows.length) {
      setBusyAction("");
      failure(new Error("لا توجد مجموعات بها منظمون حاضرون للتدوير."));
      return;
    }
    const { error } = await supabase
      .from("organizer_assignments")
      .upsert(rows, { onConflict: "profile_id,event_day" });
    setBusyAction("");
    if (error) failure(error);
    else {
      success(`تم تدوير ${rows.length} منظم حاضراً عبر مجموعاتهم.`);
      load();
    }
  }

  async function addSupply(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("supply_items").insert({
      name: fd.get("name"),
      unit: fd.get("unit") || "قطعة",
      total_stock: Number(fd.get("stock")) || 0,
    });
    if (error) failure(error);
    else {
      success("تمت إضافة المادة.");
      e.currentTarget.reset();
      load();
    }
  }

  async function updateSupply(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("supply_items")
      .update({
        name: fd.get("name"),
        unit: fd.get("unit"),
        total_stock: Number(fd.get("stock")),
      })
      .eq("id", fd.get("item"));
    if (error) failure(error);
    else {
      success("تم تحديث المادة والمخزون.");
      load();
    }
  }

  async function allocateSupply(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const recipient = recipientType;
    const row = {
      supply_item_id: fd.get("item"),
      event_day: fd.get("day"),
      recipient_type: recipient,
      quantity: Number(fd.get("quantity")),
      notes: fd.get("notes") || null,
    };
    if (recipient === "player") row.participant_id = supplyRecipient;
    if (recipient === "staff") row.staff_id = supplyRecipient;
    if (recipient === "guest") row.guest_name = guestName.trim();
    if (!row.participant_id && !row.staff_id && !row.guest_name) {
      failure(new Error("يرجى اختيار المستلم بالاسم."));
      return;
    }
    const { error } = await supabase.from("supply_allocations").insert(row);
    if (error) failure(error);
    else {
      success("تم تخصيص المادة.");
      load();
    }
  }

  async function toggleReceipt(id, received) {
    const { error } = await supabase
      .from("supply_allocations")
      .update({
        received: !received,
        received_at: !received ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) failure(error);
    else {
      success("تم تحديث الاستلام.");
      load();
    }
  }

  async function toggleWholeSchoolDelivery(schoolId) {
    setBusyAction(`delivery-${schoolId}`);
    setErrorMsg("");
    setMessage("");
    const current = (data.schoolDelivery || []).find(
      (status) =>
        status.school_id === schoolId && status.event_day === schoolDeliveryDay,
    );
    const delivered = !current?.delivered;
    if (delivered) {
      const schoolAllocations = (data.allocations || []).filter(
        (allocation) =>
          allocation.event_day === schoolDeliveryDay &&
          (participants.find(
            (participant) => participant.id === allocation.participant_id,
          )?.school_id === schoolId ||
            staff.find((member) => member.id === allocation.staff_id)
              ?.school_id === schoolId),
      );
      const requiredByItem = new Map();
      schoolAllocations.forEach((allocation) => {
        requiredByItem.set(
          allocation.supply_item_id,
          (requiredByItem.get(allocation.supply_item_id) || 0) +
            allocation.quantity,
        );
      });
      const insufficient = [...requiredByItem.entries()].find(
        ([itemId, required]) => {
          const stockItem = (data.stock || []).find(
            (item) => item.supply_item_id === itemId,
          );
          return Number(stockItem?.remaining_stock ?? 0) < required;
        },
      );
      if (insufficient) {
        setBusyAction("");
        const item = (data.supplies || []).find(
          (supply) => supply.id === insufficient[0],
        );
        failure(
          new Error(
            `المخزون غير كافٍ لتسليم ${item?.name || "المادة"}: المطلوب ${insufficient[1]}.`,
          ),
        );
        return;
      }
      const optimistic = {
        id: current?.id || `optimistic-${schoolId}`,
        school_id: schoolId,
        event_day: schoolDeliveryDay,
        delivered,
        delivered_at: delivered ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };
      setData((currentData) => ({
        ...currentData,
        schoolDelivery: [
          ...(currentData.schoolDelivery || []).filter(
            (status) =>
              !(
                status.school_id === schoolId &&
                status.event_day === schoolDeliveryDay
              ),
          ),
          optimistic,
        ],
      }));
      const { error } = await supabase.from("school_delivery_status").upsert(
        {
          school_id: schoolId,
          event_day: schoolDeliveryDay,
          delivered,
          delivered_at: delivered ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "school_id,event_day" },
      );
      setBusyAction("");
      if (error) {
        load();
        failure(error);
      } else {
        success(
          delivered
            ? "تم تسجيل تسليم المدرسة بالكامل."
            : "تم إرجاع حالة تسليم المدرسة إلى لم يتم التسليم.",
        );
        load();
      }
    }
  }

  async function updateMatch(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("matches")
      .update({
        status: fd.get("status"),
        home_score: Number(fd.get("home")),
        away_score: Number(fd.get("away")),
        updated_at: new Date().toISOString(),
      })
      .eq("id", fd.get("match"));
    if (error) failure(error);
    else {
      success("تم تحديث المباراة.");
      load();
    }
  }

  async function addMatch(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const row = {
      event_day: fd.get("day"),
      sport: fd.get("sport"),
      home_team_id: fd.get("home"),
      away_team_id: fd.get("away"),
      venue_name: fd.get("venue") || "ملعب الغربية",
      kickoff_at: fd.get("kickoff") || null,
      status: "scheduled",
    };
    const { error } = await supabase.from("matches").insert(row);
    if (error) failure(error);
    else {
      success("تمت إضافة المباراة.");
      e.currentTarget.reset();
      load();
    }
  }

  async function addEvent(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!eventMatch || !eventTeam) {
      failure(new Error("يرجى اختيار المباراة والفريق."));
      return;
    }
    const row = {
      match_id: eventMatch,
      team_id: eventTeam,
      event_type: fd.get("event"),
      minute_or_period: fd.get("minute") || null,
      scorer_participant_id: eventScorer || null,
      assist_participant_id: eventAssist || null,
    };
    const { error } = await supabase.from("match_events").insert(row);
    if (error) failure(error);
    else {
      success("تمت إضافة حدث المباراة.");
      load();
    }
  }

  async function assignMatch(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("match_organizer_assignments")
      .upsert({
        match_id: fd.get("match"),
        organizer_profile_id: fd.get("profile"),
      });
    if (error) failure(error);
    else {
      success("تم تعيين المنظم للمباراة.");
      load();
    }
  }

  async function addHistory(e, table) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const row = {
      event_day: fd.get("day"),
      subject_name: fd.get("subject"),
      notes: fd.get("notes") || null,
    };
    if (table === "day_violations") row.violation_type = fd.get("category");
    else row.category = fd.get("category");
    const { error } = await supabase.from(table).insert(row);
    if (error) failure(error);
    else {
      success("تم حفظ السجل.");
      e.currentTarget.reset();
      load();
    }
  }

  async function createAccount(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const role = fd.get("role");
    if (!accountEmail || !accountPassword || !accountFullName) {
      failure(new Error("يرجى اختيار العضو وإكمال بيانات الحساب المولدة."));
      return;
    }
    if (role !== "organizer" && (!accountSchool || !accountMember)) {
      failure(new Error("يرجى اختيار المدرسة والعضو بالاسم."));
      return;
    }
    const body = {
      email: accountEmail,
      password: accountPassword,
      full_name: accountFullName,
      role,
    };
    if (role === "supervisor") {
      body.school_id = accountSchool;
      body.staff_id = accountMember;
    }
    if (role === "player") {
      const participant = participants.find((p) => p.id === accountMember);
      body.participant_id = accountMember;
      body.school_id = participant?.school_id || accountSchool;
    }
    const { error } = await supabase.functions.invoke("create-user-account", {
      body,
    });
    if (error) failure(error);
    else {
      success("تم إنشاء الحساب عبر Edge Function.");
      e.currentTarget.reset();
      setAccountRole("organizer");
      setAccountSchool("");
      setAccountMember("");
      setAccountEmail("");
      setAccountPassword("");
      setAccountFullName("");
      load();
    }
  }

  function generatePassword() {
    const alphabet =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
    const values = new Uint32Array(18);
    crypto.getRandomValues(values);
    setAccountPassword(
      Array.from(values, (value) => alphabet[value % alphabet.length]).join(""),
    );
  }

  function selectAccountMember(id) {
    setAccountMember(id);
    const member =
      accountRole === "player"
        ? participants.find((item) => item.id === id)
        : staff.find((item) => item.id === id);
    if (!member) return;
    setAccountFullName(member.full_name);
    const school = schools.find((item) => item.id === member.school_id);
    const schoolSlugs = {
      الغربية: "gharbiya",
      الدقهلية: "dakahlia",
      "كفر الشيخ": "kafr-el-sheikh",
      المنوفية: "menoufia",
      البحيرة: "behira",
    };
    const slug = schoolSlugs[school?.governorate_name] || "group5";
    setAccountEmail(
      `group5.${slug}.${accountRole}.${member.national_id || id}@example.com`,
    );
    generatePassword();
  }

  function setOrganizerName(fullName) {
    setAccountFullName(fullName);
    const suffix = crypto.randomUUID().slice(0, 8);
    setAccountEmail(`group5.organizer.${suffix}@example.com`);
    generatePassword();
  }

  function printSheet(mode) {
    setPrintMode(mode);
    setTimeout(() => window.print(), 120);
  }

  const schools = data.schools || [],
    teams = data.teams || [],
    participants = data.participants || [],
    staff = data.staff || [];
  const profiles = data.profiles || [],
    checkins = data.checkins || [],
    attendance = data.attendance || [];
  const organizers = profiles.filter((p) => p.role === "organizer");
  const groupMembers = data.groupMembers || [];
  const organizerAttendance = data.organizerAttendance || [];
  const attendanceByProfile = new Map(
    organizerAttendance
      .filter((row) => row.event_day === day)
      .map((row) => [row.profile_id, row]),
  );
  const attendanceByProfileForDuty = new Map(
    organizerAttendance
      .filter((row) => row.event_day === groupDutyDay)
      .map((row) => [row.profile_id, row]),
  );
  const organizerGroups = data.groups || [];
  const visibleOrganizers = organizers.filter(
    (organizer) =>
      !showAbsentOnly ||
      attendanceByProfile.get(organizer.id)?.is_absent === true,
  );
  const groupMembersForDuty = groupMembers.filter(
    (member) =>
      member.organizer_group_id === groupDutyGroup && member.is_active,
  );
  const presentGroupMembers = groupMembersForDuty.filter(
    (member) =>
      attendanceByProfileForDuty.get(member.profile_id)?.is_absent !== true,
  );
  const absentGroupMembers = groupMembersForDuty.filter(
    (member) =>
      attendanceByProfileForDuty.get(member.profile_id)?.is_absent === true,
  );
  const accountStatusRows = profiles.filter(
    (profile) =>
      (accountStatusRole === "ALL" || profile.role === accountStatusRole) &&
      (accountStatusSchool === "ALL" ||
        profile.school_id === accountStatusSchool),
  );
  const accountMemberOptions = (accountRole === "player" ? participants : staff)
    .filter((member) => member.school_id === accountSchool)
    .map((member) => ({
      id: member.id,
      label: member.full_name,
      detail:
        accountRole === "player"
          ? teams.find((team) => team.id === member.team_id)?.team_name ||
            (member.sport === "football_boys" ? "كرة القدم" : "الكرة الطائرة")
          : member.role_title,
    }));
  const recipientOptions = (recipientType === "player" ? participants : staff)
    .filter((member) => member.school_id === recipientSchool)
    .map((member) => ({
      id: member.id,
      label: member.full_name,
      detail:
        recipientType === "player"
          ? teams.find((team) => team.id === member.team_id)?.team_name ||
            (member.sport === "football_boys" ? "كرة القدم" : "الكرة الطائرة")
          : member.role_title,
    }));
  const selectedEventMatch = (data.matches || []).find(
    (match) => match.id === eventMatch,
  );
  const eventTeamOptions = selectedEventMatch
    ? [selectedEventMatch.home_team_id, selectedEventMatch.away_team_id]
        .map((teamId) => teams.find((team) => team.id === teamId))
        .filter(Boolean)
    : [];
  const eventPlayerOptions = participants
    .filter((participant) => participant.team_id === eventTeam)
    .map((participant) => ({
      id: participant.id,
      label: participant.full_name,
      detail:
        participant.position_or_role ||
        (participant.sport === "football_boys" ? "كرة القدم" : "الكرة الطائرة"),
    }));
  function allocationRecipientName(allocation) {
    if (allocation.recipient_type === "guest") return allocation.guest_name;
    if (allocation.recipient_type === "staff") {
      return staff.find((member) => member.id === allocation.staff_id)
        ?.full_name;
    }
    return participants.find(
      (member) => member.id === allocation.participant_id,
    )?.full_name;
  }
  const printSchools =
    printSchool === "ALL"
      ? schools
      : schools.filter((s) => s.id === printSchool);
  const checkedPlayers = participants.filter(
    (p) =>
      printSchools.some((s) => s.id === p.school_id) &&
      attendance.some(
        (a) =>
          a.participant_id === p.id &&
          a.event_day === day &&
          a.status === "present",
      ),
  );
  const staffCards = [];
  const staffMap = new Map();
  staff
    .filter((s) => printSchools.some((x) => x.id === s.school_id))
    .forEach((s) => {
      const key = s.national_id || s.full_name;
      if (!staffMap.has(key))
        staffMap.set(key, { ...s, roles: [s.role_title] });
      else staffMap.get(key).roles.push(s.role_title);
    });
  staffMap.forEach((x) =>
    staffCards.push({ ...x, roleText: [...new Set(x.roles)].join(" + ") }),
  );

  return (
    <div>
      <div className="card no-print" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BrandLogo
              src="/logos/we-league-sports.jpeg"
              alt="دوري مدارس WE"
              fallbackLabel="WE League"
              className="brand-logo-img sports-compact"
            />
            <div>
              <h3>لوحة رئيس العمليات</h3>
              <p style={{ color: "var(--we-muted)", fontSize: "0.82rem" }}>
                المجموعة 5 — ملعب الغربية
              </p>
            </div>
          </div>
          <button className="btn btn-outline" onClick={load}>
            تحديث البيانات
          </button>
        </div>
        <div className="dynamic-tabs-bar">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`dyn-tab ${tab === id ? "active" : ""}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {message && <div className="alert-box alert-success">{message}</div>}
        {migrationWarning && (
          <div className="alert-box alert-error">
            يلزم تطبيق migration الخاص بغياب المنظمين ومجموعاتهم وحالة تسليم
            المدارس قبل استخدام هذه الميزات.
          </div>
        )}
        {errorMsg && <div className="alert-box alert-error">{errorMsg}</div>}
      </div>
      {loading ? (
        <div className="card no-print">جاري تحميل البيانات...</div>
      ) : (
        <div className="no-print">
          {tab === "overview" && (
            <div className="grid-4">
              {[
                ["المدارس", schools.length],
                ["الفرق", teams.length],
                ["اللاعبون", participants.length],
                ["المخالفات", (data.violations || []).length],
              ].map(([x, y]) => (
                <div className="stat-card" key={x}>
                  <div className="stat-label">{x}</div>
                  <div className="stat-value">{y}</div>
                </div>
              ))}
            </div>
          )}
          {tab === "checkin" && (
            <div className="card">
              <div className="card-header">
                <h3>تحقق الفرق حسب اليوم</h3>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: "auto" }}
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>الفريق</th>
                      <th>المدرسة</th>
                      <th>الحالة</th>
                      <th>الإجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teams.map((t) => {
                      const row = checkins.find(
                        (c) => c.team_id === t.id && c.event_day === day,
                      );
                      return (
                        <tr key={t.id}>
                          <td>{t.team_name}</td>
                          <td>
                            {
                              schools.find((s) => s.id === t.school_id)
                                ?.governorate_name
                            }
                          </td>
                          <td>
                            {row?.checked_in
                              ? row.is_on_time
                                ? "في الوقت"
                                : "متأخر"
                              : "غير محقق"}
                          </td>
                          <td>
                            <button
                              className="btn btn-success"
                              onClick={() => checkIn(t.id, true, true)}
                            >
                              في الوقت
                            </button>{" "}
                            <button
                              className="btn btn-danger-soft"
                              onClick={() => checkIn(t.id, true, false)}
                            >
                              متأخر
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {tab === "assignments" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3>المجموعات والأماكن</h3>
                </div>
                <form onSubmit={addGroup}>
                  <input
                    name="name"
                    className="form-control"
                    placeholder="اسم المجموعة"
                    required
                  />
                  <input
                    name="description"
                    className="form-control"
                    placeholder="الوصف"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إضافة مجموعة
                  </button>
                </form>
                <form onSubmit={editGroup} style={{ marginTop: 16 }}>
                  <h4 style={{ marginBottom: 8 }}>تعديل مجموعة</h4>
                  <select name="group" className="form-control" required>
                    <option value="">المجموعة</option>
                    {organizerGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="name"
                    className="form-control"
                    placeholder="الاسم الجديد"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="description"
                    className="form-control"
                    placeholder="الوصف الجديد"
                    style={{ marginTop: 8 }}
                  />
                  <button
                    type="submit"
                    className="btn btn-outline"
                    style={{ marginTop: 8 }}
                    disabled={busyAction === "edit-group"}
                  >
                    {busyAction === "edit-group"
                      ? "جاري التحديث..."
                      : "تحديث المجموعة"}
                  </button>
                </form>
                <form onSubmit={addPlace} style={{ marginTop: 16 }}>
                  <input
                    name="place_name"
                    className="form-control"
                    placeholder="اسم المكان"
                    required
                  />
                  <input
                    name="shift_order"
                    type="number"
                    min="1"
                    className="form-control"
                    placeholder="ترتيب الشيفت"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="shift_label"
                    className="form-control"
                    placeholder="تسمية الشيفت"
                    style={{ marginTop: 8 }}
                  />
                  <label>
                    <input name="fixed" type="checkbox" /> دور ثابت
                  </label>
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إضافة مكان
                  </button>
                </form>
                <form onSubmit={addGroupMember} style={{ marginTop: 16 }}>
                  <h4 style={{ marginBottom: 8 }}>إضافة عضو لمجموعة</h4>
                  <select name="group" className="form-control" required>
                    <option value="">المجموعة</option>
                    {organizerGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="profile"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  >
                    <option value="">المنظم</option>
                    {organizers.map((organizer) => (
                      <option key={organizer.id} value={organizer.id}>
                        {organizer.full_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ marginTop: 8 }}
                    disabled={busyAction === "add-group-member"}
                  >
                    {busyAction === "add-group-member"
                      ? "جاري الإضافة..."
                      : "إضافة عضو للمجموعة"}
                  </button>
                </form>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>تعيين المنظم</h3>
                </div>
                <form onSubmit={assignOrganizer}>
                  <select name="profile" className="form-control" required>
                    <option value="">المنظم</option>
                    {organizers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="group"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  >
                    <option value="">المجموعة</option>
                    {(data.groups || []).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="place"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  >
                    <option value="">المكان</option>
                    {(data.places || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.place_name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="day"
                    type="date"
                    className="form-control"
                    defaultValue={today}
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="round"
                    type="number"
                    min="1"
                    defaultValue="1"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    حفظ التعيين
                  </button>
                </form>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>تعيين مجموعة كاملة</h3>
                  <span className="badge badge-purple">
                    الحاضرون: {presentGroupMembers.length} / الغائبون:{" "}
                    {absentGroupMembers.length}
                  </span>
                </div>
                <form onSubmit={assignOrganizerGroup}>
                  <select
                    className="form-control"
                    value={groupDutyGroup}
                    onChange={(e) => setGroupDutyGroup(e.target.value)}
                    required
                  >
                    <option value="">المجموعة</option>
                    {organizerGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-control"
                    style={{ marginTop: 8 }}
                    value={groupDutyPlace}
                    onChange={(e) => setGroupDutyPlace(e.target.value)}
                    required
                  >
                    <option value="">المكان/الشيفت</option>
                    {(data.places || []).map((place) => (
                      <option key={place.id} value={place.id}>
                        {place.place_name}
                        {place.shift_label ? ` — ${place.shift_label}` : ""}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    className="form-control"
                    value={groupDutyDay}
                    onChange={(e) => setGroupDutyDay(e.target.value)}
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={groupDutyRound}
                    onChange={(e) =>
                      setGroupDutyRound(Number(e.target.value) || 1)
                    }
                    style={{ marginTop: 8 }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ marginTop: 8 }}
                    disabled={busyAction === "assign-group"}
                  >
                    {busyAction === "assign-group"
                      ? "جاري التعيين..."
                      : "تعيين المجموعة كاملة"}
                  </button>
                </form>
                {groupDutyGroup && (
                  <div style={{ marginTop: 12 }}>
                    {groupMembersForDuty.map((member) => {
                      const organizer = organizers.find(
                        (item) => item.id === member.profile_id,
                      );
                      const absent = attendanceByProfileForDuty.get(
                        member.profile_id,
                      )?.is_absent;
                      return (
                        <span
                          key={member.id}
                          className={`badge ${
                            absent ? "badge-danger" : "badge-success"
                          }`}
                          style={{ margin: 4 }}
                        >
                          {organizer?.full_name || "منظم"} —{" "}
                          {absent ? "غائب" : "حاضر"}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>غياب المنظمين</h3>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="date"
                      className="form-control"
                      style={{ width: "auto" }}
                      value={day}
                      onChange={(e) => setDay(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setShowAbsentOnly((value) => !value)}
                    >
                      {showAbsentOnly ? "عرض الجميع" : "عرض الغائبين فقط"}
                    </button>
                  </div>
                </div>
                {organizers.length === 0 ? (
                  <div className="alert-box alert-error">
                    لا توجد حسابات منظمين حالياً. أنشئ حساب منظم أولاً من تبويب
                    الحسابات، ثم عد إلى هذا القسم.
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ marginTop: 10 }}
                      onClick={() => setTab("accounts")}
                    >
                      الانتقال إلى إنشاء حساب منظم
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="form-group">
                      <label>اختر المنظم</label>
                      <select
                        className="form-control"
                        value={absenceOrganizer}
                        onChange={(e) => setAbsenceOrganizer(e.target.value)}
                      >
                        <option value="">اختر المنظم...</option>
                        {organizers.map((organizer) => (
                          <option key={organizer.id} value={organizer.id}>
                            {organizer.full_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        disabled={
                          !absenceOrganizer ||
                          busyAction === `attendance-${absenceOrganizer}`
                        }
                        onClick={() =>
                          updateOrganizerAttendance(
                            absenceOrganizer,
                            true,
                            absenceReason,
                          )
                        }
                      >
                        تسجيل غياب
                      </button>
                      <button
                        type="button"
                        className="btn btn-success"
                        disabled={
                          !absenceOrganizer ||
                          busyAction === `attendance-${absenceOrganizer}`
                        }
                        onClick={() =>
                          updateOrganizerAttendance(absenceOrganizer, false, "")
                        }
                      >
                        إرجاع للحضور
                      </button>
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label>سبب الغياب</label>
                  <input
                    className="form-control"
                    value={absenceReason}
                    onChange={(e) => setAbsenceReason(e.target.value)}
                    placeholder="سبب مختصر..."
                  />
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>المنظم</th>
                        <th>المجموعة</th>
                        <th>الحالة</th>
                        <th>الإجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrganizers.map((organizer) => {
                        const attendance = attendanceByProfile.get(
                          organizer.id,
                        );
                        const groupMember = groupMembers.find(
                          (member) =>
                            member.profile_id === organizer.id &&
                            member.is_active,
                        );
                        const group = organizerGroups.find(
                          (item) => item.id === groupMember?.organizer_group_id,
                        );
                        return (
                          <tr key={organizer.id}>
                            <td>
                              <strong>{organizer.full_name}</strong>
                              {attendance?.absence_reason && (
                                <div
                                  style={{
                                    color: "var(--we-muted)",
                                    fontSize: "0.78rem",
                                  }}
                                >
                                  {attendance.absence_reason}
                                </div>
                              )}
                            </td>
                            <td>{group?.name || "غير معين"}</td>
                            <td>
                              <span
                                className={`badge ${
                                  attendance?.is_absent
                                    ? "badge-danger"
                                    : "badge-success"
                                }`}
                              >
                                {attendance?.is_absent ? "غائب" : "حاضر"}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className={
                                  attendance?.is_absent
                                    ? "btn btn-success"
                                    : "btn btn-danger-soft"
                                }
                                disabled={
                                  busyAction === `attendance-${organizer.id}`
                                }
                                onClick={() =>
                                  updateOrganizerAttendance(
                                    organizer.id,
                                    !attendance?.is_absent,
                                    absenceReason,
                                  )
                                }
                              >
                                {busyAction === `attendance-${organizer.id}`
                                  ? "جاري الحفظ..."
                                  : attendance?.is_absent
                                    ? "إرجاع للحضور"
                                    : "تسجيل غياب"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>تدوير مجموعات المنظمين</h3>
                </div>
                <p style={{ color: "var(--we-muted)", marginBottom: 12 }}>
                  ينقل كل مجموعة إلى المكان التالي، ويستبعد المنظمين الغائبين.
                </p>
                <button
                  type="button"
                  className="btn btn-accent"
                  disabled={busyAction === "rotate-groups"}
                  onClick={rotateOrganizerGroups}
                >
                  {busyAction === "rotate-groups"
                    ? "جاري التدوير..."
                    : "تدوير المجموعات خطوة واحدة"}
                </button>
              </div>
            </div>
          )}
          {tab === "supplies" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3>المواد والمخزون</h3>
                </div>
                <form onSubmit={addSupply}>
                  <input
                    name="name"
                    className="form-control"
                    placeholder="اسم المادة"
                    required
                  />
                  <input
                    name="unit"
                    className="form-control"
                    placeholder="الوحدة"
                    style={{ marginTop: 8 }}
                  />
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    className="form-control"
                    placeholder="المخزون"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إضافة مادة
                  </button>
                </form>
                <form onSubmit={updateSupply} style={{ marginTop: 16 }}>
                  <select name="item" className="form-control" required>
                    <option value="">المادة للتعديل</option>
                    {(data.supplies || []).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="name"
                    className="form-control"
                    placeholder="الاسم الجديد"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="unit"
                    className="form-control"
                    placeholder="الوحدة"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    className="form-control"
                    placeholder="المخزون الجديد"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <button className="btn btn-outline" style={{ marginTop: 8 }}>
                    تحديث المادة والمخزون
                  </button>
                </form>
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>المادة</th>
                        <th>المخزون</th>
                        <th>المخصص</th>
                        <th>المتبقي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.stock || []).map((x) => (
                        <tr key={x.supply_item_id}>
                          <td>{x.name}</td>
                          <td>{x.total_stock}</td>
                          <td>{x.allocated_qty}</td>
                          <td>{x.remaining_stock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>تخصيص واستلام</h3>
                </div>
                <form onSubmit={allocateSupply}>
                  <select name="item" className="form-control" required>
                    <option value="">المادة</option>
                    {(data.supplies || []).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-control"
                    style={{ marginTop: 8 }}
                    value={recipientType}
                    onChange={(e) => {
                      setRecipientType(e.target.value);
                      setRecipientSchool("");
                      setSupplyRecipient("");
                      setGuestName("");
                    }}
                  >
                    <option value="player">لاعب</option>
                    <option value="staff">فريق عمل</option>
                    <option value="guest">ضيف</option>
                  </select>
                  {recipientType !== "guest" && (
                    <>
                      <select
                        className="form-control"
                        style={{ marginTop: 8 }}
                        value={recipientSchool}
                        onChange={(e) => {
                          setRecipientSchool(e.target.value);
                          setSupplyRecipient("");
                        }}
                        required
                      >
                        <option value="">اختر المدرسة</option>
                        {schools.map((school) => (
                          <option key={school.id} value={school.id}>
                            {school.governorate_name} — {school.school_title}
                          </option>
                        ))}
                      </select>
                      <PersonPicker
                        name="target"
                        label={
                          recipientType === "player"
                            ? "اختر اللاعب بالاسم"
                            : "اختر عضو الكادر بالاسم"
                        }
                        options={recipientOptions}
                        value={supplyRecipient}
                        onChange={setSupplyRecipient}
                        disabled={!recipientSchool}
                        required
                      />
                    </>
                  )}
                  {recipientType === "guest" && (
                    <input
                      className="form-control"
                      placeholder="اسم الضيف"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      style={{ marginTop: 8 }}
                      required
                    />
                  )}
                  <input
                    name="quantity"
                    type="number"
                    min="1"
                    className="form-control"
                    placeholder="الكمية"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="day"
                    type="date"
                    defaultValue={today}
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="notes"
                    className="form-control"
                    placeholder="ملاحظات"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    تخصيص
                  </button>
                </form>
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>النوع</th>
                        <th>الكمية</th>
                        <th>الحالة</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.allocations || []).map((a) => (
                        <tr key={a.id}>
                          <td>
                            <strong>
                              {allocationRecipientName(a) || "غير محدد"}
                            </strong>
                            <div style={{ color: "var(--we-muted)" }}>
                              {a.recipient_type === "player"
                                ? "لاعب"
                                : a.recipient_type === "staff"
                                  ? "فريق عمل"
                                  : "ضيف"}
                            </div>
                          </td>
                          <td>{a.quantity}</td>
                          <td>
                            {a.received ? "تم الاستلام" : "بانتظار الاستلام"}
                          </td>
                          <td>
                            <button
                              className="btn btn-outline"
                              onClick={() => toggleReceipt(a.id, a.received)}
                            >
                              تبديل
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="card" style={{ gridColumn: "1 / -1" }}>
                <div className="card-header">
                  <h3>تسليم المهمات بالكامل للمدرسة</h3>
                  <input
                    type="date"
                    className="form-control"
                    style={{ width: "auto" }}
                    value={schoolDeliveryDay}
                    onChange={(e) => setSchoolDeliveryDay(e.target.value)}
                  />
                </div>
                <p style={{ color: "var(--we-muted)", marginBottom: 12 }}>
                  يحدّث حالة المدرسة دفعة واحدة ويمنع التسليم إذا تجاوزت تخصيصات
                  المدرسة المخزون المتاح.
                </p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>المدرسة</th>
                        <th>الحالة</th>
                        <th>الإجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schools.map((school) => {
                        const status = (data.schoolDelivery || []).find(
                          (item) =>
                            item.school_id === school.id &&
                            item.event_day === schoolDeliveryDay,
                        );
                        return (
                          <tr key={school.id}>
                            <td>
                              <strong>{school.governorate_name}</strong>
                              <div
                                style={{
                                  color: "var(--we-muted)",
                                  fontSize: "0.78rem",
                                }}
                              >
                                {school.school_title}
                              </div>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  status?.delivered
                                    ? "badge-success"
                                    : "badge-danger"
                                }`}
                              >
                                {status?.delivered
                                  ? "تم التسليم بالكامل"
                                  : "لم يتم التسليم"}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className={
                                  status?.delivered
                                    ? "btn btn-danger-soft"
                                    : "btn btn-success"
                                }
                                disabled={
                                  busyAction === `delivery-${school.id}`
                                }
                                onClick={() =>
                                  toggleWholeSchoolDelivery(school.id)
                                }
                              >
                                {busyAction === `delivery-${school.id}`
                                  ? "جاري التحديث..."
                                  : status?.delivered
                                    ? "إرجاع إلى لم يتم التسليم"
                                    : "تم التسليم بالكامل"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {tab === "matches" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3>إضافة وتحديث المباريات</h3>
                </div>
                <form onSubmit={addMatch}>
                  <input
                    name="day"
                    type="date"
                    defaultValue={today}
                    className="form-control"
                    required
                  />
                  <select
                    name="sport"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  >
                    <option value="football_boys">football_boys</option>
                    <option value="volleyball_girls">volleyball_girls</option>
                  </select>
                  <select
                    name="home"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  >
                    <option value="">الفريق المضيف</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.team_name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="away"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  >
                    <option value="">الفريق الضيف</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.team_name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="venue"
                    className="form-control"
                    defaultValue="ملعب الغربية"
                    style={{ marginTop: 8 }}
                  />
                  <input
                    name="kickoff"
                    type="datetime-local"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إضافة مباراة
                  </button>
                </form>
                <form onSubmit={updateMatch} style={{ marginTop: 16 }}>
                  <select name="match" className="form-control" required>
                    <option value="">المباراة للتحديث</option>
                    {(data.matches || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.event_day} — {m.sport}
                      </option>
                    ))}
                  </select>
                  <select
                    name="status"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  >
                    <option value="scheduled">scheduled</option>
                    <option value="live">live</option>
                    <option value="finished">finished</option>
                    <option value="postponed">postponed</option>
                  </select>
                  <input
                    name="home"
                    type="number"
                    min="0"
                    className="form-control"
                    placeholder="نتيجة المضيف"
                    style={{ marginTop: 8 }}
                  />
                  <input
                    name="away"
                    type="number"
                    min="0"
                    className="form-control"
                    placeholder="نتيجة الضيف"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    حفظ النتيجة والحالة
                  </button>
                </form>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>أحداث المباراة وتعيين المنظم</h3>
                </div>
                <form onSubmit={addEvent}>
                  <select
                    className="form-control"
                    value={eventMatch}
                    onChange={(e) => {
                      setEventMatch(e.target.value);
                      setEventTeam("");
                      setEventScorer("");
                      setEventAssist("");
                    }}
                    required
                  >
                    <option value="">المباراة</option>
                    {(data.matches || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.event_day} —{" "}
                        {teams.find((team) => team.id === m.home_team_id)
                          ?.team_name || "الفريق المضيف"}{" "}
                        ×{" "}
                        {teams.find((team) => team.id === m.away_team_id)
                          ?.team_name || "الفريق الضيف"}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-control"
                    style={{ marginTop: 8 }}
                    value={eventTeam}
                    onChange={(e) => {
                      setEventTeam(e.target.value);
                      setEventScorer("");
                      setEventAssist("");
                    }}
                    required
                  >
                    <option value="">الفريق</option>
                    {eventTeamOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.team_name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="event"
                    className="form-control"
                    style={{ marginTop: 8 }}
                  >
                    <option value="goal">goal</option>
                    <option value="assist_goal">assist_goal</option>
                    <option value="own_goal">own_goal</option>
                    <option value="point">point</option>
                    <option value="yellow_card">yellow_card</option>
                    <option value="red_card">red_card</option>
                  </select>
                  <PersonPicker
                    name="scorer"
                    label="المسجل بالاسم"
                    options={eventPlayerOptions}
                    value={eventScorer}
                    onChange={setEventScorer}
                    disabled={!eventTeam}
                  />
                  <PersonPicker
                    name="assist"
                    label="الممرر بالاسم"
                    options={eventPlayerOptions}
                    value={eventAssist}
                    onChange={setEventAssist}
                    disabled={!eventTeam}
                  />
                  <input
                    name="minute"
                    className="form-control"
                    placeholder="الدقيقة/الفترة"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إضافة حدث
                  </button>
                </form>
                <form onSubmit={assignMatch} style={{ marginTop: 16 }}>
                  <select name="match" className="form-control" required>
                    <option value="">المباراة</option>
                    {(data.matches || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.event_day} — {m.sport}
                      </option>
                    ))}
                  </select>
                  <select
                    name="profile"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                  >
                    <option value="">المنظم</option>
                    {organizers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    تعيين المنظم للمباراة
                  </button>
                </form>
              </div>
            </div>
          )}
          {tab === "violations" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3>مخالفات اليوم</h3>
                </div>
                <form onSubmit={(e) => addHistory(e, "day_violations")}>
                  <input
                    name="day"
                    type="date"
                    defaultValue={today}
                    className="form-control"
                    required
                  />
                  <input
                    name="subject"
                    className="form-control"
                    placeholder="اسم المخالِف"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="category"
                    className="form-control"
                    placeholder="نوع المخالفة"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="notes"
                    className="form-control"
                    placeholder="ملاحظات"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-accent" style={{ marginTop: 8 }}>
                    حفظ المخالفة
                  </button>
                </form>
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table>
                    <tbody>
                      {(data.violations || []).map((x) => (
                        <tr key={x.id}>
                          <td>{x.event_day}</td>
                          <td>{x.subject_name}</td>
                          <td>{x.violation_type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>سجل الأشياء الجيدة</h3>
                </div>
                <form onSubmit={(e) => addHistory(e, "good_things_history")}>
                  <input
                    name="day"
                    type="date"
                    defaultValue={today}
                    className="form-control"
                    required
                  />
                  <input
                    name="subject"
                    className="form-control"
                    placeholder="اسم الشخص/الفريق"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="category"
                    className="form-control"
                    placeholder="الفئة"
                    style={{ marginTop: 8 }}
                    required
                  />
                  <input
                    name="notes"
                    className="form-control"
                    placeholder="ملاحظات"
                    style={{ marginTop: 8 }}
                  />
                  <button className="btn btn-success" style={{ marginTop: 8 }}>
                    حفظ السجل
                  </button>
                </form>
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table>
                    <tbody>
                      {(data.good || []).map((x) => (
                        <tr key={x.id}>
                          <td>{x.event_day}</td>
                          <td>{x.subject_name}</td>
                          <td>{x.category}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {tab === "accounts" && (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <h3>إنشاء حسابات بدون تسجيل عام</h3>
                </div>
                <form onSubmit={createAccount}>
                  <select
                    name="role"
                    className="form-control"
                    style={{ marginTop: 8 }}
                    required
                    value={accountRole}
                    onChange={(e) => {
                      setAccountRole(e.target.value);
                      setAccountSchool("");
                      setAccountMember("");
                      setAccountEmail("");
                      setAccountPassword("");
                      setAccountFullName("");
                    }}
                  >
                    <option value="organizer">organizer</option>
                    <option value="supervisor">supervisor</option>
                    <option value="player">player</option>
                  </select>
                  {accountRole !== "organizer" && (
                    <>
                      <select
                        className="form-control"
                        style={{ marginTop: 8 }}
                        required
                        value={accountSchool}
                        onChange={(e) => {
                          setAccountSchool(e.target.value);
                          setAccountMember("");
                          setAccountEmail("");
                          setAccountPassword("");
                          setAccountFullName("");
                        }}
                      >
                        <option value="">اختر المدرسة</option>
                        {schools.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.governorate_name} — {s.school_title}
                          </option>
                        ))}
                      </select>
                      {accountRole === "supervisor" && (
                        <PersonPicker
                          name="staff"
                          label="اختر المشرف من الكادر"
                          options={accountMemberOptions}
                          value={accountMember}
                          onChange={selectAccountMember}
                          disabled={!accountSchool}
                          required
                        />
                      )}
                      {accountRole === "player" && (
                        <PersonPicker
                          name="participant"
                          label="اختر اللاعب من المشاركين"
                          options={accountMemberOptions}
                          value={accountMember}
                          onChange={selectAccountMember}
                          disabled={!accountSchool}
                          required
                        />
                      )}
                    </>
                  )}
                  {accountRole === "organizer" && (
                    <input
                      className="form-control"
                      placeholder="اسم المنظم الكامل"
                      value={accountFullName}
                      onChange={(e) => setOrganizerName(e.target.value)}
                      style={{ marginTop: 8 }}
                      required
                    />
                  )}
                  {accountRole !== "organizer" && accountMember && (
                    <div className="selection-summary" style={{ marginTop: 8 }}>
                      <div>
                        <strong>{accountFullName}</strong>
                        <span>
                          {schools.find((school) => school.id === accountSchool)
                            ?.governorate_name || ""}
                        </span>
                      </div>
                    </div>
                  )}
                  {accountEmail && (
                    <input
                      type="email"
                      className="form-control"
                      value={accountEmail}
                      readOnly
                      style={{ marginTop: 8 }}
                      required
                    />
                  )}
                  {accountPassword && (
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <input
                        type="text"
                        className="form-control"
                        value={accountPassword}
                        readOnly
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={generatePassword}
                      >
                        كلمة مرور جديدة
                      </button>
                    </div>
                  )}
                  <button className="btn btn-primary" style={{ marginTop: 8 }}>
                    إنشاء عبر create-user-account
                  </button>
                </form>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>الطباعة الرسمية</h3>
                </div>
                <select
                  className="form-control"
                  value={printSchool}
                  onChange={(e) => setPrintSchool(e.target.value)}
                >
                  <option value="ALL">جميع المدارس</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.governorate_name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  className="form-control"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  style={{ marginTop: 8 }}
                />
                <button
                  className="btn btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => printSheet("ids")}
                >
                  بطاقات المشرفين دون تكرار
                </button>
                <button
                  className="btn btn-outline"
                  style={{ marginTop: 8, marginRight: 8 }}
                  onClick={() => printSheet("players")}
                >
                  كشف اللاعبين المحققين
                </button>
              </div>
              <div className="card" style={{ gridColumn: "1 / -1" }}>
                <div className="card-header">
                  <h3>حالة الحسابات والربط</h3>
                  <div style={{ display: "flex", gap: 8 }}>
                    <select
                      className="form-control"
                      style={{ width: "auto" }}
                      value={accountStatusRole}
                      onChange={(e) => setAccountStatusRole(e.target.value)}
                    >
                      <option value="ALL">كل الأدوار</option>
                      <option value="head_ops">head_ops</option>
                      <option value="organizer">organizer</option>
                      <option value="supervisor">supervisor</option>
                      <option value="player">player</option>
                    </select>
                    <select
                      className="form-control"
                      style={{ width: "auto" }}
                      value={accountStatusSchool}
                      onChange={(e) => setAccountStatusSchool(e.target.value)}
                    >
                      <option value="ALL">كل المدارس</option>
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.governorate_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>الاسم</th>
                        <th>الدور</th>
                        <th>المدرسة</th>
                        <th>الفريق/الصفة</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accountStatusRows.map((profile) => {
                        const member =
                          profile.participant_id &&
                          participants.find(
                            (item) => item.id === profile.participant_id,
                          );
                        const staffMember =
                          profile.staff_id &&
                          staff.find((item) => item.id === profile.staff_id);
                        const team = member
                          ? teams.find((item) => item.id === member.team_id)
                          : null;
                        return (
                          <tr key={profile.id}>
                            <td>
                              <strong>{profile.full_name}</strong>
                            </td>
                            <td>{profile.role}</td>
                            <td>
                              {schools.find(
                                (school) => school.id === profile.school_id,
                              )?.governorate_name || "—"}
                            </td>
                            <td>
                              {team?.team_name ||
                                staffMember?.role_title ||
                                "—"}
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  profile.is_active
                                    ? "badge-success"
                                    : "badge-danger"
                                }`}
                              >
                                {profile.is_active ? "نشط" : "موقوف"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <div className="print-only-sheet">
        <div className="print-header">
          <BrandLogo
            src="/logos/we-league-sports.jpeg"
            alt="دوري مدارس WE"
            fallbackLabel="WE League"
            className="brand-logo-img sports-compact"
          />
          <div>
            <h2>
              {printMode === "ids"
                ? "بطاقات هوية المشرفين"
                : "كشف اللاعبين المحققين"}
            </h2>
            <p>
              المجموعة 5 — ملعب الغربية — الغربية، الدقهلية، كفر الشيخ،
              المنوفية، البحيرة
            </p>
            <p>اليوم: {day}</p>
          </div>
        </div>
        {printMode === "ids" ? (
          <div className="id-print-grid">
            {staffCards.map((s) => (
              <div className="id-print-card" key={s.id}>
                <strong>{s.full_name}</strong>
                <p>{s.roleText}</p>
                <p>
                  {schools.find((x) => x.id === s.school_id)
                    ?.governorate_name || "—"}
                </p>
                <p>الرقم القومي: {s.national_id || "—"}</p>
                <p>الرمز: {s.badge_code || "—"}</p>
              </div>
            ))}
          </div>
        ) : (
          <table className="print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>الاسم</th>
                <th>اللعبة</th>
                <th>المحافظة/المدرسة</th>
                <th>الدور/المركز</th>
                <th>الصف</th>
                <th>الرقم القومي</th>
                <th>التوقيع</th>
              </tr>
            </thead>
            <tbody>
              {checkedPlayers.map((p, i) => (
                <tr key={p.id}>
                  <td>{i + 1}</td>
                  <td>{p.full_name}</td>
                  <td>{p.sport}</td>
                  <td>
                    {
                      schools.find((x) => x.id === p.school_id)
                        ?.governorate_name
                    }
                  </td>
                  <td>{p.position_or_role || "—"}</td>
                  <td>{p.grade_level || "—"}</td>
                  <td>{p.national_id || "—"}</td>
                  <td>____________</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
