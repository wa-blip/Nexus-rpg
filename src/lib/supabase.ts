import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  username: string;
  nexites_balance: number;
  total_games: number;
  total_wins: number;
  total_losses: number;
  created_at: string;
  updated_at: string;
}

export interface Game {
  id: string;
  stake: number;
  status: 'waiting' | 'matched' | 'playing' | 'completed' | 'cancelled';
  player1_id: string;
  player2_id: string | null;
  player1_choice: 'rock' | 'paper' | 'scissors' | null;
  player2_choice: 'rock' | 'paper' | 'scissors' | null;
  winner_id: string | null;
  is_bot_game: boolean;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: 'deposit' | 'withdrawal' | 'game_win' | 'game_loss';
  amount: number;
  status: string;
  reference: string | null;
  created_at: string;
}