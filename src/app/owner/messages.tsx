import { ThreadView } from '@/components/ThreadView';
import { useMe } from '@/data/store';

// Horse owners have one conversation: with the yard team.
export default function OwnerMessages() {
  const me = useMe();
  return <ThreadView ownerId={me.id} />;
}
