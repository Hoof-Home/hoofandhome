import { RoleTabs } from '@/components/RoleTabs';
import { useStore } from '@/data/store';
import { unreadCount } from '@/data/util';

export default function YardLayout() {
  const { db, me } = useStore();
  const unread = me
    ? db.users.filter((u) => u.role === 'owner').reduce((s, u) => s + unreadCount(db, u.id, 'yard', me.id), 0)
    : 0;
  return (
    <RoleTabs
      role="yard"
      tabs={[
        { name: 'index', title: 'Today', icon: 'sun', headerShown: false },
        { name: 'yard', title: 'Yard', icon: 'grid' },
        { name: 'diary', title: 'Diary', icon: 'calendar' },
        { name: 'messages', title: 'Messages', icon: 'message-circle', badge: unread },
        { name: 'billing', title: 'Billing', icon: 'credit-card' },
      ]}
    />
  );
}
