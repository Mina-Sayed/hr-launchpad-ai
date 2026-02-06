import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NavLink } from '@/components/NavLink';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/jobs', label: 'Jobs' },
  { to: '/candidates', label: 'Candidates' },
  { to: '/team', label: 'Team' },
];

export function AppHeader() {
  const { currentCompany, companies, credits, signOut, switchCompany, refreshCredits } = useAuth();
  const [switching, setSwitching] = useState(false);

  const companyOptions = useMemo(
    () =>
      companies.map((membership) => ({
        id: membership.company_id,
        name: membership.company?.name ?? 'Workspace',
      })),
    [companies],
  );

  const handleSwitch = async (companyId: string) => {
    setSwitching(true);
    switchCompany(companyId);
    await refreshCredits(companyId);
    setSwitching(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-semibold">HireAI</span>
          </Link>
          <nav className="hidden items-center gap-4 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                activeClassName="text-foreground"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-xs text-muted-foreground sm:block">
            Credits: <span className="font-semibold text-foreground">{credits?.credits_remaining ?? 0}</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={!companyOptions.length || switching}>
                <span className={cn('max-w-[120px] truncate', !currentCompany && 'text-muted-foreground')}>
                  {currentCompany?.name ?? 'Select workspace'}
                </span>
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {companyOptions.map((company) => (
                <DropdownMenuItem key={company.id} onClick={() => handleSwitch(company.id)}>
                  {company.name}
                </DropdownMenuItem>
              ))}
              {!companyOptions.length && (
                <div className="px-3 py-2 text-xs text-muted-foreground">No workspaces yet</div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
