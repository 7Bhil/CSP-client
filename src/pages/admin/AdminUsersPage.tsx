import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Plus, UserCheck, UserX } from 'lucide-react';
import { ApiClientError } from '@/api/client';
import { api } from '@/api/services';
import type { Role } from '@/api/types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  FieldLabel,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import { EmptyState, ErrorState, InlineAlert, LoadingList } from '@/components/ui/states';

const roleLabels: Record<Role, string> = {
  admin: 'Admin',
  teacher: 'Enseignant',
  parent: 'Parent',
};

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('parent');

  const [tempSecret, setTempSecret] = useState<{ label: string; password: string } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const usersQuery = useQuery({
    queryKey: ['admin-users', roleFilter, search],
    queryFn: () =>
      api.getUsers({ role: roleFilter || undefined, q: search.trim() || undefined, per_page: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setCreateOpen(false);
      setFirstName('');
      setLastName('');
      setPhone('');
      setEmail('');
      setTempSecret({
        label: `${created.first_name} ${created.last_name} (${created.login})`,
        password: created.temporary_password,
      });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Erreur.' });
    },
  });

  const resetMutation = useMutation({
    mutationFn: ({ id }: { id: number; label: string }) => api.resetUserPassword(id),
    onSuccess: (res, vars) => {
      setTempSecret({ label: vars.label, password: res.temporary_password });
    },
  });

  const suspendMutation = useMutation({
    mutationFn: api.suspendUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setFeedback({ type: 'success', message: 'Compte suspendu et jetons révoqués.' });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: err instanceof ApiClientError ? err.message : 'Action refusée.' });
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: api.reactivateUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setFeedback({ type: 'success', message: 'Compte réactivé.' });
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      first_name: firstName,
      last_name: lastName,
      phone: phone.trim() || null,
      email: email.trim() || null,
      role,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Utilisateurs</h1>
          <p className="text-sm text-muted-foreground">
            Création de comptes, réinitialisation de mot de passe temporaire et suspension.
          </p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Nouveau compte
        </Button>
      </div>

      {feedback ? <InlineAlert variant={feedback.type} message={feedback.message} /> : null}

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Rechercher par nom, téléphone ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          aria-label="Filtrer par rôle"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-44"
        >
          <option value="">Tous les rôles</option>
          <option value="parent">Parents</option>
          <option value="teacher">Enseignants</option>
          <option value="admin">Administration</option>
        </Select>
      </div>

      {usersQuery.isLoading ? (
        <LoadingList rows={5} />
      ) : usersQuery.isError ? (
        <ErrorState onRetry={() => void usersQuery.refetch()} />
      ) : !usersQuery.data || usersQuery.data.data.length === 0 ? (
        <EmptyState
          title="Aucun utilisateur trouvé"
          description="Modifiez vos filtres ou créez un nouveau compte."
        />
      ) : (
        <>
          {/* Vue mobile cartes (#3) */}
          <div className="space-y-3 sm:hidden">
            {usersQuery.data.data.map((u) => (
              <Card key={u.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {u.first_name} {u.last_name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">{u.login}</p>
                    </div>
                    <StatusBadge status={u.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={u.role === 'admin' ? 'accent' : u.role === 'teacher' ? 'primary' : 'neutral'}>
                      {roleLabels[u.role]}
                    </Badge>
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          resetMutation.mutate({
                            id: u.id,
                            label: `${u.first_name} ${u.last_name} (${u.login})`,
                          })
                        }
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset
                      </Button>
                      {u.status === 'active' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => suspendMutation.mutate(u.id)}
                          aria-label="Suspendre"
                        >
                          <UserX className="h-4 w-4 text-destructive" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => reactivateMutation.mutate(u.id)}
                          aria-label="Réactiver"
                        >
                          <UserCheck className="h-4 w-4 text-success" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="hidden sm:block">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-4">Utilisateur</th>
                  <th className="py-3 px-4">Identifiant</th>
                  <th className="py-3 px-4">Rôle</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {usersQuery.data.data.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-foreground">
                        {u.first_name} {u.last_name}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email ?? u.phone ?? '—'}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{u.login}</td>
                    <td className="py-3 px-4">
                      <Badge variant={u.role === 'admin' ? 'accent' : u.role === 'teacher' ? 'primary' : 'neutral'}>
                        {roleLabels[u.role]}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            resetMutation.mutate({
                              id: u.id,
                              label: `${u.first_name} ${u.last_name} (${u.login})`,
                            })
                          }
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Reset MDP
                        </Button>
                        {u.status === 'active' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => suspendMutation.mutate(u.id)}
                            aria-label="Suspendre"
                          >
                            <UserX className="h-4 w-4 text-destructive" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => reactivateMutation.mutate(u.id)}
                            aria-label="Réactiver"
                          >
                            <UserCheck className="h-4 w-4 text-success" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
        </>
      )}

      <Modal open={createOpen} title="Nouveau compte utilisateur" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="u-first" required>
                Prénom
              </FieldLabel>
              <Input id="u-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div>
              <FieldLabel htmlFor="u-last" required>
                Nom
              </FieldLabel>
              <Input id="u-last" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="u-role" required>
              Rôle
            </FieldLabel>
            <Select id="u-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="parent">Parent</option>
              <option value="teacher">Enseignant</option>
              <option value="admin">Administration</option>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="u-phone">Téléphone</FieldLabel>
              <Input
                id="u-phone"
                placeholder="+22901..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="u-email">Email</FieldLabel>
              <Input
                id="u-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              Créer le compte
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={tempSecret !== null}
        title="Mot de passe temporaire (affiché une seule fois)"
        description="Remettez ce mot de passe de manière sécurisée. L’utilisateur devra le changer à sa première connexion."
        onClose={() => setTempSecret(null)}
      >
        {tempSecret ? (
          <div className="space-y-4">
            <p className="text-sm text-foreground font-medium">{tempSecret.label}</p>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary-soft/30 p-3">
              <code className="font-mono text-base font-bold text-primary">
                {tempSecret.password}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void navigator.clipboard?.writeText(tempSecret.password)}
              >
                <Copy className="h-3.5 w-3.5" />
                Copier
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setTempSecret(null)}>
                J’ai noté le mot de passe
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
