/*
 * Contact fields: the catalog the settings page renders, and instant checks that
 * mirror the backend cleaning (app/Support/ContactFields.php). The backend stays
 * the authority; these checks only let the admin see a problem, and the value
 * that will be stored, while typing.
 */

export type ContactFamily = "business" | "phones" | "social";
export type FieldKind =
  | "text"
  | "multiline"
  | "phone"
  | "url"
  | "email"
  | "digits"
  | "social"
  | "telegram";

export type ContactField = {
  key: string;
  family: ContactFamily;
  kind: FieldKind;
  label: string;
  hint: string;
  placeholder: string;
  /** Social fields: short mark shown in the platform badge, and its color. */
  mark?: string;
  color?: string;
};

export const contactFields: readonly ContactField[] = [
  {
    key: "address",
    family: "business",
    kind: "multiline",
    label: "العنوان",
    hint: "يظهر في فوتر الموقع كما تكتبه، حتى 3 أسطر.",
    placeholder: "المدينة – الحي\nالشارع",
  },
  {
    key: "map_url",
    family: "business",
    kind: "url",
    label: "رابط الموقع على الخريطة",
    hint: "اختياري. رابط من خرائط جوجل أو آبل يفتح العنوان على الخريطة.",
    placeholder: "https://maps.app.goo.gl/…",
  },
  {
    key: "email",
    family: "business",
    kind: "email",
    label: "البريد الإلكتروني",
    hint: "يظهر للزوار ويفتح برنامج البريد عند الضغط عليه.",
    placeholder: "info@example.com",
  },
  {
    key: "commercial_register",
    family: "business",
    kind: "digits",
    label: "السجل التجاري",
    hint: "أرقام فقط، ويمكن فصلها بشرطة. السجل السعودي 10 أرقام.",
    placeholder: "1010123456",
  },
  {
    key: "mail_url",
    family: "business",
    kind: "url",
    label: "رابط بريد الموقع",
    hint: "يفتحه زر «إدارة الإيميل» في القائمة الجانبية، وبدونه لا يظهر الزر.",
    placeholder: "https://mail.example.com",
  },

  {
    key: "support_phone",
    family: "phones",
    kind: "phone",
    label: "هاتف الدعم",
    hint: "جوال أو أرضي أو رقم موحد (92…) أو مجاني (800…).",
    placeholder: "05XXXXXXXX",
  },
  {
    key: "management_phone",
    family: "phones",
    kind: "phone",
    label: "هاتف الإدارة",
    hint: "جوال أو أرضي. للأرقام خارج السعودية ابدأ بـ + ورمز الدولة.",
    placeholder: "013XXXXXXX",
  },
  {
    key: "backup_phone",
    family: "phones",
    kind: "phone",
    label: "رقم واتساب",
    hint: "رقم جوال، يفتح محادثة واتساب مباشرة من الموقع.",
    placeholder: "05XXXXXXXX",
  },

  {
    key: "twitter",
    family: "social",
    kind: "social",
    label: "إكس (تويتر)",
    hint: "",
    placeholder: "اسم الحساب أو الرابط",
    mark: "X",
    color: "#14171a",
  },
  {
    key: "instagram",
    family: "social",
    kind: "social",
    label: "إنستجرام",
    hint: "",
    placeholder: "اسم الحساب أو الرابط",
    mark: "IG",
    color: "#c13584",
  },
  {
    key: "snapchat",
    family: "social",
    kind: "social",
    label: "سناب شات",
    hint: "",
    placeholder: "اسم الحساب أو الرابط",
    mark: "SC",
    color: "#c9a800",
  },
  {
    key: "tiktok",
    family: "social",
    kind: "social",
    label: "تيك توك",
    hint: "",
    placeholder: "اسم الحساب أو الرابط",
    mark: "TT",
    color: "#111111",
  },
  {
    key: "youtube",
    family: "social",
    kind: "social",
    label: "يوتيوب",
    hint: "",
    placeholder: "اسم القناة أو الرابط",
    mark: "YT",
    color: "#d61f1f",
  },
  {
    key: "facebook",
    family: "social",
    kind: "social",
    label: "فيسبوك",
    hint: "",
    placeholder: "اسم الصفحة أو الرابط",
    mark: "f",
    color: "#1b66d6",
  },
  {
    key: "linkedin",
    family: "social",
    kind: "social",
    label: "لينكدإن",
    hint: "",
    placeholder: "اسم الشركة أو الرابط",
    mark: "in",
    color: "#0a66c2",
  },
  {
    key: "telegram",
    family: "social",
    kind: "social",
    label: "تيليجرام",
    hint: "",
    placeholder: "اسم القناة أو الرابط",
    mark: "TG",
    color: "#1f8fc7",
  },
  {
    key: "threads",
    family: "social",
    kind: "social",
    label: "ثريدز",
    hint: "",
    placeholder: "اسم الحساب أو الرابط",
    mark: "@",
    color: "#222222",
  },
  {
    key: "whatsapp_channel",
    family: "social",
    kind: "social",
    label: "قناة واتساب",
    hint: "",
    placeholder: "الصق رابط القناة كاملًا",
    mark: "WA",
    color: "#1f9d55",
  },
];

export const contactFamilies: ReadonlyArray<{
  key: ContactFamily;
  title: string;
  description: string;
}> = [
  {
    key: "business",
    title: "بيانات المنشأة",
    description: "تظهر في فوتر الموقع. الحقل الفارغ لا يظهر للزوار.",
  },
  {
    key: "phones",
    title: "أرقام التواصل",
    description: "اكتب الرقم بأي صيغة، ويُحفظ بصيغة موحدة صالحة للاتصال.",
  },
  {
    key: "social",
    title: "شبكات التواصل",
    description:
      "اكتب اسم الحساب أو الصق الرابط. أيقونة المنصة تظهر في الفوتر فقط إذا كان لها قيمة.",
  },
];

export type FieldCheck =
  | { state: "empty" }
  | { state: "valid"; stored: string; note?: string }
  | { state: "invalid"; message: string };

const digitMap: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "＋": "+",
};

/**
 * What the admin meant to type: no invisible direction marks (which arrive with
 * copy/paste from Arabic text), no zero-width spaces, Latin digits.
 */
export function sanitize(value: string): string {
  return value
    .replace(/\p{Cf}+/gu, "")
    .replace(/[   ]/g, " ")
    .replace(/[٠-٩۰-۹＋]/g, (char) => digitMap[char] ?? char);
}

class FieldError extends Error {}
const fail = (message: string): never => {
  throw new FieldError(message);
};

const landlineAreas: Record<string, string> = {
  "1": "الرياض",
  "2": "مكة المكرمة وجدة",
  "3": "المنطقة الشرقية",
  "4": "المدينة المنورة وتبوك والجوف",
  "6": "القصيم وحائل",
  "7": "عسير وجازان ونجران والباحة",
};

/** +966 50 123 4567 / +966 13 833 7589 */
function formatSaudi(national: string): string {
  return `+966 ${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}

const missingDigits = (n: number) =>
  n === 1 ? "رقمًا واحدًا" : n === 2 ? "رقمين" : `${n} أرقام`;

function saudi(
  national: string,
  whatsapp: boolean,
  local: boolean,
): { stored: string; note: string } {
  const digits = national.replace(/^0+/, "");
  if (/^5\d{8}$/.test(digits))
    return {
      stored: `+966${digits}`,
      note: `جوال سعودي · ${formatSaudi(digits)}`,
    };
  if (!whatsapp && /^1[1-7]\d{7}$/.test(digits)) {
    const area = landlineAreas[digits[1] ?? ""];
    return {
      stored: `+966${digits}`,
      note: `هاتف أرضي${area ? ` · ${area}` : ""} · ${formatSaudi(digits)}`,
    };
  }
  if (whatsapp)
    return fail(
      /^1\d{8}$/.test(digits)
        ? "هذا رقم أرضي، وواتساب يحتاج رقم جوال يبدأ بـ 05."
        : "رقم الواتساب يجب أن يكون رقم جوال صحيح، مثل 05XXXXXXXX.",
    );
  if (/^[15]\d*$/.test(digits) && digits.length < 9)
    return fail(
      `الرقم ناقص ${missingDigits(9 - digits.length)}. الجوال 05 + 8 أرقام، والأرضي 01 + 8 أرقام.`,
    );
  if (/^[15]\d*$/.test(digits) && digits.length > 9)
    return fail(
      "الرقم أطول من اللازم. الجوال والأرضي السعودي 10 أرقام مع الصفر.",
    );
  return fail(
    local
      ? "الرقم غير صحيح. اكتب الجوال 05XXXXXXXX أو الأرضي 01XXXXXXXX، ولأرقام الدول الأخرى ابدأ بـ + ورمز الدولة."
      : "رقم سعودي غير صحيح. الجوال 9 أرقام تبدأ بـ 5، والأرضي يبدأ بـ 1.",
  );
}

export function checkPhone(
  value: string,
  whatsapp = false,
): { stored: string; note: string } {
  let compact = value.replace(/[\s\-().\/]/g, "");
  const bad = compact.replace(/^\+/, "").match(/\D/);
  if (bad)
    return fail(
      `الرقم فيه «${bad[0]}» وهو غير مقبول. اكتب الأرقام فقط، مثل 0501234567.`,
    );
  if (compact.startsWith("00")) compact = `+${compact.slice(2)}`;

  if (compact.startsWith("+")) {
    let digits = compact.slice(1);
    if (digits.startsWith("9660")) digits = `966${digits.slice(4)}`;
    if (digits.startsWith("966"))
      return saudi(digits.slice(3), whatsapp, false);
    if (digits.length < 8 || digits.length > 15)
      return fail("الرقم الدولي يجب أن يكون بين 8 و15 رقمًا بعد علامة +.");
    return { stored: `+${digits}`, note: "رقم دولي" };
  }
  if (/^(?:92\d{7}|800\d{7})$/.test(compact)) {
    if (whatsapp)
      return fail(
        "رقم الواتساب يجب أن يكون رقم جوال، وليس رقمًا موحدًا أو مجانيًا.",
      );
    return {
      stored: compact,
      note: compact.startsWith("92") ? "رقم موحد" : "رقم مجاني",
    };
  }
  if (compact.startsWith("966"))
    return saudi(compact.slice(3), whatsapp, false);
  return saudi(compact, whatsapp, true);
}

export function checkEmail(value: string): string {
  const email = value
    .replace(/\s+/g, "")
    .toLowerCase()
    .replace(/^mailto:/, "");
  if (!email.includes("@"))
    return fail("البريد ينقصه علامة @. مثال: info@example.com");
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email))
    return fail("البريد الإلكتروني غير مكتمل. مثال: info@example.com");
  return email;
}

function toUrl(value: string): URL {
  const raw = /^https?:\/\//i.test(value)
    ? value
    : `https://${value.replace(/^\/+/, "")}`;
  try {
    const url = new URL(raw.replace(/^http:\/\//i, "https://"));
    if (!url.hostname.includes(".") || raw.length > 500) throw new Error();
    return url;
  } catch {
    return fail("الرابط غير صحيح. الصق الرابط كاملًا كما يظهر في المتصفح.");
  }
}

const bareHost = (url: URL) =>
  url.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.)/, "");
const hostMatches = (host: string, allowed: readonly string[]) =>
  allowed.some((item) => host === item || host.endsWith(`.${item}`));

const socialRules: Record<
  string,
  [hosts: readonly string[], template: string | null]
> = {
  youtube: [["youtube.com", "youtu.be"], "https://www.youtube.com/@%s"],
  twitter: [["x.com", "twitter.com"], "https://x.com/%s"],
  facebook: [
    ["facebook.com", "fb.com", "fb.me"],
    "https://www.facebook.com/%s",
  ],
  snapchat: [["snapchat.com"], "https://www.snapchat.com/add/%s"],
  instagram: [["instagram.com", "instagr.am"], "https://www.instagram.com/%s"],
  tiktok: [["tiktok.com"], "https://www.tiktok.com/@%s"],
  linkedin: [["linkedin.com"], "https://www.linkedin.com/company/%s"],
  telegram: [["t.me", "telegram.me"], "https://t.me/%s"],
  threads: [["threads.net", "threads.com"], "https://www.threads.net/@%s"],
  whatsapp_channel: [["whatsapp.com"], null],
};

export function checkSocial(key: string, label: string, value: string): string {
  const [hosts, template] = socialRules[key] ?? [[], null];
  const compact = value.replace(/\s+/g, "");
  const host = compact.toLowerCase().replace(/^(www\.|m\.)/, "");
  const looksLikeUrl =
    /^(https?:\/\/|www\.)/i.test(compact) ||
    compact.includes("/") ||
    hosts.includes(host);
  if (!looksLikeUrl) {
    const handle = compact.replace(/^@+/, "");
    if (template === null) return fail(`الصق رابط ${label} كاملًا.`);
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(handle))
      return fail(
        `اسم المستخدم في ${label} يقبل الحروف الإنجليزية والأرقام والنقطة والشرطة فقط، أو الصق الرابط كاملًا.`,
      );
    return template.replace("%s", handle);
  }
  const url = toUrl(compact);
  if (!hostMatches(bareHost(url), hosts))
    return fail(
      `هذا الرابط لا يخص ${label}. الصق رابط الحساب من ${label} نفسه.`,
    );
  return url.toString();
}

const mapHosts = [
  "google.com",
  "maps.app.goo.gl",
  "goo.gl",
  "maps.apple.com",
  "apple.co",
  "waze.com",
  "openstreetmap.org",
];

/** Instant check of one field. Empty is always allowed (the field is then hidden on the site). */
export function checkField(field: ContactField, rawValue: string): FieldCheck {
  const value = sanitize(rawValue).trim();
  if (!value) return { state: "empty" };
  try {
    switch (field.kind) {
      case "phone": {
        const result = checkPhone(value, field.key === "backup_phone");
        return { state: "valid", stored: result.stored, note: result.note };
      }
      case "email":
        return { state: "valid", stored: checkEmail(value) };
      case "digits": {
        const register = value.replace(/[\s/]+/g, "");
        if (!/^\d+(?:-\d+)*$/.test(register))
          fail("السجل التجاري أرقام فقط (ويمكن فصلها بشرطة).");
        const count = register.replace(/-/g, "").length;
        if (count < 5 || count > 15)
          fail(`عدد الأرقام ${count}، والسجل التجاري السعودي 10 أرقام.`);
        return {
          state: "valid",
          stored: register,
          note: count === 10 ? "سجل تجاري سعودي (10 أرقام)" : undefined,
        } as FieldCheck;
      }
      case "multiline": {
        const lines = value
          .split(/\r?\n/)
          .map((line) => line.replace(/[ \t]+/g, " ").trim())
          .filter(Boolean);
        if (lines.length > 3)
          fail(`العنوان ${lines.length} أسطر، والحد 3 أسطر.`);
        const address = lines.join("\n");
        if (address.length > 500)
          fail(`العنوان ${address.length} حرفًا، والحد 500.`);
        return { state: "valid", stored: address };
      }
      case "telegram": {
        const urls = new Set<string>();
        const lines = value
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);
        const checked = lines.map((line) => {
          const [rawUrl = "", label = "", extra] = line
            .split("|")
            .map((part) => part.trim());
          if (extra !== undefined || label.length > 100)
            fail("اكتب الاسم بعد | في 100 حرف كحد أقصى.");
          const url = checkSocial(field.key, field.label, rawUrl);
          if (urls.has(url)) fail("أدرج رابط كل قناة مرة واحدة.");
          urls.add(url);
          return label ? `${url} | ${label}` : url;
        });
        const stored = checked.join("\n");
        if (stored.length > 500)
          fail("الروابط والأسماء يجب ألا تتجاوز 500 حرف إجمالًا.");
        return { state: "valid", stored };
      }
      case "social":
        return {
          state: "valid",
          stored: checkSocial(field.key, field.label, value),
        };
      case "url": {
        const url = toUrl(value.replace(/\s+/g, ""));
        if (field.key === "map_url" && !hostMatches(bareHost(url), mapHosts))
          fail("الصق رابط الموقع من خرائط جوجل أو خرائط آبل.");
        return { state: "valid", stored: url.toString() };
      }
      default:
        return { state: "valid", stored: value };
    }
  } catch (reason) {
    if (reason instanceof FieldError)
      return { state: "invalid", message: reason.message };
    throw reason;
  }
}
