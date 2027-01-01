import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, articles } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const articleRoutes = new Elysia({ prefix: "/api/articles" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    const list = await db.query.articles.findMany({
      orderBy: [desc(articles.createdAt)],
    });
    return { success: true, data: list };
  })
  .get("/:slug", async ({ params, set }) => {
    const item = await db.query.articles.findFirst({
      where: eq(articles.slug, params.slug),
    });
    if (!item) {
      set.status = 404;
      return { success: false, message: "Artikel tidak ditemukan" };
    }
    return { success: true, data: item };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const baseSlug = body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
      const created = await db.insert(articles).values({
        title: body.title,
        slug,
        summary: body.summary,
        content: body.content,
        coverImageUrl: body.coverImageUrl || "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80",
        category: body.category || "BERITA",
        authorName: body.authorName || "Sekretariat AAFI",
        isPublished: body.isPublished ?? true,
      }).returning();
      set.status = 201;
      return { success: true, message: "Berita berhasil diterbitkan", data: created[0] };
    },
    {
      body: t.Object({
        title: t.String(),
        summary: t.String(),
        content: t.String(),
        coverImageUrl: t.Optional(t.String()),
        category: t.Optional(t.Union([t.Literal("BERITA"), t.Literal("PENGUMUMAN"), t.Literal("GALERI"), t.Literal("EDUKASI")])),
        authorName: t.Optional(t.String()),
        isPublished: t.Optional(t.Boolean()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const updated = await db
        .update(articles)
        .set(body)
        .where(eq(articles.id, params.id))
        .returning();
      return { success: true, data: updated[0] };
    },
    {
      body: t.Object({
        title: t.Optional(t.String()),
        summary: t.Optional(t.String()),
        content: t.Optional(t.String()),
        coverImageUrl: t.Optional(t.String()),
        category: t.Optional(t.Union([t.Literal("BERITA"), t.Literal("PENGUMUMAN"), t.Literal("GALERI"), t.Literal("EDUKASI")])),
        authorName: t.Optional(t.String()),
        isPublished: t.Optional(t.Boolean()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    await db.delete(articles).where(eq(articles.id, params.id));
    return { success: true, message: "Berita berhasil dihapus" };
  });
