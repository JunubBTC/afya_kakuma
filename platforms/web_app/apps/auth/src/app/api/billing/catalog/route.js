import { NextResponse } from 'next/server';
import { getActiveStaff } from '../../../../../lib/staffSession.js';
import { prisma } from 'afya-kakuma-db';

const catalogRoles = ['Admin', 'Clinician', 'Pharmacist', 'LabTechnician'];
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

export async function GET() {
  const staff = await getActiveStaff();
  if (!staff) {
    return NextResponse.json({ error: 'Active staff access required' }, { status: 401 });
  }
  if (!catalogRoles.includes(staff.role)) {
    return NextResponse.json({ error: 'Billing catalogue access required' }, { status: 403 });
  }

  try {
    const items = await prisma.billingCatalogItem.findMany({
      orderBy: [{ category: 'asc' }, { itemName: 'asc' }],
    });
    return NextResponse.json({ items });
  } catch (error) {
    console.error('Billing catalogue lookup failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to load billing catalogue' }, { status: 500 });
  }
}

export async function POST(request) {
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

  const category = body && typeof body.category === 'string' ? body.category : '';
  const itemName = body && typeof body.itemName === 'string' ? body.itemName.trim() : '';
  const unitPrice = parsePrice(body?.unitPrice);
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || !categories.includes(category) || !itemName || itemName.length > 160 || unitPrice === undefined) {
    return NextResponse.json({ error: 'Provide a valid category, item name, and optional price' }, { status: 400 });
  }

  try {
    const item = await prisma.billingCatalogItem.create({
      data: { category, itemName, unitPrice },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'An item with that name already exists in this category' }, { status: 409 });
    }
    console.error('Billing catalogue item creation failed:', error?.code || error?.name || 'unknown');
    return NextResponse.json({ error: 'Unable to create billing catalogue item' }, { status: 500 });
  }
}
