import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ArrowLeft } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/dashboard");
      }
    };
    checkUser();
  }, [navigate]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!email || !email.includes("@")) {
        throw new Error("Please enter a valid email address");
      }

      const { data, error } = await supabase.functions.invoke('send-otp', {
        body: { email },
      });

      if (error) throw error;

      setOtpSent(true);
      setResendTimer(30);
      setDevOtp(data.devOtp || null); // For testing only
      
      toast({
        title: "OTP Sent!",
        description: "Check your email for the 6-digit verification code.",
      });

      // Show dev OTP in toast for testing (REMOVE IN PRODUCTION)
      if (data.devOtp) {
        setTimeout(() => {
          toast({
            title: "Development Mode",
            description: `OTP Code: ${data.devOtp}`,
            duration: 10000,
          });
        }, 500);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setOtp("");
    await handleSendOTP({ preventDefault: () => {} } as React.FormEvent);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (otp.length !== 6) {
        throw new Error("Please enter a valid 6-digit OTP");
      }

      const { data, error } = await supabase.functions.invoke('verify-otp', {
        body: { 
          email, 
          otpCode: otp,
          keepLoggedIn 
        },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || "Invalid OTP");
      }

      // Verify the hashed token to create a Supabase session
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: data.hashedToken,
        type: 'email',
      });

      if (verifyError) {
        console.error('Verify error:', verifyError);
        throw verifyError;
      }

      // Store session token for inactivity tracking
      if (keepLoggedIn) {
        localStorage.setItem('session_token', data.sessionToken);
        localStorage.setItem('last_activity', new Date().toISOString());
      } else {
        sessionStorage.setItem('session_token', data.sessionToken);
        sessionStorage.setItem('last_activity', new Date().toISOString());
      }

      toast({
        title: "Success!",
        description: "Logged in successfully.",
      });

      navigate("/dashboard");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Invalid OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A2540] to-[#051628] flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary">
              <span className="text-white font-bold text-xl">B</span>
            </div>
          </div>
          <CardTitle className="text-2xl text-center">BroMentor</CardTitle>
          <CardDescription className="text-center">
            {otpSent ? "Enter verification code" : "Sign in to your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!otpSent ? (
            <form onSubmit={handleSendOTP} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send OTP"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-6">
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start p-0 h-auto hover:bg-transparent"
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                  setDevOtp(null);
                }}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to email
              </Button>

              <div className="space-y-2">
                <Label htmlFor="otp" className="text-center block">
                  Enter the 6-digit code sent to {email}
                </Label>
                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={(value) => setOtp(value)}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                {devOtp && (
                  <p className="text-xs text-center text-muted-foreground mt-2">
                    Dev OTP: {devOtp}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="keepLoggedIn"
                  checked={keepLoggedIn}
                  onCheckedChange={(checked) => setKeepLoggedIn(checked as boolean)}
                />
                <Label
                  htmlFor="keepLoggedIn"
                  className="text-sm font-normal cursor-pointer"
                >
                  Keep me logged in (24hr inactivity timeout)
                </Label>
              </div>

              <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify OTP"}
              </Button>

              <div className="text-center">
                {resendTimer > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Resend OTP in {resendTimer}s
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="link"
                    className="text-sm"
                    onClick={handleResendOTP}
                    disabled={loading}
                  >
                    Resend OTP
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
