import { describe, expect, it } from "vitest";

import { checkField, contactFields, sanitize } from "./contact-fields";

const field = (key: string) => contactFields.find((item) => item.key === key)!;
const check = (key: string, value: string) => checkField(field(key), value);

describe("contact field checks", () => {
  it("drops invisible direction marks that come with copy and paste", () => {
    expect(sanitize("0138337589‬")).toBe("0138337589");
    expect(sanitize("‏⁧٠٥٠١٢٣٤٥٦٧⁩﻿")).toBe("0501234567");
    expect(check("management_phone", "0138337589‬")).toEqual({
      state: "valid",
      stored: "+966138337589",
      note: "هاتف أرضي · المنطقة الشرقية · +966 13 833 7589",
    });
  });

  it("understands Saudi phone formats like the backend", () => {
    expect(check("support_phone", "050 123 4567")).toMatchObject({
      state: "valid",
      stored: "+966501234567",
    });
    expect(check("support_phone", "00966501234567")).toMatchObject({
      stored: "+966501234567",
    });
    expect(check("support_phone", "+966 0501234567")).toMatchObject({
      stored: "+966501234567",
    });
    expect(check("support_phone", "920012345")).toMatchObject({
      stored: "920012345",
      note: "رقم موحد",
    });
    expect(check("support_phone", "8001234567")).toMatchObject({
      stored: "8001234567",
      note: "رقم مجاني",
    });
    expect(check("management_phone", "+44 20 7946 0958")).toMatchObject({
      stored: "+442079460958",
      note: "رقم دولي",
    });
  });

  it("explains what is wrong with a phone", () => {
    expect(check("support_phone", "050123456")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("ناقص رقمًا واحدًا"),
    });
    expect(check("support_phone", "05012345")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("ناقص رقمين"),
    });
    expect(check("support_phone", "05x1234567")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("«x»"),
    });
    expect(check("backup_phone", "0138337589")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("رقم أرضي"),
    });
    expect(check("backup_phone", "920012345")).toMatchObject({
      state: "invalid",
    });
  });

  it("checks the other fields", () => {
    expect(check("email", " Info@Example.com ")).toMatchObject({
      state: "valid",
      stored: "info@example.com",
    });
    expect(check("email", "info.example.com")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("@"),
    });
    expect(check("commercial_register", "٢٠٥٠٠١٢٣٤٥")).toMatchObject({
      state: "valid",
      stored: "2050012345",
    });
    expect(check("commercial_register", "123")).toMatchObject({
      state: "invalid",
    });
    expect(check("address", "أ\nب\nج\nد")).toMatchObject({ state: "invalid" });
    expect(check("map_url", "https://example.com/map")).toMatchObject({
      state: "invalid",
    });
    expect(check("map_url", "maps.app.goo.gl/abc")).toMatchObject({
      state: "valid",
      stored: "https://maps.app.goo.gl/abc",
    });
    expect(check("instagram", "@binqasim.waqf")).toMatchObject({
      stored: "https://www.instagram.com/binqasim.waqf",
    });
    expect(check("instagram", "https://x.com/a")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("لا يخص"),
    });
    expect(check("whatsapp_channel", "mychannel")).toMatchObject({
      state: "invalid",
    });
    expect(check("twitter", "   ")).toEqual({ state: "empty" });
  });
});
