import { navigation } from '@/lib/navigation';
import { resolveNavigationIcon } from '@/components/layout/Sidebar';

function flatten(items) {
  return items.flatMap((item) => [item, ...(item.children || [])]);
}

test('all navigation icons resolve explicitly', () => {
  expect(() => flatten(navigation).forEach((item) => resolveNavigationIcon(item.icon))).not.toThrow();
});

test('unknown navigation icons fail loudly', () => {
  expect(() => resolveNavigationIcon('MissingIcon')).toThrow('Unknown navigation icon: MissingIcon');
});