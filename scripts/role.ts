import "dotenv/config";
import { db } from "../src/server/repositories/db";
import { email as emailSchema, roles } from "../src/lib/validation";

async function main() {
  const [rawEmail, rawRole] = process.argv.slice(2);
  const targetEmail = emailSchema.parse(rawEmail);
  const role = roles.parse(rawRole);
  const user = await db.user.findUnique({ where: { email: targetEmail } });
  if (!user || user.guest) {
    throw new Error("Không tìm thấy tài khoản đã đăng ký với email này.");
  }
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { role } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.auditLog.create({
      data: {
        actor: "cli",
        action: "role-change",
        target: user.id,
        diff: { email: targetEmail, role },
      },
    });
  });
  console.log(`Đã cấp quyền ${role} cho ${targetEmail} và thu hồi phiên cũ.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
