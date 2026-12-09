import { describe, expect, it } from "vitest";

import {
  businessSettingsSchema,
  normalizeSettingsTab,
  phoneSettingsSchema,
  siteStatusSchema,
  socialSettingsSchema,
  supportSettingUpdateSchema,
  supportSettingsSchema,
} from "./settings.contracts";

describe("settings contracts", () => {
  it("passes contact values through for backend field-aware cleaning", () => {
    // The backend understands handles, local phone formats and Arabic digits;
    // the dashboard only trims, bounds length and turns blanks into null.
    expect(
      socialSettingsSchema.parse({
        youtube: "  ",
        twitter: null,
        facebook: "@binqasim",
        snapchat: null,
        instagram: null,
        tiktok: null,
        linkedin: null,
        telegram: null,
        threads: null,
        whatsapp_channel: null,
      }),
    ).toMatchObject({ youtube: null, facebook: "@binqasim" });
    expect(
      socialSettingsSchema.safeParse({ youtube: "x".repeat(501) }).success,
    ).toBe(false);
    expect(
      phoneSettingsSchema.parse({
        support_phone: "٠٥٠ ١٢٣ ٤٥٦٧",
        management_phone: null,
        backup_phone: "",
      }),
    ).toEqual({
      support_phone: "٠٥٠ ١٢٣ ٤٥٦٧",
      management_phone: null,
      backup_phone: null,
    });
    expect(
      businessSettingsSchema.safeParse({
        address: "الرياض",
        map_url: null,
        commercial_register: "",
        email: "info@example.com",
        unknown: "x",
      }).success,
    ).toBe(false);
  });

  it("preserves boolean support setting types and status values", () => {
    expect(
      supportSettingsSchema.parse({
        site_status: "open",
        individual_support_enabled: true,
        institutional_support_enabled: false,
        module_articles_enabled: true,
        module_audios_enabled: true,
        module_listening_enabled: true,
        module_hadith_cards_enabled: true,
        module_visuals_enabled: true,
        module_scientific_videos_enabled: true,
        module_galleries_enabled: true,
        module_library_enabled: true,
        module_dissertations_enabled: true,
        module_scientific_fatwas_enabled: true,
        module_links_enabled: true,
      }).institutional_support_enabled,
    ).toBe(false);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "module_listening_enabled",
        value: false,
      }).success,
    ).toBe(true);
    expect(
      supportSettingsSchema.parse({
        site_status: "open",
        individual_support_enabled: true,
        institutional_support_enabled: true,
        module_articles_enabled: true,
        module_audios_enabled: true,
        module_visuals_enabled: true,
        module_scientific_videos_enabled: true,
        module_galleries_enabled: true,
        module_library_enabled: true,
        module_links_enabled: true,
      }).module_listening_enabled,
    ).toBe(true);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "module_hadith_cards_enabled",
        value: false,
      }).success,
    ).toBe(true);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "module_scientific_videos_enabled",
        value: false,
      }).success,
    ).toBe(true);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "module_dissertations_enabled",
        value: false,
      }).success,
    ).toBe(true);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "module_scientific_fatwas_enabled",
        value: false,
      }).success,
    ).toBe(true);
    expect(
      supportSettingUpdateSchema.safeParse({
        key: "smtp_password",
        value: true,
      }).success,
    ).toBe(false);
    expect(siteStatusSchema.safeParse({ status: "maintenance" }).success).toBe(
      false,
    );
  });

  it("normalizes sensitive tab queries for non-admin actors", () => {
    expect(normalizeSettingsTab("status", false)).toBe("contact");
    expect(normalizeSettingsTab("status", true)).toBe("status");
    // Removed tabs fall back to contact.
    expect(normalizeSettingsTab("support", true)).toBe("contact");
    expect(normalizeSettingsTab("content", true)).toBe("contact");
    // Modules are for the developer account only.
    expect(normalizeSettingsTab("modules", true)).toBe("contact");
    expect(normalizeSettingsTab("modules", true, true)).toBe("modules");
    expect(normalizeSettingsTab("../support", true)).toBe("contact");
  });
});

describe("webmail link", () => {
  it("is optional and sent as typed", () => {
    expect(
      businessSettingsSchema.parse({
        address: null,
        map_url: null,
        commercial_register: null,
        email: null,
      }),
    ).not.toHaveProperty("mail_url");
    expect(
      businessSettingsSchema.parse({
        address: null,
        map_url: null,
        mail_url: " mail.example.com ",
        commercial_register: null,
        email: null,
      }).mail_url,
    ).toBe("mail.example.com");
  });
});
