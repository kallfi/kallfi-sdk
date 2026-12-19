import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const contractPath = join(root, "openapi", "openapi.v1.json");
const outputPath = join(root, "src", "generated.ts");
const contractBytes = await readFile(contractPath);
const contract = JSON.parse(contractBytes.toString("utf8"));
const schemas = contract.components?.schemas ?? {};

const quote = (value) => JSON.stringify(value);
const refName = (ref) => ref.split("/").pop();

function typeOf(schema) {
  if (!schema) return "unknown";
  if (schema.type === "null") return "null";
  if (schema.$ref) return refName(schema.$ref);
  if (schema.const !== undefined) return quote(schema.const);
  if (schema.enum) return schema.enum.map(quote).join(" | ");
  if (Array.isArray(schema.type)) {
    return schema.type.map(type => typeOf({ ...schema, type })).join(" | ");
  }
  if (schema.type === "array") return `ReadonlyArray<${typeOf(schema.items)}>`;
  if (schema.type === "integer" || schema.type === "number") return "number";
  if (schema.type === "boolean") return "boolean";
  if (schema.type === "string") return "string";
  if (
    schema.type === "object" ||
    schema.properties ||
    schema.additionalProperties
  ) {
    const properties = schema.properties ?? {};
    const required = new Set(schema.required ?? []);
    const fields = Object.entries(properties).map(
      ([name, value]) =>
        `  ${quote(name)}${required.has(name) ? "" : "?"}: ${typeOf(value)};`,
    );
    if (schema.additionalProperties) {
      const value =
        schema.additionalProperties === true
          ? "unknown"
          : typeOf(schema.additionalProperties);
      fields.push(`  [key: string]: ${value};`);
    }
    return fields.length
      ? `{\n${fields.join("\n")}\n}`
      : "Record<string, unknown>";
  }
  if (schema.oneOf) return schema.oneOf.map(typeOf).join(" | ");
  if (schema.anyOf) return schema.anyOf.map(typeOf).join(" | ");
  if (schema.allOf) return schema.allOf.map(typeOf).join(" & ");
  return "unknown";
}

const contractHash = createHash("sha256").update(contractBytes).digest("hex");
const lines = [
  "/* eslint-disable */",
  "// GENERATED FILE. Do not edit by hand; run `npm run generate`.",
  `// OpenAPI snapshot SHA-256: ${contractHash}`,
  "",
];
for (const [name, schema] of Object.entries(schemas)) {
  const value = typeOf(schema);
  if (value.startsWith("{\n")) {
    lines.push(`export interface ${name} ${value}`);
  } else {
    lines.push(`export type ${name} = ${value};`);
  }
  lines.push("");
}
const generated = `${lines.join("\n").trimEnd()}\n`;

function dereference(value) {
  if (!value?.$ref) return value;
  if (!value.$ref.startsWith("#/"))
    throw new Error("External OpenAPI references are not supported");
  const target = value.$ref
    .slice(2)
    .split("/")
    .reduce(
      (node, key) => node?.[key.replace(/~1/g, "/").replace(/~0/g, "~")],
      contract,
    );
  if (!target) throw new Error(`Unknown OpenAPI reference: ${value.$ref}`);
  return target;
}
const operations = {};
const pythonOperations = [];
for (const [path, item] of Object.entries(contract.paths ?? {})) {
  for (const [method, operation] of Object.entries(item)) {
    if (
      !["get", "head", "post", "put", "patch", "delete"].includes(method) ||
      !operation.operationId
    )
      continue;
    if (operations[operation.operationId])
      throw new Error("Duplicate operationId");
    const declaredParameters = [
      ...(item.parameters ?? []),
      ...(operation.parameters ?? []),
    ];
    const parameters = new Map();
    for (const entry of declaredParameters) {
      const parameter = dereference(entry);
      if (!parameter?.name || !parameter.in)
        throw new Error("Invalid OpenAPI parameter");
      parameters.set(`${parameter.in}:${parameter.name}`, parameter);
    }
    const values = [...parameters.values()];
    const body = dereference(operation.requestBody);
    if (body && !body.content?.["application/json"])
      throw new Error(
        "Non-JSON operation requires a separately qualified capability",
      );
    const scope = operation["x-kallfi-command-scope"];
    if (scope !== "workspace" && scope !== "account")
      throw new Error("Operation scope is required");
    const transportRead = ["get", "head"].includes(method);
    const readOnly = operation["x-kallfi-read-only"] ?? transportRead;
    if (typeof readOnly !== "boolean")
      throw new Error(`Invalid read-only annotation: ${operation.operationId}`);
    const idempotencyRequired = values.some(
      (parameter) =>
        parameter.in === "header" &&
        parameter.name?.toLowerCase() === "idempotency-key" &&
        parameter.required === true,
    );
    if (idempotencyRequired === transportRead)
      throw new Error(`Invalid transport idempotency contract: ${operation.operationId}`);
    const responseKind = operation["x-kallfi-response-kind"] ?? "json";
    if (responseKind !== "json" && (
      responseKind !== "image" || !["getAccountSoulLookPreview", "getAccountPostAttachmentImage"].includes(operation.operationId) ||
      scope !== "account" || !readOnly ||
      !operation.responses?.["200"]?.content?.["image/webp"]
    )) throw new Error(`Unsupported response kind: ${operation.operationId}`);
    pythonOperations.push({
      operationId: operation.operationId,
      method: method.toUpperCase(),
      path,
      scope,
      readOnly,
      responseKind,
      idempotencyRequired,
      parameters: values,
      requestBody: body ?? null,
    });
    operations[operation.operationId] = {
      method: method.toUpperCase(),
      path,
      scope,
      readOnly,
      responseKind,
      pathParameters: values
        .filter((value) => value.in === "path")
        .map((value) => ({ name: value.name, required: !!value.required })),
      queryParameters: values
        .filter((value) => value.in === "query")
        .map((value) => ({
          name: value.name,
          required: !!value.required,
          array: dereference(value.schema)?.type === "array",
        })),
      bodyAllowed: !!body,
      bodyRequired: !!body?.required,
      idempotencyRequired,
    };
  }
}
const operationsOutput = `// GENERATED FILE. Do not edit; run npm run generate.\n// OpenAPI snapshot SHA-256: ${contractHash}\nexport const KALLFI_OPENAPI_SHA256 = ${quote(contractHash)};\nexport const KALLFI_OPERATIONS = ${JSON.stringify(operations, null, 2)} as const;\nexport type KallfiOperationId = keyof typeof KALLFI_OPERATIONS;\n`;
const outputs = [
  [outputPath, generated],
  [join(root, "src", "operations.ts"), operationsOutput],
  [
    join(root, "python", "src", "kallfi", "operations.json"),
    JSON.stringify({ sourceSHA256: contractHash, operations: pythonOperations }, null, 2) + "\n",
  ],
];
if (process.argv.includes("--check")) {
  for (const [path, expected] of outputs) {
    if ((await readFile(path, "utf8").catch(() => "")) !== expected) {
      console.error(
        "Generated API contract files are out of date. Run npm run generate.",
      );
      process.exitCode = 1;
    }
  }
} else {
  for (const [path, value] of outputs) await writeFile(path, value);
  console.log(
    `Generated API types and ${Object.keys(operations).length} operations from OpenAPI (${contractHash}).`,
  );
}
