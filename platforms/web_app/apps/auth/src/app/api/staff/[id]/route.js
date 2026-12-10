import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { auth } from '../../../../../lib/auth.js';
import { roleDepartments } from '../../../../../lib/staffRoles.js';
import { prisma } from 'afya-kakuma-db';

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== 'Admin' || !session.user.id) return null;

  const administrator = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true },
  });
  if (administrator?.role !== 'Admin' || administrator.status !== 'Active') return null;
  return administrator;
}

export async function PATCH(request, { params }) {
  const administrator = await requireAdmin();
  if (!administrator) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  const editableFields = ['name', 'email', 'role', 'department', 'status', 'password'];
  if (!editableFields.some(has)) {
    return NextResponse.json({ error: 'Provide at least one account field to update' }, { status: 400 });
  }

  const staff = await prisma.user.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, email: true, role: true, department: true, status: true },
  });
  if (!staff) return NextResponse.json({ error: 'Staff account not found' }, { status: 404 });

  const nextRole = has('role') ? body.role : staff.role;
  const nextDepartment = has('department')
    ? body.department
    : has('role') && nextRole !== staff.role
      ? roleDepartments[nextRole]?.[0]
      : staff.department;
  const nextStatus = has('status') ? body.status : staff.status;

  if (has('name') && (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 120)) {
    return NextResponse.json({ error: 'Name must be between 1 and 120 characters' }, { status: 400 });
  }
  if (has('email') && (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()))) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }
  if (has('role') && (typeof nextRole !== 'string' || !roleDepartments[nextRole])) {
    return NextResponse.json({ error: 'Choose a valid staff role' }, { status: 400 });
  }
  if ((has('role') || has('department'))
    && (!roleDepartments[nextRole]?.includes(nextDepartment) && !roleDepartments[nextRole]?.includes('all'))) {
    return NextResponse.json({ error: 'That role cannot be assigned to the selected department' }, { status: 400 });
  }
  if (has('status') && nextStatus !== 'Active' && nextStatus !== 'Inactive') {
    return NextResponse.json({ error: 'Choose Active or Inactive status' }, { status: 400 });
  }
  if (has('password') && (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128)) {
    return NextResponse.json({ error: 'Password must be between 12 and 128 characters' }, { status: 400 });
  }
  if (params.id === administrator.id && nextStatus === 'Inactive') {
    return NextResponse.json({ error: 'You cannot deactivate your own account' }, { status: 400 });
  }
  if (params.id === administrator.id && nextRole !== staff.role) {
    return NextResponse.json({ error: 'You cannot change your own role' }, { status: 400 });
  }

  const data = {};
  if (has('name')) data.name = body.name.trim();
  if (has('email')) data.email = body.email.trim().toLowerCase();
  if (has('role') || has('department')) {
    data.role = nextRole;
    data.department = nextDepartment;
  }
  if (has('status')) {
    data.status = nextStatus;
    data.failedLoginAttempts = 0;
    data.deactivationReason = nextStatus === 'Active' ? null : 'ADMIN';
  }
  if (staff.role === 'Admin' && staff.status === 'Active' && (nextRole !== 'Admin' || nextStatus !== 'Active')) {
    const otherActiveAdministrators = await prisma.user.count({
      where: { role: 'Admin', status: 'Active', NOT: { id: staff.id } },
    });
    if (otherActiveAdministrators === 0) {
      return NextResponse.json({ error: 'The last active administrator cannot be deactivated or demoted' }, { status: 409 });
    }
  }

  try {
    if (has('password')) {
      data.password = await hash(body.password, 12);
      data.failedLoginAttempts = 0;
    }
    const user = await prisma.user.update({
      where: { id: staff.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        status: true,
        deactivationReason: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ user });
  } catch (error) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'An account with that email already exists' }, { status: 409 });
    }
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Staff account not found' }, { status: 404 });
    }
    console.error('Staff account status update failed:', error);
    return NextResponse.json({ error: 'Unable to update staff account' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const administrator = await requireAdmin();
  if (!administrator) {
    return NextResponse.json({ error: 'Administrator access required' }, { status: 403 });
  }
  if (params.id === administrator.id) {
    return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
  }

  const staff = await prisma.user.findUnique({
    where: { id: params.id },
    select: { id: true, role: true, status: true },
  });
  if (!staff) return NextResponse.json({ error: 'Staff account not found' }, { status: 404 });

  if (staff.role === 'Admin' && staff.status === 'Active') {
    const otherActiveAdministrators = await prisma.user.count({
      where: { role: 'Admin', status: 'Active', NOT: { id: staff.id } },
    });
    if (otherActiveAdministrators === 0) {
      return NextResponse.json({ error: 'The last active administrator cannot be deleted' }, { status: 409 });
    }
  }

  try {
    await prisma.user.delete({ where: { id: staff.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Staff account not found' }, { status: 404 });
    }
    if (error?.code === 'P2003' || error?.code === 'P2014') {
      return NextResponse.json({
        error: 'This account is linked to clinical records and cannot be deleted. Deactivate it instead.',
      }, { status: 409 });
    }
    console.error('Staff account deletion failed:', error);
    return NextResponse.json({ error: 'Unable to delete staff account' }, { status: 500 });
  }
}
