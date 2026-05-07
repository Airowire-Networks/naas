import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldX } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getLastAllowedRoute } from '@/hooks/useTrackLastRoute';

export default function AccessDenied() {
  const navigate = useNavigate();
  const { userType } = useAuth();

  const homePage = userType === 'engineering' ? '/engineering/my-heatmaps' : '/dashboard';
  const lastRoute = getLastAllowedRoute(userType);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          <ShieldX className="h-16 w-16 text-destructive" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">
            You don't have permission to access this page.
          </p>
          {userType && (
            <p className="text-sm text-muted-foreground">
              Your account type (<strong className="capitalize">{userType}</strong>) is not authorised for this section.
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Button
            onClick={() => navigate(homePage, { replace: true })}
            className="w-full"
          >
            Return to My Dashboard
          </Button>
          <Button
            onClick={() => navigate(lastRoute, { replace: true })}
            variant="outline"
            className="w-full"
          >
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
}

