/*
  # Nexus RPS Game Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users)
      - `username` (text, unique)
      - `nexites_balance` (integer, default 0) - User's NX token balance
      - `total_games` (integer, default 0)
      - `total_wins` (integer, default 0)
      - `total_losses` (integer, default 0)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `transactions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `type` (text) - 'deposit', 'withdrawal', 'game_win', 'game_loss'
      - `amount` (integer) - Amount in NX
      - `status` (text) - 'pending', 'completed', 'failed'
      - `reference` (text) - Transaction reference/game_id
      - `created_at` (timestamptz)
    
    - `games`
      - `id` (uuid, primary key)
      - `stake` (integer) - Stake amount in NX (100, 200, 300, 400, 500)
      - `status` (text) - 'waiting', 'matched', 'playing', 'completed', 'cancelled'
      - `player1_id` (uuid, references profiles)
      - `player2_id` (uuid, references profiles, nullable)
      - `player1_choice` (text, nullable) - 'rock', 'paper', 'scissors'
      - `player2_choice` (text, nullable)
      - `winner_id` (uuid, nullable)
      - `is_bot_game` (boolean, default false)
      - `created_at` (timestamptz)
      - `started_at` (timestamptz, nullable)
      - `completed_at` (timestamptz, nullable)
    
    - `bot_profiles`
      - `id` (uuid, primary key)
      - `username` (text, unique)
      - `avatar_seed` (text) - For generating consistent avatars
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  nexites_balance integer DEFAULT 0 CHECK (nexites_balance >= 0),
  total_games integer DEFAULT 0,
  total_wins integer DEFAULT 0,
  total_losses integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'game_win', 'game_loss')),
  amount integer NOT NULL,
  status text DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  reference text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create games table
CREATE TABLE IF NOT EXISTS games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stake integer NOT NULL CHECK (stake IN (100, 200, 300, 400, 500)),
  status text DEFAULT 'waiting' CHECK (status IN ('waiting', 'matched', 'playing', 'completed', 'cancelled')),
  player1_id uuid NOT NULL REFERENCES profiles(id),
  player2_id uuid REFERENCES profiles(id),
  player1_choice text CHECK (player1_choice IN ('rock', 'paper', 'scissors')),
  player2_choice text CHECK (player2_choice IN ('rock', 'paper', 'scissors')),
  winner_id uuid,
  is_bot_game boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz
);

ALTER TABLE games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view games they're in"
  ON games FOR SELECT
  TO authenticated
  USING (auth.uid() = player1_id OR auth.uid() = player2_id);

CREATE POLICY "Users can insert games"
  ON games FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = player1_id);

CREATE POLICY "Users can update games they're in"
  ON games FOR UPDATE
  TO authenticated
  USING (auth.uid() = player1_id OR auth.uid() = player2_id)
  WITH CHECK (auth.uid() = player1_id OR auth.uid() = player2_id);

-- Create bot_profiles table
CREATE TABLE IF NOT EXISTS bot_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  avatar_seed text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bot_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view bot profiles"
  ON bot_profiles FOR SELECT
  TO authenticated
  USING (true);

-- Insert some bot profiles
INSERT INTO bot_profiles (username, avatar_seed) VALUES
  ('CryptoKnight', 'bot1'),
  ('NexusMaster', 'bot2'),
  ('RPSChamp', 'bot3'),
  ('ThunderFist', 'bot4'),
  ('LuckyStrike', 'bot5'),
  ('ShadowPlayer', 'bot6'),
  ('BlitzKing', 'bot7'),
  ('QuantumAce', 'bot8')
ON CONFLICT (username) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_games_stake ON games(stake);
CREATE INDEX IF NOT EXISTS idx_games_player1 ON games(player1_id);
CREATE INDEX IF NOT EXISTS idx_games_player2 ON games(player2_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at DESC);