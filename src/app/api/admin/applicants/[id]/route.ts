import type { NextRequest } from "next/server";
import { admin, AdminError, getOne, readBody, refuse } from "@/lib/admin/backend";
import { columnOf, planEdit, toStored } from "@/lib/admin/fields";
import { duplicatesOf, toRecord, type Row } from "@/lib/admin/records";

type Context = { params: Promise<{ id: string }> };

export const GET = (req: NextRequest, { params }: Context) =>
  admin(req, async (ask) => {
    const { row, peers } = await getOne(ask, (await params).id);
    const record = toRecord(row);
    return { ...record, duplicates: duplicatesOf(record, peers.map(toRecord)) };
  });

export const PATCH = (req: NextRequest, { params }: Context) =>
  admin(req, async (ask) => {
    const { id } = await params;
    const { values } = await readBody(req);
    if (!values || typeof values !== "object" || Object.values(values).some((v) => typeof v !== "string")) throw refuse("bad_request");

    const { row, peers } = await getOne(ask, id);
    const { changed, next, problems } = planEdit(toRecord(row).values, values as Record<string, string>);
    const first = Object.values(problems)[0];
    if (first) throw new AdminError(422, first, problems);

    const fields = changed.map((f) => ({ label: columnOf(f), value: toStored(f, next[f.id]), sensitive: !!f.sensitive }));
    const saved = toRecord((await ask<{ row: Row }>("values", { id, fields })).row);
    return { ...saved, duplicates: duplicatesOf(saved, peers.map(toRecord)) };
  });

export const DELETE = (req: NextRequest, { params }: Context) =>
  admin(req, async (ask) => {
    await ask("delete", { id: (await params).id });
    return { ok: true };
  });
