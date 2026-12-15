import { ThreadView } from '@/components/ThreadView';
import { useMe } from '@/data/store';
import { only } from '@/components/guards';

// Horse owners have one conversation: with the yard team.
function OwnerMessages() {
  const me = useMe();
  return <ThreadView ownerId={me.id} />;
}

export default only(['owner'], OwnerMessages, 'messages');
