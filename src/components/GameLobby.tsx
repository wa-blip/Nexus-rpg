import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Coins, AlertCircle } from 'lucide-react';
import { GameArena } from './GameArena';

const STAKES = [100, 200, 300, 400, 500];

export function GameLobby() {
  const { profile, refreshProfile } = useAuth();
  const [selectedStake, setSelectedStake] = useState<number | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!profile) return null;

  const handleStartGame = async (stake: number) => {
    if (profile.nexites_balance < stake) {
      setError('Insufficient balance');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data: existingGames } = await supabase
        .from('games')
        .select('*')
        .eq('stake', stake)
        .eq('status', 'waiting')
        .is('player2_id', null)
        .neq('player1_id', profile.id)
        .limit(1)
        .maybeSingle();

      if (existingGames) {
        const { error: updateError } = await supabase
          .from('games')
          .update({
            player2_id: profile.id,
            status: 'matched',
            started_at: new Date().toISOString()
          })
          .eq('id', existingGames.id);

        if (updateError) throw updateError;

        setGameId(existingGames.id);
        setSelectedStake(stake);
      } else {
        const timeout = setTimeout(async () => {
          const { data: checkGame } = await supabase
            .from('games')
            .select('*')
            .eq('id', newGame.id)
            .single();

          if (checkGame && !checkGame.player2_id) {
            const { data: randomBot } = await supabase
              .from('bot_profiles')
              .select('*')
              .limit(1)
              .order('id', { ascending: false });

            if (randomBot && randomBot.length > 0) {
              await supabase
                .from('games')
                .update({
                  player2_id: randomBot[0].id,
                  is_bot_game: true,
                  status: 'matched',
                  started_at: new Date().toISOString()
                })
                .eq('id', newGame.id);
            }
          }
        }, 5000);

        const { data: newGame, error: createError } = await supabase
          .from('games')
          .insert({
            stake,
            player1_id: profile.id,
            status: 'waiting'
          })
          .select()
          .single();

        if (createError) throw createError;

        setGameId(newGame.id);
        setSelectedStake(stake);
      }

      await refreshProfile();
    } catch (err: any) {
      setError(err.message || 'Failed to start game');
    } finally {
      setLoading(false);
    }
  };

  const handleGameEnd = async () => {
    setGameId(null);
    setSelectedStake(null);
    await refreshProfile();
  };

  if (gameId && selectedStake) {
    return <GameArena gameId={gameId} stake={selectedStake} onGameEnd={handleGameEnd} />;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 border border-slate-700">
        <h2 className="text-3xl font-bold text-white mb-2">Select Your Stake</h2>
        <p className="text-gray-400 mb-8">
          Choose your stake amount and get matched with another player
        </p>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4 flex items-center gap-3 text-red-400">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STAKES.map((stake) => {
            const canAfford = profile.nexites_balance >= stake;
            return (
              <button
                key={stake}
                onClick={() => handleStartGame(stake)}
                disabled={!canAfford || loading}
                className={`p-6 rounded-xl border-2 transition-all transform hover:scale-105 ${
                  canAfford
                    ? 'bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border-cyan-500/30 hover:border-cyan-500'
                    : 'bg-slate-900/50 border-slate-700 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Coins className="w-6 h-6 text-cyan-400" />
                  <span className="text-3xl font-bold text-white">{stake}</span>
                  <span className="text-gray-400">NX</span>
                </div>
                <div className="text-sm text-gray-400">
                  Win: +{Math.floor(stake / 2)} NX
                </div>
                {!canAfford && (
                  <div className="mt-2 text-xs text-red-400">Insufficient balance</div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-8 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
          <h3 className="font-semibold text-white mb-2">How it works:</h3>
          <ul className="space-y-1 text-sm text-gray-400">
            <li>• Select your stake amount</li>
            <li>• Get matched with another player (or bot if no one is available)</li>
            <li>• Choose Rock, Paper, or Scissors within 10 seconds</li>
            <li>• Winner takes 50% of loser's stake, house keeps 50%</li>
            <li>• Forfeiting counts as a loss</li>
          </ul>
        </div>
      </div>
    </div>
  );
}