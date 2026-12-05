import { CONFIG } from '../../constants/config';
import { useParams } from 'react-router-dom';
import { Building, GraduationCap, CalendarDays, ShoppingBag, MessagesSquare, Users } from 'lucide-react';
import { Card, Badge, Avatar, VerifiedMark } from '../../components/common/Card';
import { Section, ErrorState, EmptyState } from '../../components/common/Feedback';
import { MessageButton, ReportButton, BackLink } from '../../components/common/Misc';
import { PageSkeleton } from '../../components/loaders/Skeletons';
import { ListingCard } from '../../features/cards';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { studentApi, marketplaceApi, communityApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getUniversity } from '../../constants/config';
import { ROLE_LABELS } from '../../constants/enums';
import { fmtDate, timeAgo } from '../../utils/format';
import Button from '../../components/common/Button';

export default function PublicProfile() {
  const { id } = useParams(); const { user } = useAuth();
  const { data: p, loading, error, reload } = useApi(() => studentApi.get(id), [id]);
  const { data: listings } = useApi(async () => { if (CONFIG.useMockApi) return marketplaceApi.list({ owner_id: id, limit: 4 }); const r = await marketplaceApi.list({ limit: 100 }); return { ...r, data: (r.data || []).filter((l) => l.seller?.id === id).slice(0, 4) }; }, [id]);
  const { data: posts } = useApi(() => communityApi.posts.list({ author_id: id, limit: 3 }), [id]);
  useDocumentTitle(p?.full_name);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !p) return <PageSkeleton />;
  const me = user.id === p.id;
  return (
    <div className="space-y-8">
      <div><BackLink to="/dashboard" />
        <Card className="overflow-hidden"><div className="h-24 bg-brand sm:h-32" />
          <div className="px-5 pb-6 sm:px-8"><div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
            <Avatar person={p} size="xl" className="!h-24 !w-24 ring-4 ring-surface sm:!h-28 sm:!w-28" />
            <div className="flex-1"><h1 className="text-2xl font-bold">{p.full_name} {p.is_verified && <VerifiedMark className="!h-5 !w-5" />}</h1><p className="text-muted">{p.department}{p.level ? ` · ${p.level === 'Postgraduate' ? p.level : `${p.level} Level`}` : ''}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">{(p.roles || []).filter((r) => r !== 'student').map((r) => <Badge key={r} tone="info">{ROLE_LABELS[r]}</Badge>)}{p.status !== 'active' && <Badge tone="bad">{p.status}</Badge>}</div></div>
            <div className="flex gap-2">{me ? <Button to="/profile" variant="secondary">Edit profile</Button> : <><MessageButton userId={p.id} /><ReportButton contentType="user" contentId={p.id} variant="secondary" /></>}</div>
          </div>
          {p.bio && <p className="mt-5 max-w-2xl text-muted">{p.bio}</p>}
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted"><span className="flex items-center gap-1.5"><Building size={16} />{getUniversity(p.university_id).name}</span>{p.faculty && <span className="flex items-center gap-1.5"><GraduationCap size={16} />{p.faculty}</span>}<span className="flex items-center gap-1.5"><CalendarDays size={16} />Joined {fmtDate(p.created_at, { month: 'long', year: 'numeric' })}</span></div>
          {p.stats && <div className="mt-5 grid max-w-md grid-cols-3 gap-3 text-center">{[[ShoppingBag, p.stats.listings, 'Listings'], [MessagesSquare, p.stats.posts, 'Posts'], [Users, p.stats.groups, 'Groups']].map(([I, n, l]) => <div key={l} className="rounded-md bg-surface-2 py-3"><I size={16} className="mx-auto mb-1 text-brand" /><p className="text-lg font-bold leading-none">{n}</p><p className="text-xs text-muted">{l}</p></div>)}</div>}
          </div></Card>
      </div>
      <Section title="Active listings">{listings?.length ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{listings.map((l) => <ListingCard key={l.id} item={l} />)}</div> : <EmptyState compact icon={ShoppingBag} title="No active listings" />}</Section>
      <Section title="Recent posts">{posts?.length ? <div className="space-y-3">{posts.map((x) => <Card key={x.id} className="p-4"><p className="text-sm">{x.content}</p><p className="mt-2 text-xs text-subtle">{timeAgo(x.created_at)} · {x.likes_count} likes · {x.comments_count} comments</p></Card>)}</div> : <EmptyState compact icon={MessagesSquare} title="No posts yet" />}</Section>
    </div>
  );
}
