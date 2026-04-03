import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Wallet, Gamepad as GamepadIcon, LogOut, TrendingUp } from 'lucide-react';
import { GameLobby } from './GameLobby';
import { WalletView } from './WalletView';
import { Leaderboard } from './Leaderboard';

type View = 'lobby' | 'wallet' | 'leaderboard';

export function Dashboard() {
  const { profile, signOut } = useAuth();
  const [currentView, setCurrentView] = useState<View>('lobby');

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <nav className="bg-slate-800/50 backdrop-blur-lg border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                NEXUS
              </h1>
              <p className="text-sm text-gray-400">Welcome, {profile.username}</p>
            </div>

            <div className="flex items-center gap-6">
              <div className="bg-slate-900/50 px-4 py-2 rounded-lg border border-cyan-500/30">
                <div className="text-xs text-gray-400">Balance</div>
                <div className="text-xl font-bold text-cyan-400">{profile.nexites_balance} NX</div>
              </div>

              <div className="bg-slate-900/50 px-4 py-2 rounded-lg border border-purple-500/30">
                <div className="text-xs text-gray-400">Win Rate</div>
                <div className="text-xl font-bold text-purple-400">
                  {profile.total_games > 0
                    ? Math.round((profile.total_wins / profile.total_games) * 100)
                    : 0}%
                </div>
              </div>

              <button
                onClick={signOut}
                className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setCurrentView('lobby')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'lobby'
                ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                : 'bg-slate-800/50 text-gray-400 hover:bg-slate-700'
            }`}
          >
            <GamepadIcon className="w-5 h-5" />
            Play Game
          </button>

          <button
            onClick={() => setCurrentView('wallet')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'wallet'
                ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                : 'bg-slate-800/50 text-gray-400 hover:bg-slate-700'
            }`}
          >
            <Wallet className="w-5 h-5" />
            Wallet
          </button>

          <button
            onClick={() => setCurrentView('leaderboard')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'leaderboard'
                ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                : 'bg-slate-800/50 text-gray-400 hover:bg-slate-700'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Leaderboard
          </button>
        </div>

        {currentView === 'lobby' && <GameLobby />}
        {currentView === 'wallet' && <WalletView />}
        {currentView === 'leaderboard' && <Leaderboard />}
      </div>
    </div>
  );
}