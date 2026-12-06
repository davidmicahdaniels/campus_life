import { BUCKETS } from '../../services/supabase/storage';

export const newsFields = [
  { name: 'image_path', label: 'Picture', type: 'image', bucket: BUCKETS.news, hint: 'A good picture makes people open the story.' },
  { name: 'title', label: 'Headline', required: true, min: 3, max: 200 },
  { name: 'content', label: 'Story', type: 'textarea', required: true, min: 10, max: 10000, rows: 8, hint: 'Say what happened, where and when.' },
];
