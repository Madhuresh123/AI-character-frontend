'use client';

import { AuthGuard } from '@/components/auth/AuthGuard';
import { useAppSelector } from '@/store/hooks';
import { useAuth } from '@/hooks/useAuth';
import { TierBadge } from '@/components/credits/TierBadge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { LogOut, User, Mail, Calendar } from 'lucide-react';

/**
 * User Profile page — displays account information and tier details.
 *
 * - Protected route: wrapped with AuthGuard (requires authentication)
 * - Shows user name, email, tier, and account creation date
 * - Provides logout action
 *
 * Validates: Requirements 13.1, 7.4
 */
export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}

function ProfileContent() {
  const user = useAppSelector((state) => state.auth.user);
  const { logout, isLoggingOut } = useAuth();

  if (!user) {
    return null;
  }

  const tier = (user.tier || 'free') as 'guest' | 'free';
  const dailyLimit = tier === 'guest' ? 5 : 20;

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account information and settings
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Account Details
          </CardTitle>
          <CardDescription>
            Manage your profile and view your subscription tier
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Name */}
          <div className="flex items-center gap-3">
            <User className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Name</p>
              <p className="text-sm font-medium text-foreground">{user.name}</p>
            </div>
          </div>

          {/* Email */}
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm font-medium text-foreground">{user.email}</p>
            </div>
          </div>

          {/* Tier */}
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Subscription Tier</p>
              <TierBadge tier={tier} dailyLimit={dailyLimit} />
            </div>
          </div>

          {/* Logout */}
          <div className="pt-4 border-t border-border">
            <Button
              variant="destructive"
              onClick={logout}
              disabled={isLoggingOut}
              className="w-full sm:w-auto"
            >
              <LogOut className="h-4 w-4" />
              {isLoggingOut ? 'Signing out…' : 'Sign Out'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
