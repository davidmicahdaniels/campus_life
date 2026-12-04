import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Share2, Check } from 'lucide-react';
import Button from '../components/common/Button';
import { Card } from '../components/common/Card';
import { FormModal } from '../components/forms/FormBuilder';
import { useConfirm } from '../components/modals/Modal';
import { useToast } from '../context/ToastContext';

/** Owner / admin management card: edit (modal form), delete (confirm) + extra controls. */
export function OwnerPanel({ noun, fields, initial, onSave, onDelete, redirect, children, title = 'Manage', size = 'lg', toPayload }) {
  const [editing, setEditing] = useState(false); const confirm = useConfirm(); const toast = useToast(); const nav = useNavigate();
  async function del() {
    if (!(await confirm({ title: `Delete this ${noun}?`, message: 'This permanently removes it and cannot be undone.', danger: true, confirmLabel: 'Delete' }))) return;
    try { const r = await onDelete(); toast.success(r?.message || 'Deleted'); nav(redirect); } catch (e) { toast.error(e.message); }
  }
  return (
    <Card className="space-y-3 border-brand/30 bg-brand-soft/30 p-5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-brand">{title}</h3>
      {children}
      <div className="flex gap-2"><Button variant="secondary" icon={Pencil} className="flex-1" onClick={() => setEditing(true)}>Edit</Button><Button variant="dangerSoft" icon={Trash2} className="flex-1" onClick={del}>Delete</Button></div>
      {editing && <FormModal open title={`Edit ${noun}`} size={size} fields={fields} initial={initial} submitLabel="Save changes" id="edit-form" onClose={() => setEditing(false)}
        onSubmit={async (v) => { const r = await onSave(toPayload ? toPayload(v) : v); toast.success(r?.message || 'Saved'); setEditing(false); }} />}
    </Card>
  );
}

export function ShareButton({ title, variant = 'ghost', size = 'sm' }) {
  const toast = useToast(); const [done, setDone] = useState(false);
  return <Button variant={variant} size={size} icon={done ? Check : Share2} onClick={async () => {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast.success('Link copied to clipboard'); } setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* cancelled */ }
  }}>{done ? 'Shared' : 'Share'}</Button>;
}

export function DetailGrid({ children, aside }) {
  return <div className="grid gap-6 lg:grid-cols-3"><div className="space-y-6 lg:col-span-2">{children}</div><aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">{aside}</aside></div>;
}
