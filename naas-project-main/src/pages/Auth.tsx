import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
 
const API_URL = "http://10.4.4.53:8000";
 
type UserType = "airowire" | "vendor" | "customer";
 
const getAuthSchema = (userType: UserType) => {
  if (userType === "airowire") {
    return z.object({
      password: z.string().min(6, { message: "Password must be at least 6 characters" }).max(72),
      fullName: z.string().trim().min(1, "Full name is required").max(100),
      phone: z.string().trim().min(10, "Phone number is required"),
      email: z.string().trim().email({ message: "Invalid email address" }).max(255)
        .refine((email) => email.endsWith("@airowire.com"), {
          message: "Airowire users must use @airowire.com email",
        }),
      department: z.string().min(1, "Department is required"),
    });
  } else {
    return z.object({
      password: z.string().min(6, { message: "Password must be at least 6 characters" }).max(72),
      fullName: z.string().trim().min(1, "Full name is required").max(100),
      phone: z.string().trim().min(10, "Phone number is required"),
      address: z.string().trim().min(5, "Address is required"),
      email: z.string().trim().email({ message: "Invalid email address" }).max(255),
    });
  }
};
 
export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [userType, setUserType] = useState<UserType>("airowire");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showOtpAuth, setShowOtpAuth] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
 
  useEffect(() => {
    // Check for existing Django token
    const token = localStorage.getItem('auth_token');
    if (token) {
      navigate("/");
    }
  }, [navigate]);
 
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
 
    try {
      if (isLogin) {
        // Simple validation for login
        if (!email || !password) {
          throw new Error("Email and password are required");
        }
 
        const res = await fetch(`${API_URL}/api/auth/login/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
 
        const data = await res.json();
 
        if (!res.ok) {
          throw new Error(data.detail || 'Login failed');
        }
 
        // Store token and user in localStorage
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('auth_user', JSON.stringify(data.user));
        navigate("/");
 
        toast({
          title: "Success",
          description: "Logged in successfully",
        });
      } else {
        // Validate signup data based on user type
        const schema = getAuthSchema(userType);
        const validatedData = schema.parse({
          email,
          password,
          fullName,
          phone,
          ...(userType === "airowire" ? { department } : { address }),
        });
 
        const res = await fetch(`${API_URL}/api/auth/signup/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: validatedData.email,
            password: validatedData.password,
            full_name: validatedData.fullName,
            phone: validatedData.phone,
            address: userType !== 'airowire' ? (validatedData as any).address : null,
            user_type: userType === 'airowire' ? ((validatedData as any).department || 'engineering') : 'vendors',
          }),
        });
 
        const signupData = await res.json();
 
        if (!res.ok) {
          if ((signupData.detail || '').includes('already')) {
            toast({
              title: "Account exists",
              description: "This email is already registered. Please login instead.",
              variant: "destructive",
            });
            setIsLogin(true);
          } else {
            throw new Error(signupData.detail || 'Signup failed');
          }
        } else {
          toast({
            title: "Success",
            description: "Account created successfully! You can now log in.",
          });
          setIsLogin(true);
        }
      }
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        const message = (error.message || "").toLowerCase();
        if (message.includes("confirm") || message.includes("not confirmed")) {
          setNeedsConfirmation(true);
          toast({
            title: "Email not confirmed",
            description: "Please confirm your email address. You can resend the confirmation email below.",
            variant: "destructive",
          });
          return;
        }
        toast({
          title: "Error",
          description: error.message || "An error occurred",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };
 
  const handleResendConfirmation = async () => {
    toast({ title: "Info", description: "Please contact your administrator to activate your account." });
  };
 
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ title: "Error", description: "Please enter your email address", variant: "destructive" });
      return;
    }
    setResetLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to send reset email');
      toast({ title: "Success", description: "Password reset instructions sent to your email." });
      setShowForgotPassword(false);
      setEmail("");
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to send reset email",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };
 
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpEmail) {
      toast({ title: "Error", description: "Please enter your email address", variant: "destructive" });
      return;
    }
 
    setOtpLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/send-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to send OTP');
      setOtpSent(true);
      toast({ title: "OTP Sent", description: "Check your email for the 6-digit one-time password" });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to send OTP",
        variant: "destructive",
      });
    } finally {
      setOtpLoading(false);
    }
  };
 
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      toast({ title: "Error", description: "Please enter a valid OTP", variant: "destructive" });
      return;
    }
 
    setOtpLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/verify-otp/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Invalid OTP');
 
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
 
      toast({ title: "Success", description: "Logged in successfully via OTP" });
      navigate('/');
      setShowOtpAuth(false);
      setOtp("");
      setOtpEmail("");
      setOtpSent(false);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Invalid OTP",
        variant: "destructive",
      });
    } finally {
      setOtpLoading(false);
    }
  };
 
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
 
    if (!newPassword || !confirmPassword) {
      toast({ title: "Error", description: "Please fill in all fields", variant: "destructive" });
      return;
    }
 
    if (newPassword !== confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }
 
    if (newPassword.length < 8) {
      toast({ title: "Error", description: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
 
    setResetLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
 
      if (error) throw error;
 
      toast({
        title: "Success",
        description: "Password updated successfully",
      });
 
      setNewPassword("");
      setConfirmPassword("");
      navigate("/auth");
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to update password",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };
 
  if (localStorage.getItem('auth_token')) {
    return null;
  }
 
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/20 to-accent/10 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            NaaS Dashboard
          </CardTitle>
          <CardDescription>
            {showForgotPassword
              ? "Reset your password"
              : showOtpAuth
              ? "Sign in with OTP"
              : isLogin
              ? "Sign in to your account"
              : "Create a new account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Forgot Password Form */}
          {showForgotPassword && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="resetEmail">Email Address *</Label>
                <Input
                  id="resetEmail"
                  type="email"
                  placeholder="your@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={resetLoading}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                We'll send you a link to reset your password.
              </p>
              <Button type="submit" className="w-full" disabled={resetLoading}>
                {resetLoading ? "Sending..." : "Send Reset Link"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setShowForgotPassword(false);
                  setEmail("");
                }}
                disabled={resetLoading}
              >
                Back to Sign In
              </Button>
            </form>
          )}
 
          {/* OTP Authentication Form */}
          {showOtpAuth && (
            <form className="space-y-4">
              {!otpSent ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="otpEmail">Email Address *</Label>
                    <Input
                      id="otpEmail"
                      type="email"
                      placeholder="your@example.com"
                      value={otpEmail}
                      onChange={(e) => setOtpEmail(e.target.value)}
                      required
                      disabled={otpLoading}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    We'll send you a one-time password via email.
                  </p>
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleSendOtp}
                    disabled={otpLoading}
                  >
                    {otpLoading ? "Sending..." : "Send OTP"}
                  </Button>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="otpCode">Enter OTP *</Label>
                    <Input
                      id="otpCode"
                      type="text"
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                      maxLength={6}
                      required
                      disabled={otpLoading}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    A login link has been sent to your email. Please check your email and login from there.
                  </p>
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleVerifyOtp}
                    disabled={otpLoading || otp.length < 6}
                  >
                    {otpLoading ? "Verifying..." : "Verify OTP"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setOtpSent(false)}
                    disabled={otpLoading}
                  >
                    Back
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setShowOtpAuth(false);
                  setOtp("");
                  setOtpEmail("");
                  setOtpSent(false);
                }}
              >
                Cancel
              </Button>
            </form>
          )}
 
          {/* Password Reset Form (from recovery email) */}
          {typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("mode") === "recovery" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password *</Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={resetLoading}
                />
                <p className="text-xs text-muted-foreground">At least 8 characters</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={resetLoading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={resetLoading}>
                {resetLoading ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}
 
          {/* Standard Sign In / Sign Up Form */}
          {!showForgotPassword && !showOtpAuth && !new URLSearchParams(window.location.search).get("mode") && (
            <>
              <form onSubmit={handleAuth} className="space-y-4">
                {!isLogin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="userType">I am a</Label>
                      <Select value={userType} onValueChange={(v) => setUserType(v as UserType)}>
                        <SelectTrigger id="userType">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="airowire">Airowire User</SelectItem>
                          <SelectItem value="vendor">Vendor</SelectItem>
                          <SelectItem value="customer">Customer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
 
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        type="text"
                        placeholder="John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </>
                )}
 
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={userType === "airowire" && !isLogin ? "you@airowire.com" : "you@example.com"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                  {!isLogin && userType === "airowire" && (
                    <p className="text-xs text-muted-foreground">Must be an @airowire.com email</p>
                  )}
                </div>
 
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password *</Label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(true);
                          setEmail("");
                        }}
                        className="text-xs text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                  {!isLogin && (
                    <p className="text-xs text-muted-foreground">At least 6 characters</p>
                  )}
                </div>
 
                {!isLogin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 234 567 8900"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
 
                    {userType !== "airowire" && (
                      <div className="space-y-2">
                        <Label htmlFor="address">Address *</Label>
                        <Input
                          id="address"
                          type="text"
                          placeholder="123 Main St, City, State"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          required
                          disabled={loading}
                        />
                      </div>
                    )}
 
                    {userType === "airowire" && (
                      <div className="space-y-2">
                        <Label htmlFor="department">Department *</Label>
                        <Select value={department} onValueChange={setDepartment} required>
                          <SelectTrigger id="department">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PMO">PMO</SelectItem>
                            <SelectItem value="Passive-Vendor">Passive-Vendor</SelectItem>
                            <SelectItem value="Operations">Operations</SelectItem>
                            <SelectItem value="Finance">Finance</SelectItem>
                            <SelectItem value="Management">Management</SelectItem>
                            <SelectItem value="Engineering">Engineering</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </>
                )}
 
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Loading..." : isLogin ? "Sign In" : "Sign Up"}
                </Button>
              </form>
 
              {needsConfirmation && (
                <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                  Your email is not confirmed. Click the button below to resend the confirmation email.
                  <div className="mt-2">
                    <Button size="sm" onClick={handleResendConfirmation} disabled={resendLoading}>
                      {resendLoading ? "Sending..." : "Resend confirmation email"}
                    </Button>
                  </div>
                </div>
              )}
 
              <div className="mt-4 space-y-2 text-center text-sm">
                <div>
                  <button
                    type="button"
                    onClick={() => setIsLogin(!isLogin)}
                    className="text-primary hover:underline"
                    disabled={loading}
                  >
                    {isLogin
                      ? "Don't have an account? Sign up"
                      : "Already have an account? Sign in"}
                  </button>
                </div>
                {isLogin && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowOtpAuth(true);
                        setOtpEmail("");
                        setOtp("");
                        setOtpSent(false);
                      }}
                      className="text-primary hover:underline text-xs"
                    >
                      Sign in with OTP instead
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
 
