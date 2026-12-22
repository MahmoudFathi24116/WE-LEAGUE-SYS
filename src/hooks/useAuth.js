import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function roleHomePath(role) {
  if (role === "head_ops") return "/ops";
  if (role === "organizer") return "/organizer";
  if (role === "supervisor") return "/supervisor";
  if (role === "player") return "/player";
  return "/login";
}

export function useAuth() {
  const [session, setSession] = useState(null);
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAccountProfile = useCallback(async (currentSession) => {
    if (!currentSession?.user) {
      setAccount(null);
      return null;
    }

    // Check token expiration (including 1-day max window safeguard)
    const nowSec = Math.floor(Date.now() / 1000);
    if (currentSession.expires_at && currentSession.expires_at <= nowSec) {
      await supabase.auth.signOut();
      setSession(null);
      setAccount(null);
      setNotice("انتهت صلاحية الجلسة (JWT). يرجى تسجيل الدخول مرة أخرى.");
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, role, is_active, school_id, staff_id, participant_id, created_at"
      )
      .eq("id", currentSession.user.id)
      .maybeSingle();

    if (error) {
      setAuthError("تعذر التحقق من صلاحيات الحساب في قاعدة البيانات.");
      setAccount(null);
      return null;
    }

    if (!data || !data.is_active) {
      await supabase.auth.signOut();
      setSession(null);
      setAccount(null);
      setAuthError("الحساب غير مفعل أو غير مرتبط بدور مصرح له.");
      return null;
    }

    setAccount(data);
    return data;
  }, []);

  // Process manually-opened magic links (#access_token=... or ?token_hash=...&type=magiclink)
  const consumeManualMagicLinkIfPresent = useCallback(async () => {
    const hash = window.location.hash || "";
    const params = new URLSearchParams(window.location.search || "");
    const tokenHash = params.get("token_hash");
    const type = params.get("type");

    if (tokenHash && (type === "magiclink" || type === "email")) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "magiclink",
      });
      if (error) {
        setAuthError("الرابط اليدوي غير صالح أو منتهي الصلاحية أو مستخدم من قبل.");
      } else {
        setNotice("تم التحقق من رابط الدخول اليدوي بنجاح.");
      }
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (hash.includes("access_token=") || hash.includes("error_description=")) {
      const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
      const errDesc = hashParams.get("error_description");
      if (errDesc) {
        setAuthError("تعذر إتمام الدخول عبر الرابط اليدوي: الرابط منتهي أو تم استخدامه.");
      }
      const { data, error } = await supabase.auth.getSession();
      if (!error && data?.session) {
        setSession(data.session);
        await loadAccountProfile(data.session);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [loadAccountProfile]);

  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      await consumeManualMagicLinkIfPresent();
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setSession(data.session);
      await loadAccountProfile(data.session);
      if (active) setLoading(false);
    }

    init();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        if (event === "SIGNED_OUT") {
          setAccount(null);
        } else if (nextSession) {
          await loadAccountProfile(nextSession);
        }
        setLoading(false);
      }
    );

    const interval = setInterval(async () => {
      const { data } = await supabase.auth.getSession();
      const expMs = (data.session?.expires_at || 0) * 1000;
      if (data.session && expMs > 0 && expMs - Date.now() > ONE_DAY_MS) {
        await supabase.auth.signOut();
        setSession(null);
        setAccount(null);
        setNotice("انتهت فترة الجلسة المحددة بيوم واحد. يرجى إعادة الدخول.");
      }
    }, 60000);

    return () => {
      active = false;
      clearInterval(interval);
      listener?.subscription?.unsubscribe();
    };
  }, [consumeManualMagicLinkIfPresent, loadAccountProfile]);

  async function signInWithCredentials(emailOrUsername, password) {
    setAuthError("");
    setNotice("");
    setLoading(true);

    // Supports email login directly in Supabase Auth
    const email = emailOrUsername.trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setAuthError("بيانات الدخول غير صحيحة أو الحساب غير موجود.");
      return null;
    }

    const profile = await loadAccountProfile(data.session);
    setLoading(false);
    return profile;
  }

  async function signOut() {
    setAuthError("");
    await supabase.auth.signOut();
    setSession(null);
    setAccount(null);
    setNotice("تم تسجيل الخروج بنجاح.");
  }

  return {
    session,
    account,
    role: account?.role || null,
    loading,
    authError,
    notice,
    setAuthError,
    signInWithCredentials,
    signOut,
  };
}