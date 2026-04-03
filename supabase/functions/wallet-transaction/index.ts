import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TransactionRequest {
  type: 'deposit' | 'withdrawal';
  amount: number;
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

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { type, amount }: TransactionRequest = await req.json();

    if (amount < 100) {
      throw new Error('Minimum transaction amount is 100 NX');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('nexites_balance')
      .eq('id', user.id)
      .single();

    if (profileError) {
      throw profileError;
    }

    if (type === 'withdrawal' && profile.nexites_balance < amount) {
      throw new Error('Insufficient balance');
    }

    const newBalance = type === 'deposit'
      ? profile.nexites_balance + amount
      : profile.nexites_balance - amount;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ nexites_balance: newBalance })
      .eq('id', user.id);

    if (updateError) {
      throw updateError;
    }

    const { error: transactionError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        type,
        amount: type === 'deposit' ? amount : -amount,
        status: 'completed',
        reference: `${type}_${Date.now()}`
      });

    if (transactionError) {
      throw transactionError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        newBalance,
        transaction: { type, amount }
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