import { RoleTabs } from '@/components/RoleTabs';
import { useStore } from '@/data/store';
import { unreadCount } from '@/data/util';
import { on } from '@/data/features';

export default function YardLayout() {
  const { db, me } = useStore();
  const unread = me
    ? db.users.filter((u) => u.role === 'owner').reduce((s, u) => s + unreadCount(db, u.id, 'yard', me.id), 0)
    : 0;
  // Staff look after the horses; messaging owners and billing stay with the yard owner.
  const staff = me?.role === 'staff';
  return (
    <RoleTabs
      roles={['yard', 'staff']}
      tabs={[
        { name: 'index', title: 'Today', icon: 'sun', headerShown: false },
        { name: 'horses', title: 'Horses', icon: 'heart' },
        { name: 'yard', title: 'Yard', icon: 'grid' },
        { name: 'diary', title: 'Diary', icon: 'calendar' },
        { name: 'messages', title: 'Messages', icon: 'message-circle', badge: unread, hidden: staff || !on(db, 'messages') },
        { name: 'billing', title: 'Billing', icon: 'credit-card', hidden: staff || !on(db, 'billing') },
      ]}
    />
  );
}
