import "server-only";

type AdminConfig = { storeDomain: string; apiVersion: string; clientId: string; clientSecret: string };

export function getShopifyAdminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const storeDomain = env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() ?? "";
  const apiVersion = env.SHOPIFY_API_VERSION?.trim() ?? "";
  const clientId = env.SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? "";
  const clientSecret = env.SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? "";
  return storeDomain && apiVersion && clientId && clientSecret ? { storeDomain, apiVersion, clientId, clientSecret } : null;
}

const EXPIRY_MARGIN_MS = 60_000;
let cachedToken: { key: string; value: string; expiresAt: number } | null = null;

/** Dev Dashboard apps have no static token: exchange the client credentials for a ~24h token and reuse it. */
async function getAccessToken(config: AdminConfig): Promise<string> {
  const key = `${config.storeDomain}:${config.clientId}`;
  if (cachedToken?.key === key && cachedToken.expiresAt > Date.now() + EXPIRY_MARGIN_MS) return cachedToken.value;

  const response = await fetch(`https://${config.storeDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, grant_type: "client_credentials" }),
  });
  if (!response.ok) throw new Error(`Shopify Admin sign-in failed (${response.status}).`);
  const payload = await response.json() as { access_token?: string; expires_in?: number };
  if (!payload.access_token) throw new Error("Shopify Admin sign-in returned no token.");
  cachedToken = { key, value: payload.access_token, expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000 };
  return payload.access_token;
}

type UserError = { message?: string };

async function adminQuery<T>(config: AdminConfig, query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://${config.storeDomain}/admin/api/${config.apiVersion}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": await getAccessToken(config) },
    cache: "no-store",
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Shopify Admin request failed (${response.status}).`);
  const payload = await response.json() as { data?: T; errors?: unknown };
  if (!payload.data || payload.errors) throw new Error("Shopify Admin returned an error.");
  return payload.data;
}

function assertNoErrors(errors: UserError[] | undefined) {
  if (errors?.length) throw new Error(errors[0]?.message ?? "Shopify rejected the file.");
}

const STAGED_UPLOAD = `mutation($input: [StagedUploadInput!]!) {
  stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { message } }
}`;
const FILE_CREATE = `mutation($files: [FileCreateInput!]!) {
  fileCreate(files: $files) { files { id } userErrors { message } }
}`;
const FILE_STATUS = `query($id: ID!) { node(id: $id) { ... on MediaImage { fileStatus image { url } } } }`;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Uploads one image to Shopify Files and returns its public CDN URL. */
export async function uploadImageToShopifyFiles(
  config: AdminConfig,
  file: { filename: string; mimeType: string; bytes: Uint8Array },
): Promise<string> {
  const staged = await adminQuery<{ stagedUploadsCreate: { stagedTargets: { url: string; resourceUrl: string; parameters: { name: string; value: string }[] }[]; userErrors: UserError[] } }>(
    config, STAGED_UPLOAD,
    { input: [{ filename: file.filename, mimeType: file.mimeType, resource: "IMAGE", httpMethod: "POST", fileSize: String(file.bytes.byteLength) }] },
  );
  assertNoErrors(staged.stagedUploadsCreate.userErrors);
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  if (!target) throw new Error("Shopify did not return an upload target.");

  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append("file", new Blob([file.bytes.slice().buffer], { type: file.mimeType }), file.filename);
  const upload = await fetch(target.url, { method: "POST", body: form, cache: "no-store" });
  if (!upload.ok) throw new Error(`Photo upload failed (${upload.status}).`);

  const created = await adminQuery<{ fileCreate: { files: { id: string }[]; userErrors: UserError[] } }>(
    config, FILE_CREATE,
    { files: [{ originalSource: target.resourceUrl, contentType: "IMAGE", filename: file.filename, alt: "Customer review photo" }] },
  );
  assertNoErrors(created.fileCreate.userErrors);
  const id = created.fileCreate.files[0]?.id;
  if (!id) throw new Error("Shopify did not create the file.");

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const status = await adminQuery<{ node: { fileStatus?: string; image?: { url?: string } | null } | null }>(config, FILE_STATUS, { id });
    if (status.node?.fileStatus === "FAILED") throw new Error("Shopify could not process the photo.");
    const url = status.node?.image?.url;
    if (status.node?.fileStatus === "READY" && url) return url;
    await delay(600);
  }
  throw new Error("Photo is still processing.");
}
