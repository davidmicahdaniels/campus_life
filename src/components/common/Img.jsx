import { ImageOff } from 'lucide-react';
import { fileUrl } from '../../services/supabase/storage';
import { clsx, gradientFor } from '../../utils/format';

/** Image from a storage path, or a deterministic gradient + icon placeholder when there is none. */
export default function Img({ path, alt = '', seed, icon: Icon = ImageOff, className, imgClass, label }) {
  const src = fileUrl(path);
  return (
    <div className={clsx('relative overflow-hidden bg-surface-2', className)} style={src ? undefined : { background: gradientFor(seed || alt || 'x') }}>
      {src ? <img src={src} alt={alt} loading="lazy" className={clsx('h-full w-full object-cover', imgClass)} />
        : <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/90"><Icon size={30} strokeWidth={1.6} />{label && <span className="px-2 text-center text-[11px] font-semibold uppercase tracking-wider text-white/80">{label}</span>}</div>}
    </div>
  );
}
