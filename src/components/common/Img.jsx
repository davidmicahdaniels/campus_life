import { ImageOff } from 'lucide-react';
import { fileUrl } from '../../services/supabase/storage';
import { clsx } from '../../utils/format';

/** Image from a storage path, or a quiet tinted placeholder with the category icon when there is none. */
export default function Img({ path, alt = '', seed, icon: Icon = ImageOff, className, imgClass, label }) {
  const src = fileUrl(path);
  return (
    <div className={clsx('relative overflow-hidden bg-brand-soft', className)}>
      {src ? <img src={src} alt={alt} loading="lazy" className={clsx('h-full w-full object-cover', imgClass)} />
        : <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-brand/70"><Icon size={26} strokeWidth={1.5} />{label && <span className="px-2 text-center text-[11px] font-semibold text-brand">{label}</span>}</div>}
    </div>
  );
}
