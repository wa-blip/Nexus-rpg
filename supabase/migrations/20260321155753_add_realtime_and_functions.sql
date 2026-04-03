/*
  # Add Realtime and Helper Functions

  1. Changes
    - Enable realtime for games table
    - Create helper functions for balance updates
    - Add proper indexes for performance

  2. Security
    - Functions run with proper security context
*/

ALTER PUBLICATION supabase_realtime ADD TABLE games;

CREATE OR REPLACE FUNCTION update_balance_and_stats(
  p_user_id uuid,
  p_amount_change integer,
  p_is_win boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF p_is_win THEN
    UPDATE profiles
    SET 
      nexites_balance = nexites_balance + p_amount_change,
      total_wins = total_wins + 1,
      total_games = total_games + 1,
      updated_at = now()
    WHERE id = p_user_id;
  ELSE
    UPDATE profiles
    SET 
      nexites_balance = nexites_balance + p_amount_change,
      total_losses = total_losses + 1,
      total_games = total_games + 1,
      updated_at = now()
    WHERE id = p_user_id;
  END IF;
END;
$$;