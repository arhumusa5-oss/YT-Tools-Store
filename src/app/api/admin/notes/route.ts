import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminRequest } from '@/lib/auth';
import { AdminNote } from '@/lib/types';

export async function GET(request: Request) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const settings = await db.getSettings();
    const notes: AdminNote[] = Array.isArray(settings.adminNotes) ? settings.adminNotes : [];
    return NextResponse.json({ success: true, notes });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title && !content) {
      return NextResponse.json(
        { success: false, error: 'Note title or content is required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const newNote: AdminNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title || 'Quick Note',
      content,
      orderRef: body.orderRef ? String(body.orderRef).trim() : undefined,
      tag: ['payment_pending', 'urgent', 'followup', 'supplier', 'general'].includes(body.tag)
        ? body.tag
        : 'general',
      pinned: Boolean(body.pinned),
      done: false,
      createdAt: now,
      updatedAt: now,
    };

    const settings = await db.getSettings();
    const existing: AdminNote[] = Array.isArray(settings.adminNotes) ? settings.adminNotes : [];
    const updated = [newNote, ...existing];
    await db.updateSettings({ adminNotes: updated });

    return NextResponse.json({ success: true, note: newNote, notes: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const id = String(body.id || '');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Note ID is required.' }, { status: 400 });
    }

    const settings = await db.getSettings();
    const existing: AdminNote[] = Array.isArray(settings.adminNotes) ? settings.adminNotes : [];
    const updated = existing.map((n) =>
      n.id === id
        ? {
            ...n,
            ...(body.title !== undefined ? { title: String(body.title).trim() || 'Quick Note' } : {}),
            ...(body.content !== undefined ? { content: String(body.content).trim() } : {}),
            ...(body.orderRef !== undefined ? { orderRef: String(body.orderRef).trim() || undefined } : {}),
            ...(body.tag !== undefined ? { tag: body.tag } : {}),
            ...(body.pinned !== undefined ? { pinned: Boolean(body.pinned) } : {}),
            ...(body.done !== undefined ? { done: Boolean(body.done) } : {}),
            updatedAt: new Date().toISOString(),
          }
        : n
    );

    await db.updateSettings({ adminNotes: updated });
    return NextResponse.json({ success: true, notes: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const isAdmin = await verifyAdminRequest(request);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Note ID is required.' }, { status: 400 });
    }

    const settings = await db.getSettings();
    const existing: AdminNote[] = Array.isArray(settings.adminNotes) ? settings.adminNotes : [];
    const updated = existing.filter((n) => n.id !== id);
    await db.updateSettings({ adminNotes: updated });

    return NextResponse.json({ success: true, notes: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
