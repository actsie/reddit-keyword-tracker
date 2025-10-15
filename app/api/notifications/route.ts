import { NextRequest, NextResponse } from 'next/server';
import { notificationStore } from '@/lib/delivery-store';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const unreadOnly = searchParams.get('unread') === 'true';

    const notifications = unreadOnly
      ? await notificationStore.getUnread()
      : await notificationStore.getAll();

    const unreadCount = await notificationStore.getUnreadCount();

    return NextResponse.json({
      notifications,
      unreadCount,
      count: notifications.length,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, notificationId } = body;

    if (action === 'mark-read' && notificationId) {
      const success = await notificationStore.markAsRead(notificationId);
      if (!success) {
        return NextResponse.json(
          { error: 'Notification not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({ message: 'Marked as read' });
    }

    if (action === 'mark-all-read') {
      await notificationStore.markAllAsRead();
      return NextResponse.json({ message: 'All notifications marked as read' });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Notification action error:', error);
    return NextResponse.json(
      { error: 'Failed to perform action' },
      { status: 500 }
    );
  }
}
