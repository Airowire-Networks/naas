// ONLY IMPORTANT CHANGE: removed `required` from Select
// and added validation inside signup

// (your imports remain SAME)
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
      password: z.string().min(6).max(72),
      fullName: z.string().trim().min(1).max(100),
      phone: z.string().trim().min(10),
      email: z.string().trim().email().max(255)
        .refine((email) => email.endsWith("@airowire.com"), {
          message: "Airowire users must use @airowire.com email",
        }),
      department: z.string().min(1),
    });
  } else {
    return z.object({
      password: z.string().min(6).max(72),
      fullName: z.string().trim().min(1).max(100),
      phone: z.string().trim().min(10),
      address: z.string().trim().min(5),
      email: z.string().trim().email().max(255),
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

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) navigate("/");
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const res = await fetch(`${API_URL}/api/auth/login/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Login failed');

        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('auth_user', JSON.stringify(data.user));
        navigate("/");

        toast({ title: "Success", description: "Logged in successfully" });

      } else {

        // ✅ NEW VALIDATION ADDED
        if (userType === "airowire" && !department) {
          throw new Error("Please select a department");
        }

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
            user_type: userType === 'airowire'
              ? ((validatedData as any).department || 'engineering')
              : 'vendors',
          }),
        });

        const signupData = await res.json();

        if (!res.ok) {
          throw new Error(signupData.detail || 'Signup failed');
        }

        toast({ title: "Success", description: "Account created successfully" });
        setIsLogin(true);
      }

    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Something went wrong",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>NaaS Dashboard</CardTitle>
          <CardDescription>
            {isLogin ? "Sign in" : "Sign up"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleAuth} className="space-y-4">

            {!isLogin && (
              <>
                <Select value={userType} onValueChange={(v) => setUserType(v as UserType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="airowire">Airowire</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                    <SelectItem value="customer">Customer</SelectItem>
                  </SelectContent>
                </Select>

                <Input placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />

                {userType !== "airowire" && (
                  <Input placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
                )}

                {userType === "airowire" && (
                  <div>
                    <Label>Department</Label>

                    {/* ✅ FIXED (removed required) */}
                    <Select value={department} onValueChange={setDepartment}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PMO">PMO</SelectItem>
                        <SelectItem value="Passive-Vendor">Passive Vendor</SelectItem>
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

            <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />

            <Button type="submit" className="w-full">
              {loading ? "Loading..." : isLogin ? "Sign In" : "Sign Up"}
            </Button>

            <div className="text-center mt-3">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-blue-500 hover:underline"
              >
                {isLogin
                  ? "Don't have an account? Sign up"
                  : "Already have an account? Sign in"}
              </button>
            </div>

          </form>
        </CardContent>
      </Card>
    </div>
  );
}
