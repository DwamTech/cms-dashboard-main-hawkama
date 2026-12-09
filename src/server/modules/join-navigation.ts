import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cache } from "react";
import { z } from "zod";
import {
  joinApplicationTypes,
  joinApplicationTypeSchema,
  type JoinApplicationType,
} from "@/features/join-applications/join-applications.contracts";

export type JoinNavigationVisibility = Partial<Record<JoinApplicationType, boolean>>;
const visibilitySchema = z.partialRecord(joinApplicationTypeSchema, z.boolean());

// A sibling of the Dashboard checkout keeps settings through releases and rollbacks.
function settingsDirectory() {
  return resolve(process.cwd(), "../.dashboard-settings/join-applications");
}

async function readSetting(name: string): Promise<string | undefined> {
  try {
    return await readFile(join(settingsDirectory(), name), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export const readJoinNavigation = cache(async (): Promise<JoinNavigationVisibility> => {
  const defaults = await readSetting("defaults.json");
  const visibility = defaults === undefined ? {} : visibilitySchema.parse(JSON.parse(defaults));
  await Promise.all(joinApplicationTypes.map(async (type) => {
    const value = await readSetting(`${type}.json`);
    if (value !== undefined) visibility[type] = z.boolean().parse(JSON.parse(value));
  }));
  return visibility;
});

export async function writeJoinNavigation(type: JoinApplicationType, visible: boolean) {
  const directory = settingsDirectory();
  await mkdir(directory, { recursive: true, mode: 0o750 });
  const target = join(directory, `${type}.json`);
  const temporary = join(directory, `.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, JSON.stringify(visible), { flag: "wx", mode: 0o600 });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}
