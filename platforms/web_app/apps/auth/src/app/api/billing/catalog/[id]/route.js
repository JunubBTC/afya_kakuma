import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const categories = ['Medicine', 'Laboratory'];

function parsePrice(value) {
  if (value === null || value === '') return null;
  
  // Convert to string and clean it
  const stringValue = String(value).trim();
  if (stringValue === '') return null;
  
  const price = Number(stringValue);
  
  // Check if it's a valid number
  if (!Number.isFinite(price) || price < 0 || price > 100000000) {
    return undefined;
  }
  
  // Check decimal places (allow integers and up to 2 decimal places)
  const decimalPart = stringValue.split('.')[1];
  if (decimalPart && decimalPart.length > 2) {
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
    || (body.unitPrice === undefined && body.isActive === undefined && body.itemName === undefined && body.category === undefined)
    || (body.isActive !== undefined && typeof body.isActive !== 'boolean')
    || (body.category !== undefined && !categories.includes(body.category))
    || (body.itemName !== undefined && (typeof body.itemName !== 'string' || !body.itemName.trim() || body.itemName.trim().length > 160))) {
    return NextResponse.json({ error: 'Provide a valid catalogue name, category, price, or active status' }, { status: 400 });
  }

  const data = {};
  if (body.itemName !== undefined) data.itemName = body.itemName.trim();
  if (body.category !== undefined) data.category = body.category;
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
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'An item with that name already exists in this category' }, { status: 409 });
    }
    console.error('Billing catalogue item update failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to update billing catalogue item' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (staff.role !== 'Admin') {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  try {
    await prisma.billingCatalogItem.delete({ where: { id: params.id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Billing catalogue item not found' }, { status: 404 });
    }
    console.error('Billing catalogue item deletion failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to delete billing catalogue item' }, { status: 500 });
  }
}
