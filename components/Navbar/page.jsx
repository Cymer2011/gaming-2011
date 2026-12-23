"use client";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const publicLinks = [
  { href: "/", label: "nav.home" },
  { href: "/about", label: "nav.about" },
  { href: "/games", label: "nav.games" },
  { href: "/portfolio", label: "nav.portfolio" },
  { href: "/news", label: "nav.news" },
];

const Navbar = () => {
  const router = useRouter();
  const { locale, languages, setLocale, t } = useLanguage();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const menuRef = useRef(null);
  const [avatarError, setAvatarError] = useState(false);

  const fetchMe = async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    const handleStorage = () => fetchMe();
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("auth:changed", handleStorage);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("auth:changed", handleStorage);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("logout_failed");
    } catch {
      setLogoutError(t("auth.network"));
      return;
    }
    setLogoutError("");
    setUser(null);
    setMenuOpen(false);
    router.push("/");
    window.dispatchEvent(new Event("auth:changed"));
  };

  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || t("nav.account");
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="relative sticky top-0 z-50 flex items-center justify-around bg-black/70 px-4 py-4 backdrop-blur">
      <Link href="/" className="text-3xl font-bold">
        GAMING
      </Link>
      <button
        type="button"
        className="md:hidden inline-flex items-center justify-center rounded-lg border border-gray-700 bg-black/40 px-3 py-2 text-white hover:bg-black/60 transition-colors"
        aria-label="Toggle menu"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        <span className="text-lg leading-none">☰</span>
      </button>
      <nav className="box hidden md:flex flex-wrap items-center gap-4">
        {publicLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="transition-colors hover:text-[#E87D0E]"
          >
              {t(link.label)}
          </Link>
        ))}
        {user ? (
          <div ref={menuRef} className="account-menu relative flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 rounded-lg border border-gray-700 bg-black/40 px-3 py-2 text-white hover:bg-black/60 transition-colors"
              aria-label={t("nav.account")}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              {user.avatar && !avatarError ? (
                <Image
                  src={user.avatar}
                  alt=""
                  width={32}
                  height={32}
                  unoptimized
                  className="h-8 w-8 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                />
              ) : null}
              {(!user.avatar || avatarError) && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DC7000] text-sm font-bold text-white">
                  {avatarLetter}
                </div>
              )}
              <span className="text-sm font-medium hidden sm:block">{displayName}</span>
              <span className="text-xs text-gray-400 hidden sm:block">▾</span>
            </button>

            {menuOpen && (
              <div
                className="account-menu-dropdown w-56 rounded-xl border border-gray-700 bg-[#111111] p-2 shadow-xl"
                role="menu"
              >
                <div className="px-3 py-2 text-xs text-gray-400 border-b border-gray-700 mb-2">
                  {user.email}
                </div>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  role="menuitem"
                  className="block px-3 py-2 rounded-lg text-sm text-gray-200 hover:bg-gray-700 hover:text-white transition-colors"
                >
                  {t("nav.profile")}
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  role="menuitem"
                  className="block px-3 py-2 rounded-lg text-sm text-gray-200 hover:bg-gray-700 hover:text-white transition-colors"
                >
                  {t("nav.dashboard")}
                </Link>
                {user.isAdmin && (
                  <>
                    <Link href="/admin" onClick={() => setMenuOpen(false)} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[#F29A3F] hover:bg-[#DC7000]/15">{t("nav.adminPanel")}</Link>
                    <Link href="/admin/inquiries" onClick={() => setMenuOpen(false)} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[#F29A3F] hover:bg-[#DC7000]/15">{t("nav.admin")}</Link>
                    <Link href="/admin/stats" onClick={() => setMenuOpen(false)} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[#F29A3F] hover:bg-[#DC7000]/15">{t("nav.adminStats")}</Link>
                    <Link href="/admin/reviews" onClick={() => setMenuOpen(false)} role="menuitem" className="block rounded-lg px-3 py-2 text-sm text-[#F29A3F] hover:bg-[#DC7000]/15">{t("nav.adminReviews")}</Link>
                  </>
                )}
                {logoutError && <p role="alert" className="px-3 py-2 text-xs text-red-400">{logoutError}</p>}
                <button
                  onClick={handleLogout}
                  role="menuitem"
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#DC7000] hover:bg-[#DC7000]/20 hover:text-[#DC7000] transition-colors"
                >
                  {t("nav.logout")}
                </button>
              </div>
            )}
          </div>
        ) : loading ? (
          <span className="h-11 w-32 animate-pulse rounded-lg bg-white/5" aria-label={t("nav.checking")} />
        ) : (
          <>
            <Link
              href="/sign-in"
              className="inline-block rounded-lg border border-gray-900 px-5 py-3 text-white nav-btn transition-colors hover:bg-white hover:text-black hover:border-white"
            >
              {t("nav.login")}
            </Link>
            <Link
              href="/sign-up"
              className="inline-block rounded-lg border border-[#DC7000] text-[#DC7000] px-5 py-3 nav-btn transition-colors hover:bg-[#DC7000] hover:text-white"
            >
              {t("nav.signup")}
            </Link>
          </>
        )}
        <Link
          href="/contact"
          className="ml-4 inline-block rounded-lg border border-[#DC7000] bg-[#DC7000] px-6 py-3 text-white nav-btn transition-colors hover:bg-transparent hover:text-[#DC7000]"
        >
          {t("nav.contact")}
        </Link>
        <label className="sr-only" htmlFor="site-language">{t("nav.language")}</label>
        <select
          id="site-language"
          aria-label={t("nav.language")}
          value={locale}
          onChange={(event) => setLocale(event.target.value)}
          className="rounded-lg border border-white/15 bg-[#111] px-2 py-2 text-sm text-gray-200 outline-none transition-colors hover:border-[#DC7000] focus:border-[#DC7000]"
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>{language.label}</option>
          ))}
        </select>
      </nav>
      {mobileOpen && (
        <div className="md:hidden absolute left-0 right-0 top-full z-50 border-t border-gray-800 bg-[#111111] px-4 py-4 shadow-xl">
          <nav className="flex flex-col gap-2">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-white hover:bg-gray-800 transition-colors"
              >
                {t(link.label)}
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/profile" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-gray-200 hover:bg-gray-800 transition-colors">{t("nav.profile")}</Link>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-gray-200 hover:bg-gray-800 transition-colors">{t("nav.dashboard")}</Link>
                <button onClick={handleLogout} className="block w-full text-left rounded-lg px-3 py-2 text-[#DC7000] hover:bg-[#DC7000]/20 transition-colors">{t("nav.logout")}</button>
              </>
            ) : (
              <>
                <Link href="/sign-in" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-white hover:bg-gray-800 transition-colors">{t("nav.login")}</Link>
                <Link href="/sign-up" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-[#DC7000] hover:bg-[#DC7000]/20 transition-colors">{t("nav.signup")}</Link>
              </>
            )}
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="block rounded-lg bg-[#DC7000] px-3 py-2 text-white text-center transition-colors">{t("nav.contact")}</Link>
          </nav>
        </div>
      )}
    </div>
  );
};

export default Navbar;
