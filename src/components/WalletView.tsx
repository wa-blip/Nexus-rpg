import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Transaction } from '../lib/supabase';
import { ArrowDownCircle, ArrowUpCircle, History, AlertCircle } from 'lucide-react';

export function WalletView() {
  const { profile, refreshProfile } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    if (!profile) return;

    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) {
      setTransactions(data);
    }
  };

  const handleTransaction = async (type: 'deposit' | 'withdrawal') => {
    const numAmount = parseInt(amount);

    if (!numAmount || numAmount < 100) {
      setError('Minimum amount is 100 NX');
      return;
    }

    if (type === 'withdrawal' && profile && numAmount > profile.nexites_balance) {
      setError('Insufficient balance');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/wallet-transaction`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ type, amount: numAmount })
        }
      );

      const result = await response.json();

      if (result.error) {
        throw new Error(result.error);
      }

      setSuccess(`${type === 'deposit' ? 'Deposit' : 'Withdrawal'} successful!`);
      setAmount('');
      await refreshProfile();
      await fetchTransactions();
    } catch (err: any) {
      setError(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 border border-slate-700">
        <h2 className="text-3xl font-bold text-white mb-6">Wallet</h2>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-cyan-500/30 rounded-xl p-6">
            <div className="text-sm text-gray-400 mb-2">Current Balance</div>
            <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
              {profile.nexites_balance} NX
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-6">
            <div className="text-sm text-gray-400 mb-2">Total Games</div>
            <div className="text-4xl font-bold text-white">{profile.total_games}</div>
            <div className="text-sm text-gray-400 mt-2">
              {profile.total_wins}W / {profile.total_losses}L
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4 flex items-center gap-3 text-red-400">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-500/10 border border-green-500/50 rounded-lg p-4 text-green-400">
            {success}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Amount (NX)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (min 100 NX)"
              className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              min="100"
              step="100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handleTransaction('deposit')}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowDownCircle className="w-5 h-5" />
              Deposit
            </button>

            <button
              onClick={() => handleTransaction('withdrawal')}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowUpCircle className="w-5 h-5" />
              Withdraw
            </button>
          </div>
        </div>

        <div className="mt-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
          <p className="text-sm text-gray-400">
            Minimum deposit/withdrawal: 100 NX (1 NX = 1 KSH)
          </p>
        </div>
      </div>

      <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 border border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <History className="w-6 h-6 text-cyan-400" />
          <h3 className="text-2xl font-bold text-white">Recent Transactions</h3>
        </div>

        <div className="space-y-3">
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-400">No transactions yet</div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-700"
              >
                <div className="flex items-center gap-3">
                  {tx.type === 'deposit' || tx.type === 'game_win' ? (
                    <ArrowDownCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <ArrowUpCircle className="w-5 h-5 text-red-400" />
                  )}
                  <div>
                    <div className="text-white font-medium capitalize">
                      {tx.type.replace('_', ' ')}
                    </div>
                    <div className="text-sm text-gray-400">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div
                  className={`text-lg font-bold ${
                    tx.amount > 0 ? 'text-green-400' : 'text-red-400'
                  }`}
                >
                  {tx.amount > 0 ? '+' : ''}{tx.amount} NX
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}