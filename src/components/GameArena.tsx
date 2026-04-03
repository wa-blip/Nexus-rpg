import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Game } from '../lib/supabase';
import { Hand, Scissors, FileText, Trophy, Timer, Users } from 'lucide-react';

interface GameArenaProps {
  gameId: string;
  stake: number;
  onGameEnd: () => void;
}

type Choice = 'rock' | 'paper' | 'scissors';

const CHOICE_ICONS = {
  rock: Hand,
  paper: FileText,
  scissors: Scissors,
};

export function GameArena({ gameId, stake, onGameEnd }: GameArenaProps) {
  const { profile } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [myChoice, setMyChoice] = useState<Choice | null>(null);
  const [timeLeft, setTimeLeft] = useState(10);
  const [status, setStatus] = useState<'waiting' | 'choosing' | 'resolving' | 'finished'>('waiting');
  const [opponent, setOpponent] = useState<{ username: string; id: string } | null>(null);

  useEffect(() => {
    const fetchGame = async () => {
      const { data } = await supabase
        .from('games')
        .select('*')
        .eq('id', gameId)
        .single();

      if (data) {
        setGame(data);

        if (data.status === 'matched' || data.status === 'playing') {
          setStatus('choosing');

          const opponentId = data.player1_id === profile?.id ? data.player2_id : data.player1_id;

          if (data.is_bot_game) {
            const { data: botData } = await supabase
              .from('bot_profiles')
              .select('username')
              .eq('id', opponentId)
              .single();

            setOpponent({ username: botData?.username || 'Bot', id: opponentId! });
          } else {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('username')
              .eq('id', opponentId)
              .single();

            setOpponent({ username: profileData?.username || 'Player', id: opponentId! });
          }
        }

        if (data.status === 'completed') {
          setStatus('finished');
        }
      }
    };

    fetchGame();

    const channel = supabase
      .channel(`game:${gameId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'games',
        filter: `id=eq.${gameId}`
      }, (payload) => {
        const updatedGame = payload.new as Game;
        setGame(updatedGame);

        if (updatedGame.status === 'matched') {
          setStatus('choosing');
        }

        if (updatedGame.status === 'completed') {
          setStatus('finished');
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [gameId, profile?.id]);

  useEffect(() => {
    if (status === 'choosing' && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }

    if (status === 'choosing' && timeLeft === 0 && !myChoice) {
      handleForfeit();
    }
  }, [status, timeLeft, myChoice]);

  const handleChoice = async (choice: Choice) => {
    if (myChoice || !profile) return;

    setMyChoice(choice);
    setStatus('resolving');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/resolve-game`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            gameId,
            playerId: profile.id,
            choice
          })
        }
      );

      const result = await response.json();

      if (result.status === 'completed') {
        setTimeout(() => {
          setStatus('finished');
        }, 2000);
      }
    } catch (error) {
      console.error('Error submitting choice:', error);
    }
  };

  const handleForfeit = async () => {
    if (!profile || !opponent) return;

    await supabase
      .from('games')
      .update({
        status: 'completed',
        winner_id: opponent.id,
        completed_at: new Date().toISOString()
      })
      .eq('id', gameId);

    setStatus('finished');
  };

  if (!game || !profile) return null;

  const isWinner = game.winner_id === profile.id;
  const isDraw = game.status === 'completed' && !game.winner_id;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 border border-slate-700">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-cyan-400" />
            <div>
              <div className="text-sm text-gray-400">Stake</div>
              <div className="text-2xl font-bold text-white">{stake} NX</div>
            </div>
          </div>

          {status === 'choosing' && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/50 px-6 py-3 rounded-lg">
              <Timer className="w-6 h-6 text-red-400" />
              <div>
                <div className="text-sm text-gray-400">Time Left</div>
                <div className="text-3xl font-bold text-red-400">{timeLeft}s</div>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div className="text-center">
            <div className="text-sm text-gray-400 mb-2">You</div>
            <div className="text-xl font-bold text-cyan-400">{profile.username}</div>
            {myChoice && (
              <div className="mt-4 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                {(() => {
                  const Icon = CHOICE_ICONS[myChoice];
                  return <Icon className="w-12 h-12 mx-auto text-cyan-400" />;
                })()}
                <div className="mt-2 text-white capitalize">{myChoice}</div>
              </div>
            )}
          </div>

          <div className="text-center">
            <div className="text-sm text-gray-400 mb-2">Opponent</div>
            <div className="text-xl font-bold text-purple-400">
              {opponent?.username || 'Waiting...'}
            </div>
            {game.status === 'completed' && game.player2_choice && (
              <div className="mt-4 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                {(() => {
                  const Icon = CHOICE_ICONS[game.player2_choice];
                  return <Icon className="w-12 h-12 mx-auto text-purple-400" />;
                })()}
                <div className="mt-2 text-white capitalize">{game.player2_choice}</div>
              </div>
            )}
          </div>
        </div>

        {status === 'choosing' && !myChoice && (
          <div>
            <h3 className="text-2xl font-bold text-white text-center mb-6">
              Make Your Choice!
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {(['rock', 'paper', 'scissors'] as Choice[]).map((choice) => {
                const Icon = CHOICE_ICONS[choice];
                return (
                  <button
                    key={choice}
                    onClick={() => handleChoice(choice)}
                    className="p-8 bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border-2 border-cyan-500/30 hover:border-cyan-500 rounded-xl transition-all transform hover:scale-105"
                  >
                    <Icon className="w-16 h-16 mx-auto text-white mb-3" />
                    <div className="text-lg font-bold text-white capitalize">{choice}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {status === 'resolving' && (
          <div className="text-center py-12">
            <div className="animate-spin w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <div className="text-xl text-white">Waiting for opponent...</div>
          </div>
        )}

        {status === 'finished' && (
          <div className="text-center py-12">
            {isDraw ? (
              <div>
                <div className="text-6xl mb-4">🤝</div>
                <h3 className="text-3xl font-bold text-yellow-400 mb-4">It's a Draw!</h3>
                <p className="text-gray-400 mb-6">No one wins this round</p>
              </div>
            ) : isWinner ? (
              <div>
                <Trophy className="w-20 h-20 mx-auto text-yellow-400 mb-4" />
                <h3 className="text-3xl font-bold text-green-400 mb-4">You Won!</h3>
                <p className="text-xl text-white mb-2">+{Math.floor(stake / 2)} NX</p>
                <p className="text-gray-400">Added to your balance</p>
              </div>
            ) : (
              <div>
                <div className="text-6xl mb-4">😔</div>
                <h3 className="text-3xl font-bold text-red-400 mb-4">You Lost</h3>
                <p className="text-xl text-white mb-2">-{stake} NX</p>
                <p className="text-gray-400">Better luck next time!</p>
              </div>
            )}

            <button
              onClick={onGameEnd}
              className="mt-8 px-8 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600 text-white font-bold rounded-lg transition-all transform hover:scale-105"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}