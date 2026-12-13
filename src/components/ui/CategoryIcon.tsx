import { BookOpen, Clapperboard, Globe, Terminal, Wrench } from 'lucide-react';
import type { CategoryIconName } from '../../types/api';

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (name) {
    case 'clapperboard':
      return <Clapperboard className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'terminal':
    default:
      return <Terminal className={className} />;
  }
}
