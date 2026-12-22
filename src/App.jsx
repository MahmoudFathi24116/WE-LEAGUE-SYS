import React, { useEffect, useState } from "react";
import { roleHomePath, useAuth } from "./hooks/useAuth";
import UpperBrandRibbon from "./components/UpperBrandRibbon";
import TopHeader from "./components/TopHeader";
import LoginPage from "./pages/LoginPage";
import OpsDashboardPage from "./pages/OpsDashboardPage";
import OrganizerViewPage from "./pages/OrganizerViewPage";
import SupervisorViewPage from "./pages/SuperVisorViewPage";
import PlayerViewPage from "./pages/PlayerViewPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";

export default function App() {
  const {
    session,
    account,
    role,
    loading,
    authError,
    notice,
    signInWithCredentials,
    signOut,
  } = useAuth();

  const [pathname, setPathname] = useState(() => window.location.pathname || "/login");

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || "/login");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function navigateTo(nextPath) {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setPathname(nextPath);
  }

  useEffect(() => {
    if (loading) return;
    if (!session || !account) {
      if (pathname !== "/login") {
        navigateTo("/login");
      }
      return;
    }

    const home = roleHomePath(role);
    if (pathname === "/" || pathname === "/login") {
      navigateTo(home);
    }
  }, [loading, session, account, role, pathname]);

  async function handleSignIn(email, password) {
    const prof = await signInWithCredentials(email, password);
    if (prof?.role) {
      navigateTo(roleHomePath(prof.role));
    }
  }

  async function handleSignOut() {
    await signOut();
    navigateTo("/login");
  }

  let activeView = null;
  if (loading) {
    activeView = <div className="card" style={{ maxWidth: 480, margin: "28px auto" }}>جاري التحقق من الجلسة...</div>;
  } else if (!session || !account) {
    activeView = (
      <LoginPage
        onSignIn={handleSignIn}
        loading={loading}
        authError={authError}
        notice={notice}
      />
    );
  } else if (pathname === "/unauthorized") {
    const home = roleHomePath(role);
    activeView = <UnauthorizedPage homePath={home} onGoHome={() => navigateTo(home)} />;
  } else if (pathname === "/ops") {
    activeView =
      role === "head_ops" ? (
        <OpsDashboardPage />
      ) : (
        <UnauthorizedPage homePath={roleHomePath(role)} onGoHome={() => navigateTo(roleHomePath(role))} />
      );
  } else if (pathname === "/organizer") {
    activeView =
      role === "organizer" ? (
        <OrganizerViewPage account={account} />
      ) : (
        <UnauthorizedPage homePath={roleHomePath(role)} onGoHome={() => navigateTo(roleHomePath(role))} />
      );
  } else if (pathname === "/supervisor") {
    activeView =
      role === "supervisor" ? (
        <SupervisorViewPage account={account} />
      ) : (
        <UnauthorizedPage homePath={roleHomePath(role)} onGoHome={() => navigateTo(roleHomePath(role))} />
      );
  } else if (pathname === "/player") {
    activeView =
      role === "player" ? (
        <PlayerViewPage account={account} />
      ) : (
        <UnauthorizedPage homePath={roleHomePath(role)} onGoHome={() => navigateTo(roleHomePath(role))} />
      );
  } else {
    activeView = <UnauthorizedPage homePath={roleHomePath(role)} onGoHome={() => navigateTo(roleHomePath(role))} />;
  }

  return (
    <>
      <UpperBrandRibbon />
      <TopHeader account={account} onSignOut={handleSignOut} />
      <main className="container">{activeView}</main>
    </>
  );
}