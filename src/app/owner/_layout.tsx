import { RoleTabs } from '@/components/RoleTabs';
import { useStore } from '@/data/store';
import { unreadCount } from '@/data/util';
import { on } from '@/data/features';

export default function OwnerLayout() {
  const { db, me } = useStore();
  const unread = me ? unreadCount(db, me.id, 'owner', me.id) : 0;
  return (
    <RoleTabs
      roles={['owner']}
      tabs={[
        { name: 'index', title: 'Home', icon: 'home', headerShown: false },
        { name: 'horses', title: 'My horses', icon: 'heart' },
        { name: 'diary', title: 'Diary', icon: 'calendar' },
        { name: 'messages', title: 'Messages', icon: 'message-circle', badge: unread, hidden: !on(db, 'messages') },
        { name: 'account', title: 'Account', icon: 'credit-card', hidden: !on(db, 'billing') },
      ]}
    />
  );
}
