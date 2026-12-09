import { readdirSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

export const map = new URL("../", import.meta.url);
export const read = (path) => JSON.parse(readFileSync(new URL(path, map), "utf8"));

export function createValidators() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  addFormats(ajv);
  ajv.addFormat("binary", true);
  const folder = new URL("contracts/schemas/", map);
  const files = readdirSync(folder).filter((name) => name.endsWith(".json"));
  for (const name of files) ajv.addSchema(read("contracts/schemas/" + name), name);
  const validators = new Map(files.map((name) => [name, ajv.getSchema(name)]));
  validators.set("integration-manifest.schema.json", ajv.compile(read("contracts/integration-manifest.schema.json")));
  return (name, value, context) => {
    const validate = validators.get(name);
    if (!validate) throw new Error("Unknown schema " + name);
    if (!validate(value)) {
      const unexpected = validate.errors.filter((error) => error.keyword === "additionalProperties")
        .map((error) => error.instancePath + "/" + error.params.additionalProperty);
      throw new Error(context + ": " + ajv.errorsText(validate.errors) +
        (unexpected.length ? " (unexpected fields: " + unexpected.join(", ") + ")" : ""));
    }
  };
}
