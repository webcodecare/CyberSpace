"use client";

import { useState } from "react";
import { useGetApiMetaQuery } from "@/redux/fetchers/apiKey/apiKeyApi";
import { CodeBlock, CopyButton } from "./CodeBlock";
import {
  ENDPOINTS,
  ERROR_CODES,
  ERROR_MEANINGS,
  WORKFLOW,
  curlSample,
  errorBody,
  fetchSample,
  headerFields,
  pretty,
  type ApiErrorDoc,
  type Endpoint,
  type Field,
  type RequestExample,
} from "./apiDocs";

type Section = "start" | "auth" | "categories" | "products" | "sync" | "workflow" | "errors";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "start", label: "Introduction" },
  { id: "auth", label: "Authentication" },
  { id: "categories", label: "Categories API" },
  { id: "products", label: "Products API" },
  { id: "sync", label: "1C / ERP sync" },
  { id: "workflow", label: "Examples" },
  { id: "errors", label: "Errors & limits" },
];

const KEY_OPTIONS: Field[] = [
  { name: "Key name", type: "text (2–80)", required: true, description: "A label so you can recognise the integration.", example: "ERP product sync" },
  { name: "Permissions", type: "one or more", required: true, description: "What the key may do. Grant only what is needed.", example: "products:read" },
  { name: "Expiration", type: "date or never", required: false, description: "Default: never expires.", example: "In 90 days" },
  { name: "Allowed IP addresses", type: "IP / CIDR (≤20)", required: false, description: "Default: any IP.", example: "203.0.113.10" },
];

function RequiredBadge({ required }: { required: Field["required"] }) {
  const kind = required === true ? "yes" : required === false ? "optional" : "when";
  const label = required === true ? "Required" : required === false ? "Optional" : `Required ${required}`;
  return <span className={`dev-req dev-req--${kind}`}>{label}</span>;
}

function FieldTable({ fields, caption }: { fields: Field[]; caption: string }) {
  return (
    <div className="dev-doc__block">
      <h4 className="dev-doc__h4">{caption}</h4>
      <div className="dash-table-wrap">
        <table className="dash-table dev-table dev-fields">
          <thead>
            <tr>
              <th>Field</th>
              <th>Type</th>
              <th>Required?</th>
              <th>Description</th>
              <th>Example</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.name}>
                <td>
                  <code className="dash-code">{f.name}</code>
                </td>
                <td className="dev-type">{f.type}</td>
                <td>
                  <RequiredBadge required={f.required} />
                </td>
                <td>{f.description}</td>
                <td>
                  <code className="dash-code dev-example">{f.example}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RequestSample({
  title,
  example,
  method,
  baseUrl,
}: {
  title: string;
  example: RequestExample;
  method: Endpoint["method"];
  baseUrl: string;
}) {
  const request = { ...example, method };
  return (
    <div className="dev-doc__block">
      <h5 className="dev-doc__h5">{title}</h5>
      {example.note && <p className="dev-hint">{example.note}</p>}
      <CodeBlock
        tabs={[
          { label: "cURL", code: curlSample(baseUrl, request) },
          { label: "JavaScript (fetch)", code: fetchSample(baseUrl, request) },
          ...(example.response ? [{ label: "Response", code: pretty(example.response) }] : []),
        ]}
      />
    </div>
  );
}

function ErrorList({ errors, meanings }: { errors: ApiErrorDoc[]; meanings?: Record<string, string> }) {
  return (
    <ul className="dev-errlist">
      {errors.map((er) => (
        <li key={er.status + er.code + er.when}>
          <details>
            <summary className="dev-errlist__sum">
              <span className="dev-http dev-http--err">{er.status}</span> <code className="dash-code">{er.code}</code> —{" "}
              {meanings?.[er.code] ?? er.when}
            </summary>
            <CodeBlock tabs={[{ label: "Example response", code: pretty(errorBody(er)) }]} />
          </details>
        </li>
      ))}
    </ul>
  );
}

function EndpointCard({ e, baseUrl }: { e: Endpoint; baseUrl: string }) {
  return (
    <details className="dev-endpoint" id={`ep-${e.id}`}>
      <summary className="dev-endpoint__sum">
        <span className={`dev-method dev-method--${e.method.toLowerCase()}`}>{e.method}</span>
        <code className="dev-endpoint__path">{e.path}</code>
        <span className="dev-endpoint__title">{e.title}</span>
      </summary>
      <div className="dev-endpoint__body">
        <p>{e.summary}</p>
        <p className="dev-doc__perm">
          Required permission: <code className="dash-code">{e.permission}</code>
        </p>
        <FieldTable caption="Headers" fields={headerFields(e.method)} />
        {e.pathParams && <FieldTable caption="Path parameters" fields={e.pathParams} />}
        {e.queryParams && <FieldTable caption="Query parameters" fields={e.queryParams} />}
        {e.bodyFields && <FieldTable caption="Request body (JSON)" fields={e.bodyFields} />}
        <h4 className="dev-doc__h4">Request examples</h4>
        {e.examples.map((x) => (
          <RequestSample key={x.label} title={x.label} example={x} method={e.method} baseUrl={baseUrl} />
        ))}
        <div className="dev-doc__block">
          <h4 className="dev-doc__h4">
            Success response <span className="dev-http dev-http--ok">{e.status}</span>
          </h4>
          <CodeBlock tabs={[{ label: "JSON", code: pretty(e.response) }]} />
        </div>
        <div className="dev-doc__block">
          <h4 className="dev-doc__h4">Error responses</h4>
          <p className="dev-hint">Open an error to see its example response.</p>
          <ErrorList errors={e.errors} />
        </div>
      </div>
    </details>
  );
}

export default function ApiDocsPanel() {
  const { data: meta } = useGetApiMetaQuery();
  const [section, setSection] = useState<Section>("start");
  const baseUrl = meta?.baseUrl ?? "https://YOUR-API-HOST/api/v1";

  const first = { method: "GET" as const, path: "/categories?tree=true" };

  return (
    <div className="settings-card dev-card">
      <div className="dev-card__head">
        <div>
          <h2 className="settings-card__title">API documentation</h2>
          <p className="settings-card__note dev-card__note">
            Everything an external developer needs to integrate: authentication, endpoints, schemas, examples and errors.
          </p>
        </div>
      </div>

      <nav className="dev-subnav dev-subnav--pill" aria-label="Documentation sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`dev-subnav__btn${section === s.id ? " is-active" : ""}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <div className="dev-doc">
        {section === "start" && (
          <>
            <h3 className="dev-doc__h3">Introduction</h3>
            <p>
              The Developer API lets your own systems (ERP, PIM, import scripts) read and manage the Cyberspace
              <strong> category tree</strong> and <strong>product catalogue</strong> over HTTPS and JSON. It uses the same business rules as this
              admin panel: unique slugs, unique part numbers (SKUs, when present), valid parents, no circular categories, and products that always point at an existing category.
            </p>
            <h4 className="dev-doc__h4">Base URL</h4>
            <div className="dev-secret">
              <code className="dev-secret__value">{baseUrl}</code>
              <CopyButton text={baseUrl} label="Copy URL" />
            </div>
            <p className="dev-hint">
              Set <code>API_PUBLIC_URL</code> on the backend if this is not the public address your integrators should use.
            </p>
            <h4 className="dev-doc__h4">Conventions</h4>
            <ul className="dev-list">
              <li>
                All bodies are JSON (<code>Content-Type: application/json</code>), max {meta ? Math.round(meta.maxRequestBytes / 1024) : 256} KB.
              </li>
              <li>
                Successful responses: <code>{`{ statusCode, success: true, message, data?, meta? }`}</code>. The product list adds pagination in{" "}
                <code>meta</code>.
              </li>
              <li>
                Failures: <code>{`{ statusCode, success: false, message, code, error: [{ path, message }] }`}</code> — switch on <code>code</code>.
              </li>
              <li>
                Timestamps are ISO 8601 UTC. Decimal prices are returned as strings (e.g. <code>&quot;1299.9&quot;</code>).
              </li>
              <li>The API is server-to-server only. It sends no CORS headers, so browsers cannot call it; keep keys on your backend.</li>
            </ul>
            <h4 className="dev-doc__h4">Quick check</h4>
            <CodeBlock
              tabs={[
                { label: "cURL", code: curlSample(baseUrl, first) },
                { label: "JavaScript (fetch)", code: fetchSample(baseUrl, first) },
              ]}
            />
            <h4 className="dev-doc__h4">Endpoint overview</h4>
            <div className="dash-table-wrap">
              <table className="dash-table dev-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Permission</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {ENDPOINTS.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <span className={`dev-method dev-method--${e.method.toLowerCase()}`}>{e.method}</span>
                      </td>
                      <td>
                        <code className="dash-code">{e.path}</code>
                      </td>
                      <td>
                        <code className="dash-code">{e.permission}</code>
                      </td>
                      <td>{e.title}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {section === "auth" && (
          <>
            <h3 className="dev-doc__h3">Authentication guide</h3>
            <p>
              API keys are created by an administrator in <strong>Settings → Developer API → API keys</strong>. An active key can be copied again
              from that list. A key looks like <code>cs_live_&lt;43 characters&gt;</code> in production and{" "}
              <code>cs_test_&lt;43 characters&gt;</code> on staging or a developer machine. Both are sent the same way.
            </p>
            <h4 className="dev-doc__h4">Test and production environments</h4>
            <ul className="dev-list">
              <li>
                Generate a test key in the admin panel <em>of the staging site</em> and call the staging API
                (<code>https://api-staging.cyberspace.az/api/v1</code>, once that host has been set up). Staging has its own database, so
                test data never reaches the public website.
              </li>
              <li>
                Server configuration: staging runs with <code>APP_ENV=staging</code>, <code>API_KEY_ENV=test</code> and{" "}
                <code>STAGING_DATABASE=&lt;host&gt;/&lt;database&gt;</code>; production with <code>APP_ENV=production</code> and{" "}
                <code>API_KEY_ENV=live</code>. The backend refuses to start on a contradictory combination. Full steps:{" "}
                <code>cyberspace-backend/docs/STAGING.md</code>.
              </li>
              <li>
                When <code>API_KEY_ENV</code> is set, a server accepts only keys with its own prefix; the other kind gets 401{" "}
                <code>INVALID_API_KEY</code>.
              </li>
            </ul>
            <FieldTable caption="Options when generating a key" fields={KEY_OPTIONS} />
            <FieldTable caption="Request headers" fields={headerFields("POST")} />
            <p className="dev-hint">
              <code>Content-Type</code> applies to POST and PATCH. <code>Idempotency-Key</code> applies to POST only; a replayed response carries{" "}
              <code>Idempotent-Replayed: true</code>.
            </p>
            <h4 className="dev-doc__h4">Header examples</h4>
            <CodeBlock
              tabs={[
                { label: "X-API-Key", code: `curl "${baseUrl}/categories" \\\n  -H "X-API-Key: YOUR_API_KEY"` },
                { label: "Authorization: Bearer", code: `curl "${baseUrl}/categories" \\\n  -H "Authorization: Bearer YOUR_API_KEY"` },
              ]}
            />
            <h4 className="dev-doc__h4">Permissions</h4>
            <p>A key can do only what its permissions list. Calls without the right permission return 403 <code>INSUFFICIENT_PERMISSIONS</code>.</p>
            <div className="dash-table-wrap">
              <table className="dash-table dev-table">
                <thead>
                  <tr>
                    <th>Permission</th>
                    <th>Allows</th>
                  </tr>
                </thead>
                <tbody>
                  {(meta?.permissions ?? []).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <code className="dash-code">{p.id}</code>
                      </td>
                      <td>{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h4 className="dev-doc__h4">Key lifecycle</h4>
            <ul className="dev-list">
              <li>
                <strong>Expiry</strong> — optional. After it, requests return 401 <code>API_KEY_EXPIRED</code>.
              </li>
              <li>
                <strong>Revocation</strong> — immediate and per key (401 <code>API_KEY_REVOKED</code>); other keys keep working.
              </li>
              <li>
                <strong>Deletion</strong> — permanent. The key then returns 401 <code>INVALID_API_KEY</code>; its request logs are kept.
              </li>
              <li>
                <strong>IP allow-list</strong> — optional single IPs or CIDR ranges. Others get 403 <code>IP_NOT_ALLOWED</code>. Behind a reverse proxy the
                backend needs <code>TRUST_PROXY</code> set so it sees the real client IP.
              </li>
              <li>
                A key never grants access to this website’s dashboards or its JWT-protected routes, and a website login token is not accepted by the API.
              </li>
              <li>
                Keys stop working if the administrator who issued them is deactivated or no longer an admin.
              </li>
            </ul>
          </>
        )}

        {section === "categories" && (
          <>
            <h3 className="dev-doc__h3">Categories API</h3>
            <p>
              Categories form a tree of unlimited depth: a category with <code>parentId: null</code> is a root, any other category is a sub-category of
              its parent. Slugs are unique across the <em>whole</em> tree because products reference categories by slug. To nest, create the parent first,
              then pass its <code>id</code> as <code>parentId</code> (or its slug as <code>parentSlug</code>).
            </p>
            {ENDPOINTS.filter((e) => e.group === "categories").map((e) => (
              <EndpointCard key={e.id} e={e} baseUrl={baseUrl} />
            ))}
          </>
        )}

        {section === "products" && (
          <>
            <h3 className="dev-doc__h3">Products API</h3>
            <p>
              A product is identified by its UUID (<code>id</code>). It has one category (by slug, any depth), an active/inactive status, an
              optional part number (SKU), brand, image URL, price + currency and stock, and 1–3 language translations (name and description). The data model has no variants, specification tables or multi-image galleries, so the API does not
              expose them.
            </p>
            {ENDPOINTS.filter((e) => e.group === "products").map((e) => (
              <EndpointCard key={e.id} e={e} baseUrl={baseUrl} />
            ))}
          </>
        )}

        {section === "sync" && (
          <>
            <h3 className="dev-doc__h3">Synchronising products from 1C</h3>
            <h4 className="dev-doc__h4">The UUID is the integration key</h4>
            <ol className="dev-list">
              <li>
                First export of a 1C item (no website id stored yet): <code>POST /products</code> with an <code>Idempotency-Key</code>.
              </li>
              <li>
                Save <code>data.id</code> from the 201 response on the 1C item. Treat the export as finished only after it is saved.
              </li>
              <li>
                Every later change, including price, stock and part number: <code>PATCH /products/{"{id}"}</code> with that id. Never match
                products by name or SKU.
              </li>
              <li>
                Item discontinued: <code>{`PATCH { "isActive": false }`}</code>. Item back on sale: <code>{`PATCH { "isActive": true }`}</code>.
              </li>
            </ol>
            <h4 className="dev-doc__h4">Retries and idempotency</h4>
            <ul className="dev-list">
              <li>
                Use one <code>Idempotency-Key</code> per 1C item and create attempt, for example <code>1c-create:&lt;1C object GUID&gt;</code>.
                Store it, or derive it, so that a retry sends exactly the same value.
              </li>
              <li>
                After a timeout, connection error or 5xx: repeat the request with the <strong>same key and the same body</strong>. You get the
                same product id back, whether or not the first attempt got through.
              </li>
              <li>
                Do not change the body between retries (a changed timestamp or stock value makes it a different request: 422{" "}
                <code>IDEMPOTENCY_KEY_REUSED</code>). Freeze the body with the key; send newer values with PATCH afterwards.
              </li>
              <li>
                A 4xx other than 429 means the request itself has to be fixed; retrying it unchanged will not help. On 429 wait for{" "}
                <code>Retry-After</code>.
              </li>
              <li>
                Without the header every POST creates a new product. PATCH is naturally safe to repeat and needs no key.
              </li>
            </ul>
            <h4 className="dev-doc__h4">Missing values</h4>
            <ul className="dev-list">
              <li>
                No part number in 1C: omit <code>sku</code> or send <code>null</code>. Do not invent a placeholder. “Part No” is hidden on the
                website.
              </li>
              <li>
                No retail price in 1C: omit <code>price</code> or send <code>null</code>. The website shows “Price on Request”. Do not send{" "}
                <code>0</code>.
              </li>
            </ul>
          </>
        )}

        {section === "workflow" && (
          <>
            <h3 className="dev-doc__h3">End-to-end example</h3>
            <p>
              Build a three-level category branch, publish a product in it, update it, then clean up. Ids in the URLs are examples: use the ids
              returned by your own requests.
            </p>
            {WORKFLOW.map((w, i) => (
              <RequestSample key={w.label} title={`${i + 1}. ${w.label}`} example={w} method={w.method} baseUrl={baseUrl} />
            ))}
            <div className="dev-doc__block">
              <h4 className="dev-doc__h4">Postman</h4>
              <ol className="dev-list">
                <li>
                  New request → choose the method and set the URL, e.g. <code>{baseUrl}/categories</code>.
                </li>
                <li>
                  Headers tab: add <code>X-API-Key</code> = your key (and <code>Content-Type: application/json</code> for POST/PATCH).
                </li>
                <li>For POST/PATCH: Body tab → raw → JSON, paste one of the bodies above, then Send.</li>
              </ol>
            </div>
          </>
        )}

        {section === "errors" && (
          <>
            <h3 className="dev-doc__h3">Errors, rate limits and logging</h3>
            <h4 className="dev-doc__h4">Error format</h4>
            <p>
              Every failure has the same shape: <code>{`{ statusCode, success: false, message, code, error: [{ path, message }] }`}</code>. Switch
              on <code>code</code>, not on <code>message</code>.
            </p>
            <h4 className="dev-doc__h4">Error codes</h4>
            <p className="dev-hint">Open a code to see an example response.</p>
            <ErrorList errors={ERROR_CODES} meanings={ERROR_MEANINGS} />
            <h4 className="dev-doc__h4">Rate limits</h4>
            <ul className="dev-list">
              <li>
                {meta?.rateLimitPerMinute ?? 120} requests per minute per key (fixed window). One IP is also limited to 600 requests per minute and
                20 failed authentications per minute.
              </li>
              <li>
                Authenticated responses carry <code>X-RateLimit-Limit</code>, <code>X-RateLimit-Remaining</code> and{" "}
                <code>X-RateLimit-Reset</code> (Unix seconds). Over a limit you get 429 with <code>Retry-After</code> (seconds).
              </li>
            </ul>
            <h4 className="dev-doc__h4">Logging</h4>
            <p>
              Requests are logged, except rate-limited ones (key name, method, path, status, duration, IP, error code), for{" "}
              {meta?.logRetentionDays ?? 90} days and visible under the <strong>Request logs</strong> tab. Bodies, query strings and key values are
              never stored.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
