import { useState, useEffect } from 'react';
import { Shield, MapPin, Award, User, LogOut, LogIn, ChevronDown, Menu, X, Sun, Moon } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { syncUserProfile, listenUserProfile } from '../dbService';
import { UserProfile } from '../types';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  userProfile: UserProfile | null;
  setUserProfile: (profile: UserProfile | null) => void;
  setSelectedIssueId: (id: string | null) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
}

export default function Navbar({ 
  currentTab, 
  setCurrentTab, 
  userProfile, 
  setUserProfile,
  setSelectedIssueId,
  theme,
  setTheme
}: NavbarProps) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      if (user) {
        // Sync user profile in DB
        const profile = await syncUserProfile({
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL
        });
        setUserProfile(profile);

        // Listen for real-time changes to the user's profile
        const unsubProfile = listenUserProfile(user.uid, (updatedProfile) => {
          if (updatedProfile) {
            setUserProfile(updatedProfile);
          }
        });
        return () => unsubProfile();
      } else {
        setUserProfile(null);
      }
    });

    return () => unsubscribe();
  }, [setUserProfile]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setDropdownOpen(false);
      setCurrentTab('landing');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const navItems = [
    { id: 'landing', label: 'Home' },
    { id: 'map', label: 'Live Map' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'leaderboard', label: 'Leaderboard' },
    ...(currentUser ? [
      { id: 'report', label: 'Report Issue' },
      { id: 'my-reports', label: 'My Reports' }
    ] : [])
  ];

  return (
    <nav id="navbar-container" className="sticky top-0 z-[1000] w-full bg-[#0F172A]/80 text-white border-b border-slate-800 backdrop-blur-md shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div 
            id="nav-logo"
            className="flex items-center space-x-2.5 cursor-pointer group"
            onClick={() => {
              setCurrentTab('landing');
              setSelectedIssueId(null);
            }}
          >
            <div className="bg-[#F97316] p-2 rounded-lg text-white shadow-[0_0_15px_rgba(249,115,22,0.3)] group-hover:scale-105 transition-transform duration-200">
              <Shield className="h-4.5 w-4.5 text-white fill-transparent" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans font-extrabold text-lg tracking-tight text-white leading-none italic uppercase">
                COMMUNITY<span className="text-[#F97316] non-italic">HERO</span>
              </span>
              <span className="text-[9px] font-mono text-slate-400 tracking-widest uppercase mt-0.5 font-semibold">
                Civic Action Network
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div id="desktop-links" className="hidden md:flex items-center space-x-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setSelectedIssueId(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-sm font-sans font-medium transition-all duration-250 ${
                  currentTab === item.id 
                    ? 'bg-[#1E293B] text-[#F97316] border border-slate-700/60 shadow-inner font-bold' 
                    : 'text-slate-300 hover:text-[#F97316] hover:bg-slate-800/40'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* User Auth Buttons / Profile Panel */}
          <div id="auth-panel" className="hidden md:flex items-center space-x-4">
            {/* Theme Toggle Button */}
            <button
              id="theme-toggle-desktop"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={theme === 'dark' ? "Switch to High-Contrast Light Mode" : "Switch to Dark Mode"}
              className="p-2.5 rounded-xl bg-slate-850 border border-slate-700 hover:bg-slate-800 hover:border-slate-600 hover:text-orange-500 transition-all cursor-pointer flex items-center justify-center text-slate-300"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-amber-500" /> : <Moon className="h-4.5 w-4.5 text-blue-800 fill-blue-800" />}
            </button>

            {currentUser && userProfile ? (
              <div className="flex items-center space-x-3">
                {/* User Points Badge */}
                <div 
                  className="flex items-center space-x-2 bg-slate-800/50 border border-slate-700/80 px-3.5 py-1.5 rounded-full text-slate-200 cursor-pointer hover:bg-slate-800 transition-all duration-200"
                  onClick={() => setCurrentTab('leaderboard')}
                >
                  <span className="text-[#F97316] font-mono font-extrabold text-xs">{userProfile.points.toLocaleString()}</span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Points</span>
                </div>

                {/* Profile Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center space-x-2 bg-[#1E293B] hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl transition-all duration-200"
                  >
                    <img 
                      src={userProfile.photoURL} 
                      alt={userProfile.name} 
                      className="h-7 w-7 rounded-full border border-slate-700 object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-sm font-sans font-medium text-slate-200 max-w-[100px] truncate">
                      {userProfile.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-[#1E293B] border border-slate-750 rounded-xl shadow-xl py-1.5 text-sm z-[2000] animate-fadeIn">
                      <div className="px-4 py-2 border-b border-slate-800">
                        <p className="text-xs text-slate-400">Signed in as</p>
                        <p className="font-semibold text-slate-200 truncate">{userProfile.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setCurrentTab('my-reports');
                          setDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-slate-300 hover:bg-slate-800 hover:text-white flex items-center space-x-2 transition-colors duration-150"
                      >
                        <User className="h-4 w-4" />
                        <span>My Dashboard</span>
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-red-400 hover:bg-red-500/10 flex items-center space-x-2 transition-colors duration-150"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-slate-950 font-sans font-semibold px-4 py-2 rounded-xl shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 transition-all duration-200 text-sm"
              >
                <LogIn className="h-4 w-4 fill-slate-950" />
                <span>Connect with Google</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            {/* Theme Toggle Button Mobile */}
            <button
              id="theme-toggle-mobile"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-750 text-slate-200 hover:text-orange-500 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-blue-800 fill-blue-800" />}
            </button>

            {currentUser && userProfile && (
              <div 
                className="flex items-center space-x-1 bg-orange-500/10 border border-orange-500/30 px-2.5 py-1 rounded-full text-orange-400 text-xs font-mono font-bold cursor-pointer"
                onClick={() => setCurrentTab('leaderboard')}
              >
                <Award className="h-3.5 w-3.5 text-orange-500" />
                <span>{userProfile.points}</span>
              </div>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-750 transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5 text-slate-200" /> : <Menu className="h-5 w-5 text-slate-200" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-menu" className="md:hidden border-t border-slate-800 bg-slate-900 px-4 pt-2 pb-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setCurrentTab(item.id);
                setSelectedIssueId(null);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-sans font-medium transition-all duration-200 ${
                currentTab === item.id 
                  ? 'bg-slate-800 text-orange-500' 
                  : 'text-slate-300 hover:bg-slate-850 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-slate-800 mt-2">
            {currentUser && userProfile ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-3 px-3 py-1">
                  <img 
                    src={userProfile.photoURL} 
                    alt={userProfile.name} 
                    className="h-8 w-8 rounded-full border border-orange-500/30"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-200 leading-tight">{userProfile.name}</p>
                    <p className="text-xs text-slate-400">{userProfile.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-sans font-medium text-red-400 hover:bg-red-500/10 flex items-center space-x-2 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  handleLogin();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center space-x-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-slate-950 font-sans font-semibold px-4 py-2.5 rounded-xl shadow-md text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Connect with Google</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
