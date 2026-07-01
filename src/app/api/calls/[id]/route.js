import { NextResponse } from 'next/server';
import { getCallById, deleteCall } from '@/lib/db';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const call = await getCallById(id);
    if (!call) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }
    return NextResponse.json(call);
  } catch (error) {
    console.error(`API Error in /api/calls/${params?.id}:`, error);
    return NextResponse.json({ error: 'Failed to fetch call details' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const success = await deleteCall(id);
    if (!success) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Call deleted successfully' });
  } catch (error) {
    console.error(`API Error in DELETE /api/calls/${params?.id}:`, error);
    return NextResponse.json({ error: 'Failed to delete call' }, { status: 500 });
  }
}
