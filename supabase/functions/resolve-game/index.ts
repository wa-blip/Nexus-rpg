import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface GameResolutionRequest {
  gameId: string;
  playerId: string;
  choice: 'rock' | 'paper' | 'scissors';
}

function determineWinner(choice1: string, choice2: string): 'player1' | 'player2' | 'draw' {
  if (choice1 === choice2) return 'draw';

  if (
    (choice1 === 'rock' && choice2 === 'scissors') ||
    (choice1 === 'scissors' && choice2 === 'paper') ||
    (choice1 === 'paper' && choice2 === 'rock')
  ) {
    return 'player1';
  }

  return 'player2';
}

function getBotChoice(winRate: number = 0.85, playerChoice?: string): string {
  const random = Math.random();

  if (random < winRate && playerChoice) {
    if (playerChoice === 'rock') return 'paper';
    if (playerChoice === 'paper') return 'scissors';
    if (playerChoice === 'scissors') return 'rock';
  }

  const choices = ['rock', 'paper', 'scissors'];
  return choices[Math.floor(Math.random() * choices.length)];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { gameId, playerId, choice }: GameResolutionRequest = await req.json();

    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('*')
      .eq('id', gameId)
      .single();

    if (gameError || !game) {
      throw new Error('Game not found');
    }

    let player2Choice = null;
    let winnerId = null;
    let updateData: any = {};

    if (game.player1_id === playerId) {
      updateData.player1_choice = choice;

      if (game.is_bot_game) {
        player2Choice = getBotChoice(0.85, choice);
        updateData.player2_choice = player2Choice;
        updateData.status = 'completed';
        updateData.completed_at = new Date().toISOString();

        const result = determineWinner(choice, player2Choice);
        if (result !== 'draw') {
          winnerId = result === 'player1' ? game.player1_id : game.player2_id;
          updateData.winner_id = winnerId;
        }
      } else if (game.player2_choice) {
        updateData.status = 'completed';
        updateData.completed_at = new Date().toISOString();

        const result = determineWinner(choice, game.player2_choice);
        if (result !== 'draw') {
          winnerId = result === 'player1' ? game.player1_id : game.player2_id;
          updateData.winner_id = winnerId;
        }
      }
    } else if (game.player2_id === playerId) {
      updateData.player2_choice = choice;

      if (game.player1_choice) {
        updateData.status = 'completed';
        updateData.completed_at = new Date().toISOString();

        const result = determineWinner(game.player1_choice, choice);
        if (result !== 'draw') {
          winnerId = result === 'player1' ? game.player1_id : game.player2_id;
          updateData.winner_id = winnerId;
        }
      }
    }

    const { error: updateError } = await supabase
      .from('games')
      .update(updateData)
      .eq('id', gameId);

    if (updateError) {
      throw updateError;
    }

    if (winnerId && updateData.status === 'completed') {
      const loserId = winnerId === game.player1_id ? game.player2_id : game.player1_id;
      const winAmount = Math.floor(game.stake / 2);

      await supabase.rpc('update_balance_and_stats', {
        p_user_id: winnerId,
        p_amount_change: winAmount,
        p_is_win: true
      });

      await supabase.rpc('update_balance_and_stats', {
        p_user_id: loserId,
        p_amount_change: -game.stake,
        p_is_win: false
      });

      await supabase.from('transactions').insert([
        {
          user_id: winnerId,
          type: 'game_win',
          amount: winAmount,
          status: 'completed',
          reference: gameId
        },
        {
          user_id: loserId,
          type: 'game_loss',
          amount: -game.stake,
          status: 'completed',
          reference: gameId
        }
      ]);
    }

    return new Response(
      JSON.stringify({
        success: true,
        winnerId,
        player2Choice: player2Choice || game.player2_choice,
        status: updateData.status || game.status
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});