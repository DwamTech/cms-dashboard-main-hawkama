import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createValidators, read } from "./validation.mjs";

export async function exerciseSupport(probe, fixture, profile) {
  assert(["bahrain", "legacy", "binqasim", "touristmecca"].includes(profile));
  const prefix = "support-" + profile + "-";
  const suffix = randomBytes(4).toString("hex");
  const examples = read("contracts/examples.json");
  const validate = createValidators();
  const png = new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aekAAAAAASUVORK5CYII=", "base64")], { type: "image/png" });
  const pdf = new Blob(["%PDF-1.4\n% Synthetic attachment used for MIME validation only\n%%EOF\n"], { type: "application/pdf" });

  function form(payload) {
    const body = new FormData();
    for (const [key, value] of Object.entries(payload)) {
      if (value === null) continue;
      if (value === "synthetic.png") body.set(key, png, value);
      else if (value === "synthetic.pdf") body.set(key, pdf, value);
      else body.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
    return body;
  }
  function request(id, operation, path, { data, isForm, status, verify, binary, method = "POST" } = {}) {
    const options = data === undefined ? {} : isForm
      ? { body: form(data) }
      : { body: JSON.stringify(data), headers: { "Content-Type": "application/json" } };
    return probe({ id: prefix + id, operation, path, status, verify, method, options, binary });
  }
  function successTrack(id, kind, pair, verify) {
    return request(id, "support-" + kind + "-track", "/api/support/" + kind + "/status", {
      data: pair,
      verify: (body, headers) => {
        assert.match(headers.get("cache-control"), /no-store/);
        assert(!("phone_number" in body));
        assert(!("national_id" in body));
        verify?.(body);
      },
    });
  }
  await fixture("support-open");
  const returned = {};
  for (const kind of ["individual", "institutional"]) {
    const schema = "support-" + kind + "-request-" + profile + ".schema.json";
    const sample = structuredClone(examples[schema]);
    if (kind === "institutional") sample.license_number = "CMSMAP-" + suffix;
    if (kind === "individual" && profile === "bahrain") sample.national_id = "CMSMAP-" + suffix;
    validate(schema, sample, prefix + kind);
    const operation = kind === "individual" ? "support-individual" : "support-institution";
    const path = "/api/support/" + kind + "/store";
    const invalid = { ...sample };
    const missingField = kind === "individual" ? "identity_image_path" : "operational_plan_path";
    delete invalid[missingField];
    await request(kind + "-missing-file", operation, path, {
      data: invalid, isForm: true, status: 422, verify: ({ errors }) => assert(errors[missingField]),
    });
    const data = { ...sample };
    if (profile === "bahrain") {
      data.phone_number = "973 " + sample.phone_number.slice(4);
      if (kind === "institutional") data.bank_account_iban = sample.bank_account_iban.toLowerCase();
    }
    if (profile === "touristmecca") {
      data.phone_number = "0" + sample.phone_number.slice(3);
      data.bank_account_iban = sample.bank_account_iban.toLowerCase().replace(/^sa/, "sa ");
    }
    if (kind === "institutional" && profile === "bahrain") {
      const omitted = await request("institutional-omitted-whatsapp", operation, path, {
        data: { ...data, license_number: data.license_number + "-OPTIONAL" }, isForm: true, status: 201, verify: (body) => {
          assert.match(body.request_number, /^[0-9]{4,}$/);
          assert.equal(body.phone_number, sample.phone_number);
        },
      });
      fixture("support-whatsapp-omitted", omitted.body.request_number);
      data.whatsapp_number = sample.phone_number;
    }
    if (kind === "institutional" && ["legacy", "binqasim"].includes(profile)) {
      const { whatsapp_number: _, ...missing } = data;
      await request("institutional-omitted-whatsapp-required", operation, path, {
        data: missing, isForm: true, status: 422, verify: ({ errors }) => assert(errors.whatsapp_number),
      });
    }
    const submitted = await request(kind + "-submit", operation, path, {
      data, isForm: true, status: 201, verify: (body) => {
        assert.match(body.request_number, profile === "binqasim" ? /^[0-9]{10}$/ : /^[0-9]{4,}$/);
        assert.equal(body.phone_number, sample.phone_number);
      },
    });
    const pair = { request_number: submitted.body.request_number, phone_number: submitted.body.phone_number };
    await successTrack(kind + "-status", kind, pair, (body) => assert.equal(body.status, "pending"));
    await request(kind + "-invalid-track", "support-" + kind + "-track", "/api/support/" + kind + "/status", {
      data: { ...pair, phone_number: pair.phone_number.slice(0, -1) + "9" }, status: 404,
    });
    returned[kind] = { pair, sample };
  }

  const individual = returned.individual;
  if (profile === "bahrain") {
    for (const kind of ["individual", "institutional"]) {
      const sample = returned[kind].sample;
      const query = kind === "individual"
        ? { phone: sample.phone_number, identifier: sample.national_id }
        : { phone: sample.ceo_mobile, identifier: sample.license_number };
      await request(kind + "-prefill", "beneficiary-prefill", "/api/support/beneficiary-prefill/" + kind, {
        data: query, verify: ({ profile: values }, headers) => {
          assert.match(headers.get("cache-control"), /no-store/);
          const name = kind === "individual" ? "full_name" : "institution_name";
          assert.equal(values[name], sample[name]);
          assert(!("national_id" in values || "license_number" in values || "bank_account_iban" in values));
        },
      });
      await request(kind + "-prefill-mismatch", "beneficiary-prefill", "/api/support/beneficiary-prefill/" + kind, {
        data: { ...query, identifier: query.identifier + "-different" }, status: 404,
      });
    }
    await fixture("support-receipt", individual.pair.request_number, individual.pair.phone_number);
    const tracking = await successTrack("receipt-capability", "individual", individual.pair, (body) => assert(body.operation_receipt));
    const token = tracking.body.operation_receipt.download_token;
    await request("receipt-download", "support-operation-receipt", "/api/support/operation-receipts/" + token, {
      method: "GET", binary: true, verify: (body, headers) => {
        assert.match(headers.get("content-type"), /^image\/png/);
        assert.match(headers.get("cache-control"), /no-store/);
        assert.match(headers.get("content-disposition"), /attachment/);
        assert.equal(Buffer.from(body).subarray(1, 4).toString("ascii"), "PNG");
      },
    });
    const invalidToken = "Z".repeat(24);
    await request("receipt-invalid", "support-operation-receipt", "/api/support/operation-receipts/" + invalidToken, {
      method: "GET", status: 404,
    });
  }

  await fixture("support-waiting", individual.pair.request_number, individual.pair.phone_number);
  await request("workflow-upload", "support-workflow-upload", "/api/support/workflow/upload", {
    data: { ...individual.pair, type: "individual", closure_receipt: "synthetic.png" },
    isForm: true, verify: (body) => assert.equal(body.status, "documents_review"),
  });
  await fixture("support-close");
  await request("intake-closed", "support-institution", "/api/support/institutional/store", {
    data: {}, isForm: true, status: 403,
  });
  if (profile === "bahrain") {
    const { phone_number, national_id } = individual.sample;
    await request("prefill-closed", "beneficiary-prefill", "/api/support/beneficiary-prefill/individual", {
      data: { phone: phone_number, identifier: national_id }, status: 403,
    });
  }
  await fixture("support-open");
}
