export type VisionCardLayout = 'standard' | 'tall' | 'wide' | 'quote';
export type VisionCardTint = 'cream' | 'pink' | 'sage' | 'butter' | 'sky' | 'lavender';
export type VisionSticker = 'none' | 'star' | 'flower' | 'heart' | 'sparkle' | 'moon';

export interface VisionCategory {
  id: string;
  label: string;
  color: string;
  isCustom?: boolean;
}

/** Maps 1:1 to future Supabase table `vision_items` + Storage bucket path. */
export interface VisionItem {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  imageDataUrl: string | null; // Client-compressed data URL locally; future Supabase Storage URL
  imageStoragePath?: string | null;
  targetDate: string; // YYYY-MM-DD or ''
  notes: string;
  favorite: boolean;
  layout: VisionCardLayout;
  tint: VisionCardTint;
  sticker: VisionSticker;
  trackProgress: boolean;
  progressPct: number; // 0..100 (only shown when trackProgress is true)
  order: number;
  rotation: number; // subtle -1.6..1.6 deg scrapbook tilt
  createdAt: string;
  updatedAt: string;
}

export interface VisionInspiration {
  featuredQuote: string;
  dreamingAbout: string;
  featuredGoal: string;
}

export interface VisionBoardState {
  version: 1;
  items: VisionItem[];
  categories: VisionCategory[];
  inspiration: VisionInspiration;
}

export const DEFAULT_VISION_CATEGORIES: VisionCategory[] = [
  { id: 'career', label: 'Career & Dream Job', color: '#E07AB5' },
  { id: 'education', label: 'Education & Skills', color: '#5A8FD1' },
  { id: 'finance', label: 'Financial Freedom', color: '#7C9A51' },
  { id: 'travel', label: 'Travel & Places', color: '#4F9A9D' },
  { id: 'lifestyle', label: 'Lifestyle & Experiences', color: '#D49A3A' },
  { id: 'growth', label: 'Personal Growth', color: '#7E6BC4' },
  { id: 'health', label: 'Health & Wellness', color: '#E07AB5' },
  { id: 'wishlist', label: 'Things I Want', color: '#D98E73' },
  { id: 'own-dreams', label: 'My Own Little Dreams', color: '#9BAE64' },
];

export const VISION_TINT_STYLES: Record<
  VisionCardTint,
  { label: string; bg: string; border: string; accent: string; text: string }
> = {
  cream: {
    label: 'Cream',
    bg: 'linear-gradient(155deg, #FFFDF8 0%, #FBF3E4 100%)',
    border: '#E9DBC2',
    accent: '#D49A3A',
    text: '#2B2218',
  },
  pink: {
    label: 'Blush',
    bg: 'linear-gradient(155deg, #FEF4F9 0%, #F9E0EE 100%)',
    border: '#EBBFD8',
    accent: '#E07AB5',
    text: '#4B1D36',
  },
  sage: {
    label: 'Sage',
    bg: 'linear-gradient(155deg, #F3F8EB 0%, #E2ECD2 100%)',
    border: '#C4D6A8',
    accent: '#7C9A51',
    text: '#283A15',
  },
  butter: {
    label: 'Butter',
    bg: 'linear-gradient(155deg, #FFFBEF 0%, #FAEDC6 100%)',
    border: '#EAD399',
    accent: '#D49A3A',
    text: '#4F3811',
  },
  sky: {
    label: 'Sky',
    bg: 'linear-gradient(155deg, #F2F7FE 0%, #DCEAF9 100%)',
    border: '#BED3EE',
    accent: '#5A8FD1',
    text: '#1B3A5E',
  },
  lavender: {
    label: 'Lavender',
    bg: 'linear-gradient(155deg, #F6F3FE 0%, #E7E0F9 100%)',
    border: '#CDC1EC',
    accent: '#7E6BC4',
    text: '#342663',
  },
};
