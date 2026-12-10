import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

function parsePrice(value) {
  if (value === null || value === '') return null;
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0 || price > 100000000 || !/^\d+(\.\d{1,2})?$/.test(String(value))) {
    return undefined;
  }
  return price.toFixed(2);
}

export async function PATCH(request, { params }) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)
    || (body.unitPrice === undefined && body.isActive === undefined)
    || (body.isActive !== undefined && typeof body.isActive !== 'boolean')) {
    return NextResponse.json({ error: 'Provide a valid price or active status' }, { status: 400 });
  }

  const data = {};
  if (body.unitPrice !== undefined) {
    const unitPrice = parsePrice(body.unitPrice);
    if (unitPrice === undefined) {
      return NextResponse.json({ error: 'Price must be a non-negative amount with at most two decimal places' }, { status: 400 });
    }
    data.unitPrice = unitPrice;
  }
  if (body.isActive !== undefined) data.isActive = body.isActive;

  try {
    const item = await prisma.billingCatalogItem.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ item });
  } catch (error) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Billing catalogue item not found' }, { status: 404 });
    }
    console.error('Billing catalogue item update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to update billing catalogue item' }, { status: 500 });
  }
}
