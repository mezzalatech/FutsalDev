import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, venues } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const venueRoutes = new Elysia({ prefix: "/api/venues" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.query.venues.findMany({
        orderBy: [desc(venues.createdAt)],
      });

      const parsed = list.map(v => {
        let pitches = typeof v.pitches === "string" ? JSON.parse(v.pitches || "[]") : (v.pitches || []);
        let pitchNames = typeof v.pitchNames === "string" ? JSON.parse(v.pitchNames || "[]") : (v.pitchNames || []);

        if ((!pitches || pitches.length === 0) && pitchNames.length > 0) {
          pitches = pitchNames.map((pName: string, idx: number) => ({
            id: `pitch-${idx + 1}`,
            name: pName,
            length: Number(v.length) || 40,
            width: Number(v.width) || 20,
            surfaceType: v.surfaceType || "Interlocking Polypropylene",
            isIndoor: true,
            status: "AVAILABLE",
          }));
        }

        return {
          ...v,
          latitude: Number(v.latitude) || 0,
          longitude: Number(v.longitude) || 0,
          length: Number(v.length) || 40,
          width: Number(v.width) || 20,
          numberOfCourts: pitches.length > 0 ? pitches.length : (Number(v.numberOfCourts) || 1),
          pitchNames: pitchNames.length > 0 ? pitchNames : pitches.map((p: any) => p.name),
          pitches,
          facilities: typeof v.facilities === "string" ? JSON.parse(v.facilities || "[]") : (v.facilities || []),
        };
      });

      return { success: true, data: parsed };
    } catch (err: any) {
      return { success: false, message: err.message, data: [] };
    }
  })
  .get("/:id", async ({ params, set }) => {
    try {
      const item = await db.query.venues.findFirst({
        where: eq(venues.id, params.id),
      });
      if (!item) {
        set.status = 404;
        return { success: false, message: "Venue / Lapangan tidak ditemukan" };
      }

      let pitches = typeof item.pitches === "string" ? JSON.parse(item.pitches || "[]") : (item.pitches || []);
      let pitchNames = typeof item.pitchNames === "string" ? JSON.parse(item.pitchNames || "[]") : (item.pitchNames || []);

      if ((!pitches || pitches.length === 0) && pitchNames.length > 0) {
        pitches = pitchNames.map((pName: string, idx: number) => ({
          id: `pitch-${idx + 1}`,
          name: pName,
          length: Number(item.length) || 40,
          width: Number(item.width) || 20,
          surfaceType: item.surfaceType || "Interlocking Polypropylene",
          isIndoor: true,
          status: "AVAILABLE",
        }));
      }

      return {
        success: true,
        data: {
          ...item,
          latitude: Number(item.latitude) || 0,
          longitude: Number(item.longitude) || 0,
          length: Number(item.length) || 40,
          width: Number(item.width) || 20,
          numberOfCourts: pitches.length > 0 ? pitches.length : (Number(item.numberOfCourts) || 1),
          pitchNames: pitchNames.length > 0 ? pitchNames : pitches.map((p: any) => p.name),
          pitches,
          facilities: typeof item.facilities === "string" ? JSON.parse(item.facilities || "[]") : (item.facilities || []),
        },
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const insertId = body.id || crypto.randomUUID();
        const incomingPitches = Array.isArray(body.pitches) ? body.pitches : [];
        const derivedPitchNames = incomingPitches.length > 0 
          ? incomingPitches.map((p: any) => p.name || "Lapangan")
          : (body.pitchNames || ["Lapangan 1"]);
        const count = incomingPitches.length > 0 ? incomingPitches.length : (Number(body.numberOfCourts) || 1);

        const primaryLength = incomingPitches[0]?.length || Number(body.length) || 40;
        const primaryWidth = incomingPitches[0]?.width || Number(body.width) || 20;
        const primarySurface = incomingPitches[0]?.surfaceType || body.surfaceType?.trim() || "Interlocking Polypropylene";

        const created = await db
          .insert(venues)
          .values({
            id: insertId,
            name: body.name.trim(),
            city: body.city.trim(),
            province: body.province.trim(),
            address: body.address.trim(),
            latitude: String(body.latitude ?? 0),
            longitude: String(body.longitude ?? 0),
            length: primaryLength,
            width: primaryWidth,
            surfaceType: primarySurface,
            numberOfCourts: count,
            pitchNames: JSON.stringify(derivedPitchNames),
            pitches: JSON.stringify(incomingPitches),
            facilities: JSON.stringify(body.facilities || []),
            photoUrl: body.photoUrl?.trim() || null,
            contactPerson: body.contactPerson?.trim() || null,
            phone: body.phone?.trim() || null,
            googleMapsUrl: body.googleMapsUrl?.trim() || (body.latitude && body.longitude ? `https://maps.google.com/?q=${body.latitude},${body.longitude}` : null),
            status: (body.status as any) || "AKTIF",
          })
          .returning();

        return {
          success: true,
          message: "Venue dan daftar lapangan berhasil ditambahkan",
          data: {
            ...created[0],
            pitchNames: derivedPitchNames,
            pitches: incomingPitches,
          },
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal menambahkan venue" };
      }
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        name: t.String(),
        city: t.String(),
        province: t.String(),
        address: t.String(),
        latitude: t.Optional(t.Union([t.Number(), t.String()])),
        longitude: t.Optional(t.Union([t.Number(), t.String()])),
        length: t.Optional(t.Number()),
        width: t.Optional(t.Number()),
        surfaceType: t.Optional(t.String()),
        numberOfCourts: t.Optional(t.Number()),
        pitchNames: t.Optional(t.Array(t.String())),
        pitches: t.Optional(t.Array(t.Any())),
        facilities: t.Optional(t.Array(t.String())),
        photoUrl: t.Optional(t.Union([t.String(), t.Null()])),
        contactPerson: t.Optional(t.Union([t.String(), t.Null()])),
        phone: t.Optional(t.Union([t.String(), t.Null()])),
        googleMapsUrl: t.Optional(t.Union([t.String(), t.Null()])),
        status: t.Optional(t.String()),
      }),
    }
  )
  .put(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const existing = await db.query.venues.findFirst({
          where: eq(venues.id, params.id),
        });

        if (!existing) {
          set.status = 404;
          return { success: false, message: "Venue tidak ditemukan" };
        }

        const updateData: Record<string, any> = {};
        if (body.name !== undefined) updateData.name = body.name.trim();
        if (body.city !== undefined) updateData.city = body.city.trim();
        if (body.province !== undefined) updateData.province = body.province.trim();
        if (body.address !== undefined) updateData.address = body.address.trim();
        if (body.latitude !== undefined) updateData.latitude = String(body.latitude);
        if (body.longitude !== undefined) updateData.longitude = String(body.longitude);
        if (body.length !== undefined) updateData.length = Number(body.length);
        if (body.width !== undefined) updateData.width = Number(body.width);
        if (body.surfaceType !== undefined) updateData.surfaceType = body.surfaceType.trim();
        if (body.facilities !== undefined) updateData.facilities = JSON.stringify(body.facilities);
        if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl;
        if (body.contactPerson !== undefined) updateData.contactPerson = body.contactPerson;
        if (body.phone !== undefined) updateData.phone = body.phone;
        if (body.googleMapsUrl !== undefined) updateData.googleMapsUrl = body.googleMapsUrl;
        if (body.status !== undefined) updateData.status = body.status;

        if (body.pitches !== undefined) {
          const pitchesList = Array.isArray(body.pitches) ? body.pitches : [];
          updateData.pitches = JSON.stringify(pitchesList);
          if (pitchesList.length > 0) {
            updateData.numberOfCourts = pitchesList.length;
            updateData.pitchNames = JSON.stringify(pitchesList.map((p: any) => p.name || "Lapangan"));
            if (pitchesList[0]?.length) updateData.length = Number(pitchesList[0].length);
            if (pitchesList[0]?.width) updateData.width = Number(pitchesList[0].width);
            if (pitchesList[0]?.surfaceType) updateData.surfaceType = pitchesList[0].surfaceType;
          }
        } else if (body.pitchNames !== undefined) {
          updateData.pitchNames = JSON.stringify(body.pitchNames);
          if (body.numberOfCourts !== undefined) updateData.numberOfCourts = Number(body.numberOfCourts);
        }

        const updated = await db
          .update(venues)
          .set(updateData)
          .where(eq(venues.id, params.id))
          .returning();

        return {
          success: true,
          message: "Data venue & spesifikasi lapangan berhasil diperbarui",
          data: updated[0],
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal memperbarui venue" };
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        city: t.Optional(t.String()),
        province: t.Optional(t.String()),
        address: t.Optional(t.String()),
        latitude: t.Optional(t.Union([t.Number(), t.String()])),
        longitude: t.Optional(t.Union([t.Number(), t.String()])),
        length: t.Optional(t.Number()),
        width: t.Optional(t.Number()),
        surfaceType: t.Optional(t.String()),
        numberOfCourts: t.Optional(t.Number()),
        pitchNames: t.Optional(t.Array(t.String())),
        pitches: t.Optional(t.Array(t.Any())),
        facilities: t.Optional(t.Array(t.String())),
        photoUrl: t.Optional(t.Union([t.String(), t.Null()])),
        contactPerson: t.Optional(t.Union([t.String(), t.Null()])),
        phone: t.Optional(t.Union([t.String(), t.Null()])),
        googleMapsUrl: t.Optional(t.Union([t.String(), t.Null()])),
        status: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      const item = await db.query.venues.findFirst({
        where: eq(venues.id, params.id),
      });

      if (!item) {
        set.status = 404;
        return { success: false, message: "Venue tidak ditemukan" };
      }

      await db.delete(venues).where(eq(venues.id, params.id));

      return {
        success: true,
        message: `Venue ${item.name} berhasil dihapus dari database`,
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message || "Gagal menghapus venue" };
    }
  });
