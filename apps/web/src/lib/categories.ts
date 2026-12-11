import type { CategoryDto } from '@event-booking/contracts';
import { Drama, type LucideIcon, Music, Presentation, Trophy } from 'lucide-react';

export interface CategoryStyle {
  label: string;
  Icon: LucideIcon;
  /** Static class names, so Tailwind can find them at build time. */
  text: string;
  solid: string;
  tint: string;
  gradient: string;
}

export const CATEGORIES: Record<CategoryDto, CategoryStyle> = {
  CONCERT: {
    label: 'Concert',
    Icon: Music,
    text: 'text-concert-ink',
    solid: 'bg-concert',
    tint: 'bg-concert-tint',
    gradient: 'from-concert to-concert/80',
  },
  CONFERENCE: {
    label: 'Conference',
    Icon: Presentation,
    text: 'text-conference-ink',
    solid: 'bg-conference',
    tint: 'bg-conference-tint',
    gradient: 'from-conference to-conference/80',
  },
  SPORTS: {
    label: 'Sports',
    Icon: Trophy,
    text: 'text-sports-ink',
    solid: 'bg-sports',
    tint: 'bg-sports-tint',
    gradient: 'from-sports to-sports/80',
  },
  THEATRE: {
    label: 'Theatre',
    Icon: Drama,
    text: 'text-theatre-ink',
    solid: 'bg-theatre',
    tint: 'bg-theatre-tint',
    gradient: 'from-theatre to-theatre/80',
  },
};

export const CATEGORY_ORDER: CategoryDto[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];
