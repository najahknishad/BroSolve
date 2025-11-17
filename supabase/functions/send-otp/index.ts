import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email } = await req.json();
    console.log('Generating OTP for email:', email);

    if (!email || !email.includes('@')) {
      return new Response(
        JSON.stringify({ error: 'Valid email is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

    // Invalidate any previous unused OTPs for this email
    await supabase
      .from('otp_codes')
      .update({ used: true })
      .eq('email', email)
      .eq('used', false);

    // Store new OTP in database
    const { error: insertError } = await supabase
      .from('otp_codes')
      .insert({
        email,
        otp_code: otpCode,
        expires_at: expiresAt.toISOString(),
        used: false,
      });

    if (insertError) {
      console.error('Error storing OTP:', insertError);
      throw insertError;
    }

    // TODO: Integrate with email service (e.g., Resend, SendGrid)
    // For now, log the OTP to console for testing
    console.log(`
      ====================================
      OTP CODE FOR ${email}: ${otpCode}
      EXPIRES AT: ${expiresAt.toISOString()}
      ====================================
    `);

    // In production, send email here:
    // await sendEmail({
    //   to: email,
    //   subject: 'Your BroMentor Login Code',
    //   body: `Your verification code is: ${otpCode}. Valid for 5 minutes.`
    // });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'OTP sent successfully',
        // REMOVE THIS IN PRODUCTION - only for testing
        devOtp: otpCode 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in send-otp function:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
