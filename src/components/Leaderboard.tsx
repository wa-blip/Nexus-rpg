import { useState, useEffect } from 'react';
import { supabase, Profile } from '../lib/supabase';
import { Trophy, Medal, Award } from 'lucide-react';

export function Leaderboard() {
  const [leaders, setLeaders] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaders();
  }, []);

  const fetchLeaders = async () => {
    setLoading(true);

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .gt('total_games', 0)
      .order('total_wins', { ascending: false })
      .limit(10);

    if (data) {
      setLeaders(data);
    }

    setLoading(false);
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="w-6 h-6 text-yellow-400" />;
    if (index === 1) return <Medal className="w-6 h-6 text-gray-300" />;
    if (index === 2) return <Award className="w-6 h-6 text-orange-400" />;
    return <span className="w-6 text-center text-gray-400 font-bold">{index + 1}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 border border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <Trophy className="w-8 h-8 text-yellow-400" />
          <h2 className="text-3xl font-bold text-white">Leaderboard</h2>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto"></div>
          </div>
        ) : leaders.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No players yet. Be the first to play!
          </div>
        ) : (
          <div className="space-y-3">
            {leaders.map((player, index) => {
              const winRate = player.total_games > 0
                ? Math.round((player.total_wins / player.total_games) * 100)
                : 0;

              return (
                <div
                  key={player.id}
                  className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                    index < 3
                      ? 'bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border-cyan-500/30'
                      : 'bg-slate-900/50 border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 flex items-center justify-center">
                      {getRankIcon(index)}
                    </div>
                    <div>
                      <div className="text-lg font-bold text-white">
                        {player.username}
                      </div>
                      <div className="text-sm text-gray-400">
                        {player.total_games} games played
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-bold text-cyan-400">
                      {player.total_wins}
                    </div>
                    <div className="text-sm text-gray-400">
                      {winRate}% win rate
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}