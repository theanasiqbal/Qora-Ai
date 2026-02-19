"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bot, LogIn } from "lucide-react";
import Link from "next/link";
import { useSupabaseUser } from "@/components/SupabaseProvider";
import { usePathname, useRouter } from "next/navigation";

const AppBar = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isSignedIn, user, signOut } = useSupabaseUser();
  const router = useRouter();
  const pathname = usePathname();
  const isSalesMagnetRoute = pathname.includes("/sales-magnet");

  // Handle outside click for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const userDisplayName = user?.user_metadata?.full_name || user?.email || "User";
  const userEmail = user?.email || "";
  const userAvatar = user?.user_metadata?.avatar_url;

  return (
    <header className="flex items-center justify-between whitespace-nowrap bg-[#151221] px-10 py-3 sticky top-0 z-50 h-[6vh]">
      <div className="flex items-center gap-4 text-white">
        <a href="/" className="flex items-center justify-center">
          <Bot className="size-6 text-white" />
          {isSalesMagnetRoute && <span className="ml-2 font-semibold text-sm text-white">Qora Ai</span>}
        </a>
      </div>
      <div className="flex flex-1 justify-end gap-8">
        <div className="flex items-center gap-9">{/* Links */}</div>
      </div>

      <div className="flex flex-1 justify-end gap-8">
        <div className="flex items-center gap-9">{/* Optional links */}</div>

        <div className="relative" ref={dropdownRef}>
          {isSignedIn && user ? (
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt="User Avatar"
                  className="w-8 h-8 rounded-full border border-gray-300"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white text-sm font-semibold">
                  {userDisplayName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-white text-sm font-medium">
                {userDisplayName}
              </span>
            </div>
          ) : (
            <button
              onClick={() => router.push("/login")}
              className="text-white text-sm font-medium flex items-center gap-2"
            >
              <LogIn className="text-white" size={18} />
              <span>Log In</span>
            </button>
          )}

          {/* Dropdown Menu */}
          {dropdownOpen && isSignedIn && user && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-[#1e1b29] shadow-lg rounded-lg text-white p-4 z-50">
              <div className="flex items-center gap-3 border-b border-gray-700 pb-3">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt="User Avatar"
                    className="w-6 h-6 rounded-full border border-gray-300"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs font-semibold">
                    {userDisplayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold">{userDisplayName}</p>
                  <p className="text-sm text-gray-400">
                    {userEmail}
                  </p>
                </div>
              </div>
              <Link
                onClick={() => setDropdownOpen(false)}
                href="/chat"
                className="text-sm flex justify-between items-center mt-3 bg-violet-600 hover:bg-violet-700 rounded-lg p-2"
              >
                <span>Workspace</span>
                <ArrowUpRight />
              </Link>
              <Link
                onClick={() => setDropdownOpen(false)}
                href="/profile"
                className="block text-sm mt-3 hover:text-purple-300"
              >
                Profile
              </Link>
              <Link
                onClick={() => setDropdownOpen(false)}
                href="/dashboard/overview"
                className="block text-sm mt-3 hover:text-purple-300"
              >
                Dashboard
              </Link>
              <Link
                onClick={() => setDropdownOpen(false)}
                href="/settings"
                className="block text-sm mt-3 hover:text-purple-300"
              >
                Settings
              </Link>
              <button
                onClick={() => {
                  signOut();
                  setDropdownOpen(false);
                }}
                className="block text-sm text-red-500 mt-3 hover:text-red-400"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppBar;
