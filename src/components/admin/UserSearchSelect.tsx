import { useState } from 'react';
import { Check, ChevronsUpDown, Loader2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import type { AdminProfile } from '@/hooks/useCards';

interface UserSearchSelectProps {
  profiles: AdminProfile[];
  isLoading?: boolean;
  value: string;
  onChange: (userId: string) => void;
  placeholder?: string;
  className?: string;
}

const getProfileLabel = (profile: AdminProfile) => {
  if (profile.username && profile.email) {
    return `${profile.username} (${profile.email})`;
  }
  return profile.username || profile.email || profile.id;
};

/**
 * Searchable combobox for selecting a user by username, email, or ID.
 */
export const UserSearchSelect = ({
  profiles,
  isLoading = false,
  value,
  onChange,
  placeholder = 'Sélectionner un utilisateur',
  className,
}: UserSearchSelectProps) => {
  const [open, setOpen] = useState(false);

  const selectedProfile = profiles.find((p) => p.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-card border-border font-normal text-left h-10 px-3',
            !selectedProfile && 'text-muted-foreground',
            className,
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <User className="w-4 h-4 shrink-0 text-muted-foreground" />
            <span className="truncate">
              {selectedProfile ? getProfileLabel(selectedProfile) : placeholder}
            </span>
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Rechercher par pseudo, email ou ID..." />
          <CommandList>
            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                <CommandEmpty>Aucun utilisateur trouvé.</CommandEmpty>
                <CommandGroup>
                  {profiles.map((profile) => {
                    const isSelected = profile.id === value;
                    const searchValue = `${profile.username ?? ''} ${profile.email ?? ''} ${profile.id}`;
                    return (
                      <CommandItem
                        key={profile.id}
                        value={searchValue}
                        onSelect={() => {
                          onChange(isSelected ? '' : profile.id);
                          setOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            'mr-2 h-4 w-4 shrink-0',
                            isSelected ? 'opacity-100 text-primary' : 'opacity-0',
                          )}
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium truncate">
                            {profile.username || profile.email || profile.id}
                          </span>
                          {profile.username && profile.email && (
                            <span className="text-xs text-muted-foreground truncate">
                              {profile.email}
                            </span>
                          )}
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
