import { z } from "zod";
import { db, json, lock } from "@/server/repositories/db";
import { email, id, roles } from "@/lib/validation";
import { check, digest, permit, type Actor } from "./security";
import { addWord, commitOrRollback, rowSchema, sourceInput, stageImport } from "./imports";

const entityEnum = z.enum(["courses", "units", "lessons", "words", "exercises"]);

export async function listAdmin(user: Actor, q: Record<string, string>) {
  permit(user);
  const page = z.coerce.number().int().min(1).max(5000).default(1).parse(q.page);
  const where = { entity: q.entity ? entityEnum.parse(q.entity) : undefined };
  const [rows, total, logs, sources, batches] = await Promise.all([
    db.revision.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 12,
      skip: (page - 1) * 12,
    }),
    db.revision.count({ where }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
    db.contentSource.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.importBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { source: true, _count: { select: { errors: true } } },
    }),
  ]);
  return { rows, total, logs, sources, batches, page };
}

export async function admin(
  actor: Actor,
  method: string,
  segments: string[],
  body: unknown,
  q: Record<string, string>,
) {
  permit(actor);
  const [section, itemId, action] = segments;

  if (section === "imports") {
    if (method === "GET") {
      return db.importBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { source: true, errors: true },
      });
    }
    if (itemId === "dry-run" && method === "POST") {
      return stageImport(actor, body);
    }
    if (itemId && action === "commit" && method === "POST") {
      return commitOrRollback(actor, itemId, false);
    }
    if (itemId && action === "rollback" && method === "POST") {
      return commitOrRollback(actor, itemId, true);
    }
  }

  if (section === "sources" && method === "POST") {
    permit(actor, ["ADMIN"]);
    const input = sourceInput.parse(body);
    const checksum = digest(JSON.stringify(input));
    return db.contentSource.upsert({
      where: { checksum },
      create: { ...input, checksum },
      update: {},
    });
  }

  if (section === "roles" && method === "PATCH") {
    permit(actor, ["ADMIN"]);
    const input = z.object({ email, role: roles }).parse(body);
    return db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { email: input.email } });
      check(target && !target.guest, 404, "Không tìm thấy tài khoản.");
      check(target.id !== actor.id, 400, "Không tự thay đổi quyền của chính mình.");
      await tx.user.update({
        where: { id: target.id },
        data: { role: input.role },
      });
      await tx.session.deleteMany({ where: { userId: target.id } });
      await tx.auditLog.create({
        data: {
          actor: actor.id,
          action: "role-change",
          target: target.id,
          diff: { role: input.role },
        },
      });
      return { email: target.email, role: input.role };
    });
  }

  // Editorial revisions for entities
  const entity = entityEnum.parse(section);
  if (method === "GET" && !itemId) {
    return listAdmin(actor, { ...q, entity });
  }
  if (method === "POST" && !itemId) {
    permit(actor, ["ADMIN", "EDITOR"]);
    const input = z
      .object({
        target: id.nullable().optional(),
        data: z.record(z.string(), z.unknown()),
      })
      .parse(body);
    const rev = await db.revision.create({
      data: {
        entity,
        target: input.target ?? null,
        data: json(input.data),
        author: actor.id,
        status: "DRAFT",
      },
    });
    return rev;
  }

  if (itemId && method === "PATCH") {
    permit(actor, ["ADMIN", "EDITOR"]);
    const input = z
      .object({
        expectedVersion: z.int().positive(),
        data: z.record(z.string(), z.unknown()),
      })
      .parse(body);
    return db.$transaction(async (tx) => {
      await lock(tx, "rev:" + itemId);
      const rev = await tx.revision.findUnique({ where: { id: itemId } });
      check(rev && rev.entity === entity, 404, "Không tìm thấy bản nháp.");
      check(rev.version === input.expectedVersion, 409, "Bản nháp đã thay đổi.");
      check(rev.status === "DRAFT", 409, "Chỉ sửa được bản nháp.");
      return tx.revision.update({
        where: { id: itemId },
        data: { data: json(input.data), version: { increment: 1 } },
      });
    });
  }

  if (itemId && action && method === "POST") {
    const { expectedVersion } = z
      .object({ expectedVersion: z.int().positive() })
      .parse(body);
    return db.$transaction(async (tx) => {
      await lock(tx, "rev:" + itemId);
      const rev = await tx.revision.findUnique({ where: { id: itemId } });
      check(rev && rev.entity === entity, 404, "Không tìm thấy bản ghi.");
      check(rev.version === expectedVersion, 409, "Phiên bản không khớp.");

      if (action === "review") {
        permit(actor, ["ADMIN", "EDITOR"]);
        check(rev.status === "DRAFT", 409);
        return tx.revision.update({
          where: { id: itemId },
          data: { status: "PENDING", version: { increment: 1 } },
        });
      }
      if (action === "approve" || action === "reject") {
        permit(actor, ["ADMIN", "REVIEWER"]);
        check(rev.status === "PENDING", 409);
        check(rev.author !== actor.id, 403, "Người duyệt phải khác người soạn.");
        return tx.revision.update({
          where: { id: itemId },
          data: {
            status: action === "approve" ? "APPROVED" : "DRAFT",
            reviewer: actor.id,
            version: { increment: 1 },
          },
        });
      }
      if (action === "publish") {
        permit(actor, ["ADMIN"]);
        check(rev.status === "APPROVED", 409, "Cần duyệt trước khi xuất bản.");
        if (entity === "words") {
          const parsed = rowSchema.extend({ sourceId: id }).parse(rev.data);
          await addWord(tx, parsed, parsed.sourceId, undefined, "PUBLISHED");
        }
        await tx.auditLog.create({
          data: { actor: actor.id, action: "publish", target: rev.id, diff: { entity } },
        });
        return tx.revision.update({
          where: { id: itemId },
          data: { status: "PUBLISHED", version: { increment: 1 } },
        });
      }
      if (action === "archive") {
        permit(actor, ["ADMIN"]);
        return tx.revision.update({
          where: { id: itemId },
          data: { status: "ARCHIVED", version: { increment: 1 } },
        });
      }
      check(false, 404, "Thao tác không hỗ trợ.");
    });
  }

  check(false, 404, "Không tìm thấy đường dẫn quản trị.");
}
