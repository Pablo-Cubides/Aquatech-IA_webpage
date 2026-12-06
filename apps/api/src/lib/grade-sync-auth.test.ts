import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  authenticateGradeSync,
  GRADE_SYNC_PATH,
  parseGradeSyncBatch,
} from "./grade-sync-auth";
const secret = "s".repeat(43),
  now = 1793660000000;
function signed(body: string, timestamp = String(now)) {
  return new Headers({
    "x-colega-timestamp": timestamp,
    "x-colega-signature": createHmac("sha256", secret)
      .update(`POST\n${GRADE_SYNC_PATH}\n${timestamp}\n${body}`)
      .digest("hex"),
  });
}
afterEach(() => vi.unstubAllEnvs());
describe("scoped Colega authentication", () => {
  it("accepts the exact signed body with a current timestamp", () => {
    vi.stubEnv("GRADE_SYNC_SECRET", secret);
    expect(authenticateGradeSync(signed("{}"), "{}", now)).toBe(true);
  });
  it("rejects tampering, expired requests and missing configuration", () => {
    vi.stubEnv("GRADE_SYNC_SECRET", secret);
    expect(authenticateGradeSync(signed("{}"), '{"changed":true}', now)).toBe(
      false,
    );
    expect(
      authenticateGradeSync(signed("{}", String(now - 300001)), "{}", now),
    ).toBe(false);
    vi.stubEnv("GRADE_SYNC_SECRET", "");
    expect(authenticateGradeSync(signed("{}"), "{}", now)).toBe(false);
  });
  it("rejects malformed signatures without throwing", () => {
    vi.stubEnv("GRADE_SYNC_SECRET", secret);
    expect(
      authenticateGradeSync(
        new Headers({
          "x-colega-timestamp": String(now),
          "x-colega-signature": "xyz",
        }),
        "{}",
        now,
      ),
    ).toBe(false);
  });
  it("rejects a different course even when its batch is structurally valid", () => {
    const batch = {
      kind: "colega-grade-reports",
      schemaVersion: 1,
      readyToImport: true,
      period: "2026-3",
      courseId: "other-course",
      courseTitle: "Fixture",
      group: "1",
      university: "Fixture",
      cut: 2,
      privacy: {
        version: 1,
        studentNamesExcluded: true,
        coauthorCodesExcluded: true,
      },
      source: { version: "1", sha256: "a".repeat(64) },
      students: [
        {
          studentCode: "00001234",
          courseId: "other-course",
          cuts: { "2": null, "3": null } as Record<string, number | null>,
          grades: [
            {
              activityId: "test",
              title: "Fixture",
              cut: 2,
              kind: "score",
              grade: null,
              max: 5,
              status: "pending",
              explanationStatus: "pending",
              justification: "Pendiente.",
            },
          ],
        },
      ],
    };
    expect(() => parseGradeSyncBatch(JSON.stringify(batch))).toThrow("alcance");
    batch.courseId = "ct01111-g1";
    batch.students[0].courseId = batch.courseId;
    expect(parseGradeSyncBatch(JSON.stringify(batch)).courseId).toBe(
      batch.courseId,
    );
    batch.cut = 3;
    batch.students[0].grades[0].cut = 3;
    expect(parseGradeSyncBatch(JSON.stringify(batch)).cut).toBe(3);
    batch.cut = 1;
    batch.students[0].grades[0].cut = 1;
    batch.students[0].cuts = { "1": null, "2": null, "3": null };
    expect(() => parseGradeSyncBatch(JSON.stringify(batch))).toThrow("alcance");
  });
  it("accepts the intersemester Acueductos course as cut 1 with up to 50 points", () => {
    const base = {
      kind: "colega-grade-reports",
      schemaVersion: 1,
      readyToImport: true,
      period: "2026-4",
      courseId: "acueductos-inter-2026-4",
      courseTitle: "Fixture",
      group: "Intersemestral",
      university: "Fixture",
      cut: 1,
      privacy: {
        version: 1,
        studentNamesExcluded: true,
        coauthorCodesExcluded: true,
      },
      source: { version: "1", sha256: "a".repeat(64) },
      students: [
        {
          studentCode: "00001234",
          courseId: "acueductos-inter-2026-4",
          cuts: { "1": 50 } as Record<string, number | null>,
          grades: [
            {
              activityId: "M1-PAR",
              title: "Parcial",
              cut: 1,
              kind: "score",
              grade: 15,
              max: 15,
              status: "graded",
              explanationStatus: "matched",
              justification: "Fixture.",
            },
          ],
        },
      ],
    };
    expect(parseGradeSyncBatch(JSON.stringify(base)).cut).toBe(1);
    // Otro curso, otro corte o un total mayor de 50 quedan fuera de alcance.
    expect(() =>
      parseGradeSyncBatch(
        JSON.stringify({ ...base, courseId: "ct01111-g1" }),
      ),
    ).toThrow();
    const cut2 = JSON.parse(JSON.stringify(base));
    cut2.cut = 2;
    cut2.students[0].grades[0].cut = 2;
    cut2.students[0].cuts = { "2": 30 };
    expect(() => parseGradeSyncBatch(JSON.stringify(cut2))).toThrow("alcance");
    const over = JSON.parse(JSON.stringify(base));
    over.students[0].cuts = { "1": 50.5 };
    expect(() => parseGradeSyncBatch(JSON.stringify(over))).toThrow();
    // El período anterior sigue limitado a 30 puntos por corte 1 y 2.
    const old = JSON.parse(JSON.stringify(base));
    old.period = "2026-3";
    old.courseId = "ct01111-g1";
    old.students[0].courseId = "ct01111-g1";
    old.cut = 2;
    old.students[0].grades[0].cut = 2;
    old.students[0].cuts = { "2": 50 };
    expect(() => parseGradeSyncBatch(JSON.stringify(old))).toThrow();
  });
});
