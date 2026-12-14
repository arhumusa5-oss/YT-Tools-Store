'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { AdminNote } from '@/lib/types';
import { playAdminSound } from '@/lib/adminSound';
import { adminConfirm } from '@/lib/adminConfirm';
import { AnimatedNumber } from '@/components/admin/AnimatedNumber';
import {
  StickyNote,
  Plus,
  Pin,
  PinOff,
  CheckCircle2,
  Circle,
  Trash2,
  Copy,
  Check,
  Search,
  Edit3,
  X,
  Save,
  Tag,
} from 'lucide-react';

const TAG_CONFIG: Record<
  AdminNote['tag'],
  { label: string; badge: string; border: string }
> = {
  payment_pending: {
    label: 'Payment Pending',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
    border: 'border-amber-500/30',
  },
  urgent: {
    label: 'Urgent',
    badge: 'bg-red-500/15 text-red-400 border-red-500/30',
    border: 'border-red-500/25',
  },
  followup: {
    label: 'Follow-up',
    badge: 'bg-[#FFE600]/15 text-[#FFE600] border-[#FFE600]/30',
    border: 'border-[#FFE600]/25',
  },
  supplier: {
    label: 'Supplier',
    badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    border: 'border-sky-500/25',
  },
  general: {
    label: 'General',
    badge: 'bg-white/[0.08] text-zinc-300 border-white/15',
    border: 'border-white/[0.08]',
  },
};

export default function AdminNotesPage() {
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [tag, setTag] = useState<AdminNote['tag']>('followup');
  const [content, setContent] = useState('');

  // Edit modal / inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editOrderRef, setEditOrderRef] = useState('');
  const [editTag, setEditTag] = useState<AdminNote['tag']>('general');
  const [editContent, setEditContent] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'done' | 'pinned' | AdminNote['tag']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/notes');
      const data = await res.json();
      if (data.success && Array.isArray(data.notes)) {
        setNotes(data.notes);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, orderRef, tag, content }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.notes)) {
        playAdminSound('success');
        setNotes(data.notes);
        setTitle('');
        setOrderRef('');
        setContent('');
        setTag('followup');
      } else {
        alert(data.error || 'Failed to save note.');
      }
    } catch {
      alert('Failed to connect to server.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note: AdminNote) => {
    playAdminSound('click');
    const nextPinned = !note.pinned;
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, pinned: nextPinned } : n)));
    await fetch('/api/admin/notes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: note.id, pinned: nextPinned }),
    });
  };

  const handleToggleDone = async (note: AdminNote) => {
    playAdminSound(note.done ? 'click' : 'success');
    const nextDone = !note.done;
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, done: nextDone } : n)));
    await fetch('/api/admin/notes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: note.id, done: nextDone }),
    });
  };

  const startEdit = (note: AdminNote) => {
    playAdminSound('click');
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditOrderRef(note.orderRef || '');
    setEditTag(note.tag);
    setEditContent(note.content);
  };

  const handleSaveEdit = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title: editTitle,
          orderRef: editOrderRef,
          tag: editTag,
          content: editContent,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.notes)) {
        playAdminSound('success');
        setNotes(data.notes);
        setEditingId(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (note: AdminNote) => {
    const confirmed = await adminConfirm(
      `Delete note "${note.title}"? This action cannot be undone.`,
      { title: 'Delete Note', confirmLabel: 'Delete Note', destructive: true }
    );
    if (!confirmed) return;
    const res = await fetch(`/api/admin/notes?id=${encodeURIComponent(note.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (data.success && Array.isArray(data.notes)) {
      setNotes(data.notes);
    }
  };

  const copyNote = (note: AdminNote) => {
    const text = `${note.title}${note.orderRef ? ` (${note.orderRef})` : ''}\n${note.content}`.trim();
    navigator.clipboard.writeText(text);
    playAdminSound('click');
    setCopiedId(note.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filteredNotes = useMemo(() => {
    const q = search.toLowerCase().trim();
    return notes
      .filter((n) => {
        if (filterTab === 'done') {
          if (!n.done) return false;
        } else {
          if (n.done) return false;
        }
        if (filterTab === 'pinned' && !n.pinned) return false;
        if (
          ['payment_pending', 'urgent', 'followup', 'supplier', 'general'].includes(filterTab) &&
          n.tag !== filterTab
        ) {
          return false;
        }
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.orderRef || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [notes, filterTab, search]);

  const totalNotes = notes.length;
  const pinnedCount = notes.filter((n) => n.pinned).length;
  const pendingCount = notes.filter((n) => !n.done).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header + Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/30 text-[#FFE600] text-[10px] font-black uppercase tracking-wider mb-2">
            <StickyNote className="w-3.5 h-3.5" />
            <span>Admin Reminders &amp; Order Notes</span>
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Quick Notes &amp; Follow-Ups
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Save order reminders, pending deliveries, supplier notes, and customer follow-ups in one place.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center">
            <div className="font-display text-xl font-extrabold text-white">
              <AnimatedNumber value={totalNotes} />
            </div>
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">Total</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center">
            <div className="font-display text-xl font-extrabold text-[#FFE600]">
              <AnimatedNumber value={pendingCount} />
            </div>
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">Pending</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center">
            <div className="font-display text-xl font-extrabold text-emerald-400">
              <AnimatedNumber value={pinnedCount} />
            </div>
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">Pinned</div>
          </div>
        </div>
      </div>

      {/* Quick Add Note Form */}
      <form
        onSubmit={handleAddNote}
        className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Note Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Send Canva Pro invite to Ali"
              className="w-full px-4 py-2.5 rounded-xl bg-[#111111] border border-white/10 text-white text-xs focus:outline-none focus:border-[#FFE600]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Order ID / Customer (Optional)
            </label>
            <input
              type="text"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="e.g. #2562 or 0300..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#111111] border border-white/10 text-white text-xs focus:outline-none focus:border-[#FFE600]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Tag
            </label>
            <select
              value={tag}
              onChange={(e) => setTag(e.target.value as AdminNote['tag'])}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111111] border border-white/10 text-white text-xs focus:outline-none focus:border-[#FFE600] cursor-pointer"
            >
              <option value="payment_pending">Payment Pending</option>
              <option value="followup">Follow-up</option>
              <option value="urgent">Urgent</option>
              <option value="supplier">Supplier</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
            Details / Reminder
          </label>
          <textarea
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write anything you need to remember (pending balance, delivery time, account details, etc.)..."
            className="w-full px-4 py-2.5 rounded-xl bg-[#111111] border border-white/10 text-white text-xs focus:outline-none focus:border-[#FFE600] resize-y"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || (!title.trim() && !content.trim())}
            className="px-6 py-2.5 rounded-full bg-[#FFE600] hover:brightness-110 disabled:opacity-40 text-black text-xs font-extrabold flex items-center gap-2 shadow-[0_0_24px_-6px_rgba(255,230,0,0.6)] transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{saving ? 'Saving...' : 'Save Note'}</span>
          </button>
        </div>
      </form>

      {/* Search & Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'payment_pending', label: 'Payment Pending' },
            { id: 'pending', label: 'Pending' },
            { id: 'pinned', label: 'Pinned' },
            { id: 'urgent', label: 'Urgent' },
            { id: 'followup', label: 'Follow-up' },
            { id: 'supplier', label: 'Supplier' },
            { id: 'done', label: 'Done' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playAdminSound('tab');
                setFilterTab(tab.id as typeof filterTab);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-[#FFE600] text-black shadow-[0_0_16px_-4px_rgba(255,230,0,0.6)]'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white border border-white/[0.08]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes or order ID..."
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#111111] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FFE600]"
          />
        </div>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-zinc-500">Loading notes...</div>
      ) : filteredNotes.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white/[0.02] border border-white/[0.08] text-center space-y-2">
          <StickyNote className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-bold text-white">No notes found</p>
          <p className="text-xs text-zinc-500">Add a quick reminder above so you never miss an order follow-up.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredNotes.map((note) => {
            const cfg = TAG_CONFIG[note.tag] || TAG_CONFIG.general;
            const isEditing = editingId === note.id;

            return (
              <div
                key={note.id}
                className={`p-5 rounded-2xl bg-white/[0.03] backdrop-blur-xl border ${
                  note.pinned ? 'border-[#FFE600]/45 shadow-[0_0_24px_-12px_rgba(255,230,0,0.35)]' : cfg.border
                } flex flex-col justify-between gap-4 transition ${note.done ? 'opacity-65' : ''}`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#FFE600]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editOrderRef}
                        onChange={(e) => setEditOrderRef(e.target.value)}
                        placeholder="Order / Customer"
                        className="px-3 py-1.5 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-[#FFE600]"
                      />
                      <select
                        value={editTag}
                        onChange={(e) => setEditTag(e.target.value as AdminNote['tag'])}
                        className="px-2.5 py-1.5 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-[#FFE600]"
                      >
                        <option value="payment_pending">Payment Pending</option>
                        <option value="followup">Follow-up</option>
                        <option value="urgent">Urgent</option>
                        <option value="supplier">Supplier</option>
                        <option value="general">General</option>
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-[#FFE600]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-full bg-white/[0.06] text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(note.id)}
                        disabled={saving}
                        className="px-4 py-1.5 rounded-full bg-[#FFE600] text-black text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badge}`}>
                          <Tag className="w-2.5 h-2.5" />
                          {cfg.label}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          className={`p-1.5 rounded-full transition cursor-pointer ${
                            note.pinned ? 'bg-[#FFE600] text-black' : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                          }`}
                          title={note.pinned ? 'Unpin' : 'Pin to top'}
                        >
                          {note.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {note.orderRef && (
                        <div className="px-3 py-2 rounded-xl bg-[#FFE600]/[0.08] border border-[#FFE600]/25 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Order ID
                          </span>
                          <span className="font-sans font-extrabold tabular-nums text-xs sm:text-sm text-[#FFE600] select-all">
                            {/^\d+$/.test(note.orderRef.trim())
                              ? `#${note.orderRef.trim()}`
                              : note.orderRef.trim()}
                          </span>
                        </div>
                      )}

                      <h3
                        className={`font-display text-base font-bold text-white leading-snug ${
                          note.done ? 'line-through text-zinc-400' : ''
                        }`}
                      >
                        {note.title}
                      </h3>

                      {note.content && (
                        <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line break-words">
                          {note.content}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleDone(note)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                          note.done
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200'
                        }`}
                      >
                        {note.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        <span>{note.done ? 'Done' : 'Mark Done'}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyNote(note)}
                          className="p-1.5 rounded-full bg-white/[0.06] hover:bg-[#FFE600] text-zinc-300 hover:text-black transition cursor-pointer"
                          title="Copy note"
                        >
                          {copiedId === note.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300 hover:text-white transition cursor-pointer"
                          title="Edit note"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note)}
                          className="p-1.5 rounded-full bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition cursor-pointer"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
